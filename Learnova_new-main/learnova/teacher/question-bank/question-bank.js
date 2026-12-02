import {
  QUESTIONS,
  SUBJECTS,
  subjectName,
  escapeHTML as esc,
} from "../../assets/js/data.js";
import { getDefaultFilters } from "../../assets/js/prefs.js";

const PER_PAGE = 8;
const MINE_KEY = "learnova.qb.mine.v1";
const DELETED_KEY = "learnova.qb.deleted.v1";
const FAV_KEY = "learnova.qb.fav.v1";
const TAX_KEY = "learnova.qb.tax.v1";
const SAVED_FILTERS_KEY = "learnova.qb.savedFilters.v1";
const SESSION_KEY = "learnova.qb.filters";

const LEVEL_RANK = { "Nhận biết": 1, "Thông hiểu": 2, "Vận dụng": 3 };
const LEVEL_CLASS = {
  "Nhận biết": "lv-nhan",
  "Thông hiểu": "lv-thong",
  "Vận dụng": "lv-van",
};

function readJSON(key, fallback) {
  try {
    const val = JSON.parse(localStorage.getItem(key) || "null");
    return val ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
}

function downloadSampleWordFile() {
  const htmlContent = `<!DOCTYPE html>
<html lang="vi">
<head><meta charset="utf-8"><title>Mẫu câu hỏi Learnova</title></head>
<body>
  <p><b>Câu 1:</b> Kết quả của phép tính 15 + 27 là bao nhiêu?</p>
  <p>A. 32</p>
  <p>B. 42</p>
  <p>C. 52</p>
  <p>D. 41</p>
  <p><b>Đáp án:</b> B</p>
  <p><b>Lời giải:</b> Ta có 15 + 27 = 42.</p>
</body>
</html>`;
  const blob = new Blob(["\ufeff", htmlContent], {
    type: "application/msword;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "mau_cau_hoi_learnova.doc";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function extractTextFromWordFile(file) {
  const name = (file?.name || "").toLowerCase();
  if (name.endsWith(".docx")) {
    try {
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      const view = new DataView(buf);
      const decoder = new TextDecoder("utf-8");
      let offset = 0;

      while (offset + 30 < bytes.length) {
        if (view.getUint32(offset, true) !== 0x04034b50) break;
        const method = view.getUint16(offset + 8, true);
        const compSize = view.getUint32(offset + 18, true);
        const nameLen = view.getUint16(offset + 26, true);
        const extraLen = view.getUint16(offset + 28, true);
        const entryName = decoder.decode(
          bytes.slice(offset + 30, offset + 30 + nameLen),
        );
        const dataStart = offset + 30 + nameLen + extraLen;
        const dataEnd = dataStart + compSize;

        if (entryName === "word/document.xml" && compSize > 0) {
          const slice = bytes.slice(dataStart, dataEnd);
          let xmlText = "";
          if (method === 0) {
            xmlText = decoder.decode(slice);
          } else if (
            method === 8 &&
            typeof DecompressionStream !== "undefined"
          ) {
            const ds = new DecompressionStream("deflate-raw");
            const writer = ds.writable.getWriter();
            writer.write(slice);
            writer.close();
            const outBuf = await new Response(ds.readable).arrayBuffer();
            xmlText = decoder.decode(outBuf);
          }
          if (xmlText) {
            const doc = new DOMParser().parseFromString(xmlText, "text/xml");
            const paras = [...doc.getElementsByTagName("w:p")];
            return paras
              .map((p) =>
                [...p.getElementsByTagName("w:t")]
                  .map((t) => t.textContent)
                  .join(""),
              )
              .filter(Boolean)
              .join("\n");
          }
        }
        offset = dataEnd;
      }
    } catch {}
  }

  const rawText = await file.text();
  if (rawText.includes("<html") || rawText.includes("<p")) {
    const doc = new DOMParser().parseFromString(rawText, "text/html");
    return doc.body?.innerText || doc.body?.textContent || rawText;
  }
  return rawText;
}

function parseSingleQuestionFromText(text) {
  const lines = String(text || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return null;

  let qLines = [];
  const options = ["", "", "", ""];
  let hasAnyOption = false;
  let correctIdx = 0;
  let textAnswer = "";
  let explanation = "";

  for (const line of lines) {
    const optMatch = line.match(/^([A-Da-d])[.):\-]\s*(.+)$/);
    if (optMatch) {
      const idx = optMatch[1].toUpperCase().charCodeAt(0) - 65;
      if (idx >= 0 && idx < 4) {
        options[idx] = optMatch[2].trim();
        hasAnyOption = true;
      }
      continue;
    }

    const ansMatch = line.match(/^(?:Đáp án|Dap an)\s*[:\-]\s*(.+)$/i);
    if (ansMatch) {
      const val = ansMatch[1].trim();
      if (/^[A-Da-d]\b/.test(val)) {
        correctIdx = val.toUpperCase().charCodeAt(0) - 65;
      } else {
        textAnswer = val;
      }
      continue;
    }

    const expMatch = line.match(
      /^(?:Lời giải|Loi giai|Hướng dẫn)\s*[:\-]\s*(.+)$/i,
    );
    if (expMatch) {
      explanation = expMatch[1].trim();
      continue;
    }

    const cleanedQ = line.replace(/^Câu\s*\d+\s*[:.)\-]\s*/i, "").trim();
    if (cleanedQ) qLines.push(cleanedQ);
  }

  return {
    q: qLines.join(" ").trim(),
    type: hasAnyOption ? "Trắc nghiệm 1 đáp án" : "Điền đáp án",
    options,
    correct: correctIdx,
    answer: textAnswer,
    explanation,
  };
}

export function init(root) {
  const $ = (s) => root.querySelector(s);

  const deletedIds = new Set(readJSON(DELETED_KEY, []));
  for (let i = QUESTIONS.length - 1; i >= 0; i--) {
    if (deletedIds.has(QUESTIONS[i].id)) {
      QUESTIONS.splice(i, 1);
    }
  }

  // Nạp câu hỏi tự tạo từ localStorage (nếu chưa có trong QUESTIONS)
  const storedMine = readJSON(MINE_KEY, []);
  if (Array.isArray(storedMine)) {
    for (const item of storedMine) {
      if (
        item &&
        item.id &&
        !deletedIds.has(item.id) &&
        !QUESTIONS.some((q) => q.id === item.id)
      ) {
        QUESTIONS.unshift({ ...item, isMine: true });
      }
    }
  }

  const favIds = new Set(readJSON(FAV_KEY, []));
  let customTax = readJSON(TAX_KEY, { topics: [], tags: [] });
  if (!Array.isArray(customTax.topics)) customTax.topics = [];
  if (!Array.isArray(customTax.tags)) customTax.tags = [];
  let savedFilters = readJSON(SAVED_FILTERS_KEY, []);

  let sessionState = {};
  try {
    sessionState = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "{}");
  } catch {}

  let tab = sessionState.tab || "all";
  let page = sessionState.page || 1;
  let selectedPreviewId = null;
  let selectMode = false;
  const checkedIds = new Set();

  // Đổ danh sách Môn & Khối
  $("#qb-subject").insertAdjacentHTML(
    "beforeend",
    SUBJECTS.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join(
      "",
    ),
  );
  $("#qb-grade").insertAdjacentHTML(
    "beforeend",
    [1, 2, 3, 4, 5]
      .map((g) => `<option value="${g}">Khối ${g}</option>`)
      .join(""),
  );

  // Khôi phục bộ lọc
  const preferredSubject = getDefaultFilters?.().subject || "";
  if (sessionState.search) $("#qb-search").value = sessionState.search;
  if (sessionState.subject !== undefined) {
    $("#qb-subject").value = sessionState.subject;
  } else if (SUBJECTS.some((s) => s.id === preferredSubject)) {
    $("#qb-subject").value = preferredSubject;
  }
  if (sessionState.grade) $("#qb-grade").value = sessionState.grade;
  if (sessionState.level) $("#qb-level").value = sessionState.level;
  if (sessionState.sort) $("#qb-sort").value = sessionState.sort;

  function syncTopicOptions() {
    const current = $("#qb-topic").value || sessionState.topic || "";
    const sub = $("#qb-subject").value;
    const topicSet = new Set(customTax.topics || []);
    QUESTIONS.forEach((q) => {
      if ((!sub || q.subject === sub) && q.topic) topicSet.add(q.topic);
    });
    const topics = [...topicSet].sort((a, b) => a.localeCompare(b, "vi"));
    $("#qb-topic").innerHTML =
      `<option value="">Chủ đề: Tất cả</option>` +
      topics
        .map(
          (t) =>
            `<option value="${esc(t)}" ${t === current ? "selected" : ""}>${esc(t)}</option>`,
        )
        .join("");
    sessionState.topic = "";
  }
  syncTopicOptions();

  function saveMineQuestions() {
    const mine = QUESTIONS.filter((q) => q.isMine);
    writeJSON(MINE_KEY, mine);
  }

  function saveSession() {
    try {
      sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
          tab,
          page,
          search: $("#qb-search").value,
          subject: $("#qb-subject").value,
          grade: $("#qb-grade").value,
          topic: $("#qb-topic").value,
          level: $("#qb-level").value,
          sort: $("#qb-sort").value,
        }),
      );
    } catch {}
  }

  function hasActiveFilters() {
    return Boolean(
      $("#qb-search").value.trim() ||
      $("#qb-subject").value ||
      $("#qb-grade").value ||
      $("#qb-topic").value ||
      $("#qb-level").value,
    );
  }

  function syncSelectModeUI() {
    const section = $(".page-qb");
    if (section) section.classList.toggle("is-selecting", selectMode);

    const toggleBtn = $("#qb-toggle-exam");
    if (toggleBtn) {
      toggleBtn.textContent = selectMode ? "Hủy tạo đề" : "+ Tạo đề";
    }
  }

  function updateExamSelectionUI(slice = []) {
    const validIds = new Set(QUESTIONS.map((q) => q.id));
    for (const id of [...checkedIds]) {
      if (!validIds.has(id)) checkedIds.delete(id);
    }
    const countEl = $("#qb-selected-count");
    const btn = $("#qb-build-exam");
    if (countEl) countEl.textContent = checkedIds.size;
    if (btn) btn.hidden = !selectMode || checkedIds.size === 0;

    const checkAll = $("#qb-check-all");
    if (checkAll) {
      checkAll.checked =
        selectMode &&
        slice.length > 0 &&
        slice.every((q) => checkedIds.has(q.id));
    }
  }

  function matchesTab(q, targetTab = tab) {
    if (targetTab === "mine") return Boolean(q.isMine);
    if (targetTab === "fav") return favIds.has(q.id);
    return true;
  }

  function getFilteredQuestions() {
    const keyword = $("#qb-search").value.trim().toLowerCase();
    const sub = $("#qb-subject").value;
    const grade = $("#qb-grade").value;
    const topic = $("#qb-topic").value;
    const level = $("#qb-level").value;
    const sort = $("#qb-sort").value;

    const rows = QUESTIONS.filter((q) => {
      if (!matchesTab(q)) return false;
      if (sub && q.subject !== sub) return false;
      if (grade && String(q.grade) !== String(grade)) return false;
      if (topic && q.topic !== topic) return false;
      if (level && q.level !== level) return false;
      if (keyword) {
        const hay = [q.q, q.topic, ...(q.tags || [])].join(" ").toLowerCase();
        if (!hay.includes(keyword)) return false;
      }
      return true;
    });

    if (sort === "level") {
      return [...rows].sort(
        (a, b) => (LEVEL_RANK[a.level] || 9) - (LEVEL_RANK[b.level] || 9),
      );
    }
    if (sort === "topic") {
      return [...rows].sort((a, b) =>
        (a.topic || "").localeCompare(b.topic || "", "vi"),
      );
    }
    return rows;
  }

  function renderSavedFilters() {
    const bar = $("#qb-saved-filters");
    if (!savedFilters.length) {
      bar.hidden = true;
      bar.innerHTML = "";
      return;
    }
    bar.hidden = false;
    bar.innerHTML =
      `<span class="muted" style="font-size:var(--fs-sm)">Bộ lọc đã lưu:</span>` +
      savedFilters
        .map(
          (f, idx) => `<span class="qb-filter-chip">
            <button type="button" data-apply-filter="${idx}">${esc(f.label)}</button>
            <button type="button" data-del-filter="${idx}" aria-label="Xóa bộ lọc">×</button>
          </span>`,
        )
        .join("");
  }

  function renderPreview() {
    const box = $("#qb-preview");
    const q = QUESTIONS.find((item) => item.id === selectedPreviewId);
    if (!q) {
      box.innerHTML = `
        <h3 class="card-title" style="margin-top:0">XEM TRƯỚC CÂU HỎI</h3>
        <p class="muted">Chọn một câu hỏi trong bảng để xem chi tiết, chỉnh sửa hoặc xóa.</p>
      `;
      return;
    }

    const isFav = favIds.has(q.id);
    const optionsHtml =
      Array.isArray(q.options) && q.options.length
        ? `<ol class="qb-opts">${q.options
            .map(
              (opt, idx) =>
                `<li class="${idx === q.correct ? "is-correct" : ""}">${esc(opt)}</li>`,
            )
            .join("")}</ol>`
        : `<p style="margin:12px 0 0;padding:10px 12px;border-radius:var(--radius-sm);background:var(--color-primary-soft)"><strong>Đáp án:</strong> ${esc(q.answer || "—")}</p>`;

    box.innerHTML = `
      <div class="qb-preview-head">
        <h3 class="card-title" style="margin:0">XEM TRƯỚC CÂU HỎI</h3>
        <span class="badge ${q.isMine ? "" : "badge-neutral"}">${q.isMine ? "Của tôi" : "Thư viện chung"}</span>
      </div>
      <p style="font-weight:var(--fw-semibold);margin:0">${esc(q.q)}</p>
      ${q.image ? `<img src="${esc(q.image)}" alt="Ảnh câu hỏi" style="max-width:100%;max-height:160px;border-radius:8px;margin-top:10px;border:1px solid var(--color-border);">` : ""}
      ${optionsHtml}
      ${q.explanation ? `<p class="muted" style="margin:10px 0 0;font-size:13px;"><strong>Lời giải:</strong> ${esc(q.explanation)}</p>` : ""}
      <dl>
        <div>
          <dt>Môn · Khối</dt>
          <dd>${esc(subjectName(q.subject))} · Lớp ${esc(q.grade)}</dd>
        </div>
        <div>
          <dt>Chủ đề</dt>
          <dd>${esc(q.topic || "—")}</dd>
        </div>
        <div>
          <dt>Mức độ · Dạng</dt>
          <dd>${esc(q.level)} · ${esc(q.type)}</dd>
        </div>
        ${
          q.tags?.length
            ? `<div><dt>Nhãn</dt><dd>${q.tags.map((t) => esc(t)).join(", ")}</dd></div>`
            : ""
        }
      </dl>
      <div class="qb-preview-actions">
        <button class="btn btn-sm" type="button" data-toggle-fav="${esc(q.id)}">
          ${isFav ? "★ Bỏ yêu thích" : "☆ Yêu thích"}
        </button>
        <button class="btn btn-sm" type="button" data-edit-q="${esc(q.id)}">Sửa</button>
        <button class="btn btn-sm" type="button" data-clone-q="${esc(q.id)}">Nhân bản</button>
        <button class="btn btn-sm" type="button" data-del-q="${esc(q.id)}" style="color:var(--color-danger)">Xóa</button>
      </div>
    `;
  }

  function render() {
    syncSelectModeUI();
    $("#qb-clear-filter").hidden = !hasActiveFilters();

    $("#qb-n-all").textContent = QUESTIONS.length;
    $("#qb-n-mine").textContent = QUESTIONS.filter((q) => q.isMine).length;
    $("#qb-n-fav").textContent = QUESTIONS.filter((q) =>
      favIds.has(q.id),
    ).length;

    root.querySelectorAll("#qb-tabs button").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === tab);
    });

    const rows = getFilteredQuestions();
    $("#qb-found").textContent = `Tìm thấy ${rows.length} câu`;

    const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
    page = Math.min(page, pages);
    const start = (page - 1) * PER_PAGE;
    const slice = rows.slice(start, start + PER_PAGE);

    $("#qb-body").innerHTML =
      slice
        .map((q) => {
          const lvClass = LEVEL_CLASS[q.level] || "badge-neutral";
          const tagsHtml = q.tags?.length
            ? `<div class="qb-tags">${q.tags.map((t) => `<span class="qb-tag">${esc(t)}</span>`).join("")}</div>`
            : "";
          return `<tr data-q-id="${esc(q.id)}" class="${q.id === selectedPreviewId ? "is-selected" : ""}">
            <td class="qb-check-col">
              <input type="checkbox" class="qb-row-check" data-check="${esc(q.id)}" ${checkedIds.has(q.id) ? "checked" : ""}>
            </td>
            <td>${esc(q.q)}</td>
            <td>${esc(subjectName(q.subject))}</td>
            <td>Lớp ${esc(q.grade)}</td>
            <td>
              <div>${esc(q.topic || "—")}</div>
              ${tagsHtml}
            </td>
            <td><span class="badge ${lvClass}">${esc(q.level)}</span></td>
            <td><span class="badge badge-neutral">${esc(q.type)}</span></td>
            <td><span class="badge ${q.isMine ? "" : "badge-neutral"}">${q.isMine ? "Của tôi" : "Thư viện chung"}</span></td>
          </tr>`;
        })
        .join("") ||
      `<tr><td colspan="${selectMode ? 8 : 7}" class="muted" style="text-align:center;padding:32px">Chưa có câu hỏi nào phù hợp.</td></tr>`;

    $("#qb-range").textContent = rows.length
      ? `Hiển thị ${start + 1}–${start + slice.length} / ${rows.length} câu hỏi`
      : "";
    $("#qb-pages").innerHTML = Array.from(
      { length: pages },
      (_, i) =>
        `<button data-p="${i + 1}" class="${i + 1 === page ? "is-active" : ""}">${i + 1}</button>`,
    ).join("");

    updateExamSelectionUI(slice);
    renderPreview();
    saveSession();
  }

  // Bật / tắt chế độ chọn câu hỏi tạo đề
  $("#qb-toggle-exam")?.addEventListener("click", () => {
    selectMode = !selectMode;
    if (!selectMode) checkedIds.clear();
    render();
  });

  // Xác nhận tạo đề -> chuyển sang trang Danh sách bài với các câu hỏi đã chọn
  $("#qb-build-exam")?.addEventListener("click", (e) => {
    const selectedQuestions = QUESTIONS.filter((q) => checkedIds.has(q.id));
    if (!selectedQuestions.length) return;

    const subjects = [...new Set(selectedQuestions.map((q) => q.subject))];
    const grades = [...new Set(selectedQuestions.map((q) => q.grade))];
    try {
      sessionStorage.setItem(
        "learnova.asg.preset",
        JSON.stringify({
          questions: selectedQuestions,
          questionIds: selectedQuestions.map((q) => q.id),
          subject: subjects.length === 1 ? subjects[0] : "",
          grade: grades.length === 1 ? grades[0] : "",
        }),
      );
    } catch {}

    checkedIds.clear();
    selectMode = false;

    if (location.hash.startsWith("#/")) {
      location.hash = "#/assignments";
    } else {
      location.href =
        e.currentTarget.dataset.href || "../assignments/assignments.html";
    }
  });

  // Chuyển tab
  $("#qb-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-tab]");
    if (!btn) return;
    tab = btn.dataset.tab;
    page = 1;
    render();
  });

  // Lọc & tìm kiếm
  $("#qb-subject").addEventListener("change", () => {
    syncTopicOptions();
    page = 1;
    render();
  });
  ["#qb-search", "#qb-grade", "#qb-topic", "#qb-level", "#qb-sort"].forEach(
    (s) => {
      $(s).addEventListener("input", () => {
        page = 1;
        render();
      });
    },
  );

  $("#qb-clear-filter").addEventListener("click", () => {
    $("#qb-search").value = "";
    $("#qb-subject").value = "";
    $("#qb-grade").value = "";
    syncTopicOptions();
    $("#qb-topic").value = "";
    $("#qb-level").value = "";
    page = 1;
    render();
  });

  // Lưu bộ lọc
  $("#qb-save-filter").addEventListener("click", () => {
    const parts = [];
    if ($("#qb-subject").value) parts.push(subjectName($("#qb-subject").value));
    if ($("#qb-grade").value) parts.push(`Khối ${$("#qb-grade").value}`);
    if ($("#qb-topic").value) parts.push($("#qb-topic").value);
    if ($("#qb-level").value) parts.push($("#qb-level").value);
    if ($("#qb-search").value.trim())
      parts.push(`"${$("#qb-search").value.trim()}"`);

    const label = parts.join(" · ") || "Tất cả câu hỏi";
    savedFilters.push({
      label,
      search: $("#qb-search").value,
      subject: $("#qb-subject").value,
      grade: $("#qb-grade").value,
      topic: $("#qb-topic").value,
      level: $("#qb-level").value,
    });
    writeJSON(SAVED_FILTERS_KEY, savedFilters);
    renderSavedFilters();
  });

  $("#qb-saved-filters").addEventListener("click", (e) => {
    const applyBtn = e.target.closest("[data-apply-filter]");
    if (applyBtn) {
      const f = savedFilters[Number(applyBtn.dataset.applyFilter)];
      if (!f) return;
      $("#qb-search").value = f.search || "";
      $("#qb-subject").value = f.subject || "";
      syncTopicOptions();
      $("#qb-grade").value = f.grade || "";
      $("#qb-topic").value = f.topic || "";
      $("#qb-level").value = f.level || "";
      page = 1;
      render();
      return;
    }
    const delBtn = e.target.closest("[data-del-filter]");
    if (delBtn) {
      savedFilters.splice(Number(delBtn.dataset.delFilter), 1);
      writeJSON(SAVED_FILTERS_KEY, savedFilters);
      renderSavedFilters();
    }
  });

  // Click bảng: tick chọn (khi đang ở chế độ Tạo đề) hoặc xem trước câu hỏi
  $("#qb-body").addEventListener("click", (e) => {
    const chk = e.target.closest("[data-check]");
    if (chk) {
      e.stopPropagation();
      const id = chk.dataset.check;
      chk.checked ? checkedIds.add(id) : checkedIds.delete(id);
      const rows = getFilteredQuestions();
      const slice = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);
      updateExamSelectionUI(slice);
      return;
    }

    const checkCell = e.target.closest(".qb-check-col");
    if (checkCell && selectMode) {
      e.stopPropagation();
      const input = checkCell.querySelector("[data-check]");
      if (input) {
        input.checked = !input.checked;
        const id = input.dataset.check;
        input.checked ? checkedIds.add(id) : checkedIds.delete(id);
        const rows = getFilteredQuestions();
        const slice = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);
        updateExamSelectionUI(slice);
      }
      return;
    }

    const tr = e.target.closest("tr[data-q-id]");
    if (tr) {
      selectedPreviewId = tr.dataset.qId;
      render();
    }
  });

  $("#qb-check-all").addEventListener("change", (e) => {
    if (!selectMode) return;
    const rows = getFilteredQuestions();
    const slice = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);
    slice.forEach((q) =>
      e.target.checked ? checkedIds.add(q.id) : checkedIds.delete(q.id),
    );
    render();
  });

  $("#qb-pages").addEventListener("click", (e) => {
    const b = e.target.closest("[data-p]");
    if (b) {
      page = Number(b.dataset.p);
      render();
    }
  });

  // =========================================================================
  // DIALOG TẠO / CHỈNH SỬA CÂU HỎI MỚI (2 CỘT + THẺ XEM TRƯỚC TỨC THÌ)
  // =========================================================================
  function openQuestionDialog(editing = null) {
    const dlg = document.createElement("dialog");
    dlg.className = "qb-dialog";

    const initialType = editing?.type || "Trắc nghiệm 1 đáp án";
    const isMC = initialType === "Trắc nghiệm 1 đáp án";
    const isTF = initialType === "Đúng / Sai";
    const opts = editing?.options || ["", "", "", ""];
    const defaultSub =
      editing?.subject || $("#qb-subject").value || SUBJECTS[0]?.id || "toan";
    const defaultGrade = Number(editing?.grade || $("#qb-grade").value || 1);

    let attachedTags = [...(editing?.tags || [])];
    attachedTags.forEach((t) => {
      if (!customTax.tags.includes(t)) customTax.tags.push(t);
    });
    let imageDataUrl = editing?.image || "";

    dlg.innerHTML = `
      <form method="dialog" class="qb-dlg-wrap">
        <div class="qb-dlg-head">
          <h3>${editing?.isMine ? "Chỉnh sửa câu hỏi" : "Tạo câu hỏi mới"}</h3>
          <button type="button" class="qb-dlg-close" data-close aria-label="Đóng">✕</button>
        </div>

        <div class="qb-dlg-grid">
          <!-- Cột trái: Biểu mẫu nhập liệu -->
          <div class="qb-form">
            <div class="qb-form-row">
              <label>Môn học *
                <select class="select" name="subject" id="qb-dlg-subject">
                  ${SUBJECTS.map((s) => `<option value="${s.id}" ${s.id === defaultSub ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
                </select>
              </label>
              <label>Khối lớp *
                <select class="select" name="grade" id="qb-dlg-grade">
                  ${[1, 2, 3, 4, 5].map((g) => `<option value="${g}" ${defaultGrade === g ? "selected" : ""}>Lớp ${g}</option>`).join("")}
                </select>
              </label>
            </div>

            <div class="qb-form-row">
              <label>Chủ đề *
                <select class="select" name="topicSelect" id="qb-dlg-topic"></select>
                <input
                  class="input"
                  name="topicCustom"
                  id="qb-dlg-topic-custom"
                  placeholder="Nhập tên chủ đề mới..."
                  hidden
                />
              </label>
              <label>Mức độ *
                <select class="select" name="level" id="qb-dlg-level">
                  ${["Nhận biết", "Thông hiểu", "Vận dụng"].map((lv) => `<option value="${lv}" ${lv === (editing?.level || "Nhận biết") ? "selected" : ""}>${lv}</option>`).join("")}
                </select>
              </label>
            </div>

            <!-- Nhập nhanh từ file Word -->
            <div class="qb-subcard">
              <div class="qb-subcard-head">
                <span class="qb-subcard-title">Nhanh từ bộ bằng file Word (.doc / .docx)</span>
                <button type="button" class="btn btn-sm" id="qb-dlg-sample-doc">↓ Tải file mẫu</button>
              </div>
              <input type="file" class="qb-file-input" id="qb-dlg-word-file" accept=".doc,.docx,.txt" />
              <div class="qb-subcard-hint" id="qb-dlg-word-status">
                Hệ thống tự động trích xuất câu hỏi, phương án A/B/C/D và đáp án từ file Word.
              </div>
            </div>

            <!-- Nhãn phân loại -->
            <div class="qb-subcard">
              <span class="qb-subcard-title">Nhãn phân loại (gắn / đổi / xóa)</span>
              <div class="qb-tag-input-row">
                <input
                  type="text"
                  class="input grow"
                  id="qb-dlg-tag-input"
                  placeholder="Nhập tên nhãn mới rồi nhấn Lưu nhãn..."
                />
                <button type="button" class="btn btn-sm" id="qb-dlg-tag-save">Lưu nhãn</button>
              </div>
              <div class="qb-tag-chips" id="qb-dlg-tag-list"></div>
            </div>

            <label>Dạng câu hỏi *
              <select class="select" name="type" id="qb-dlg-type">
                <option value="Trắc nghiệm 1 đáp án" ${initialType === "Trắc nghiệm 1 đáp án" ? "selected" : ""}>Trắc nghiệm</option>
                <option value="Đúng / Sai" ${initialType === "Đúng / Sai" ? "selected" : ""}>Đúng / Sai</option>
                <option value="Điền đáp án" ${initialType === "Điền đáp án" ? "selected" : ""}>Điền đáp án</option>
                <option value="Tự luận" ${initialType === "Tự luận" ? "selected" : ""}>Tự luận</option>
              </select>
            </label>

            <label>Nội dung câu hỏi *
              <textarea class="input" name="q" id="qb-dlg-q" rows="3" required placeholder="Nhập nội dung câu hỏi...">${esc(editing?.q || "")}</textarea>
            </label>

            <div>
              <label>Ảnh kèm câu hỏi (tùy chọn)
                <input type="file" class="qb-file-input" id="qb-dlg-img-file" accept="image/*" />
              </label>
              <div class="qb-img-preview-box" id="qb-dlg-img-box" ${imageDataUrl ? "" : "hidden"}>
                <img id="qb-dlg-img-thumb" src="${esc(imageDataUrl)}" alt="Ảnh đính kèm" />
                <button type="button" class="btn btn-sm" id="qb-dlg-img-remove">Xóa ảnh</button>
              </div>
            </div>

            <!-- Khối Trắc nghiệm 4 đáp án -->
            <div id="qb-dlg-mc" ${isMC ? "" : "hidden"}>
              <label style="margin-bottom:6px;">Các phương án &amp; chọn đáp án đúng *</label>
              <div style="display:grid;gap:8px">
                ${[0, 1, 2, 3]
                  .map(
                    (i) => `<div class="qb-opt-row">
                      <input type="radio" name="correct" value="${i}" ${(editing?.correct ?? 0) === i ? "checked" : ""} />
                      <input class="input grow" name="opt_${i}" data-opt-idx="${i}" value="${esc(opts[i] || "")}" placeholder="Phương án ${String.fromCharCode(65 + i)}" />
                    </div>`,
                  )
                  .join("")}
              </div>
            </div>

            <!-- Khối Đúng / Sai -->
            <div id="qb-dlg-tf" ${isTF ? "" : "hidden"}>
              <label style="margin-bottom:6px;">Chọn đáp án đúng *</label>
              <div style="display:flex;gap:16px;">
                <label style="display:inline-flex;align-items:center;gap:6px;font-weight:500;">
                  <input type="radio" name="tf_correct" value="Đúng" ${(editing?.answer || "Đúng") === "Đúng" ? "checked" : ""} /> Đúng
                </label>
                <label style="display:inline-flex;align-items:center;gap:6px;font-weight:500;">
                  <input type="radio" name="tf_correct" value="Sai" ${editing?.answer === "Sai" ? "checked" : ""} /> Sai
                </label>
              </div>
            </div>

            <!-- Khối Điền đáp án / Tự luận -->
            <div id="qb-dlg-text" ${!isMC && !isTF ? "" : "hidden"}>
              <label>Đáp án đúng *
                <input class="input" name="answer" id="qb-dlg-answer" value="${esc(editing?.answer || "")}" placeholder="Nhập đáp án đúng..." />
              </label>
            </div>

            <label>Lời giải chi tiết (tùy chọn)
              <textarea class="input" name="explanation" id="qb-dlg-exp" rows="2" placeholder="Nhập lời giải hoặc hướng dẫn chấm...">${esc(editing?.explanation || "")}</textarea>
            </label>
          </div>

          <!-- Cột phải: Thẻ xem trước tức thì -->
          <aside class="qb-live-card" id="qb-live-preview"></aside>
        </div>

        <div class="qb-dlg-foot">
          <button type="submit" class="btn btn-primary">Lưu câu hỏi</button>
          <button type="button" class="btn" data-close>Hủy</button>
        </div>
      </form>
    `;

    document.body.appendChild(dlg);
    dlg.showModal();

    const subSel = dlg.querySelector("#qb-dlg-subject");
    const gradeSel = dlg.querySelector("#qb-dlg-grade");
    const topicSel = dlg.querySelector("#qb-dlg-topic");
    const topicCustom = dlg.querySelector("#qb-dlg-topic-custom");
    const levelSel = dlg.querySelector("#qb-dlg-level");
    const typeSel = dlg.querySelector("#qb-dlg-type");
    const qInput = dlg.querySelector("#qb-dlg-q");
    const ansInput = dlg.querySelector("#qb-dlg-answer");
    const expInput = dlg.querySelector("#qb-dlg-exp");
    const liveBox = dlg.querySelector("#qb-live-preview");

    function getChosenTopic() {
      if (topicSel.value === "__new__") return topicCustom.value.trim();
      return topicSel.value.trim();
    }

    function updateLivePreview() {
      const subText = subjectName(subSel.value) || "Môn học";
      const gradeText = `Lớp ${gradeSel.value}`;
      const levelText = levelSel.value || "Nhận biết";
      const lvClass = LEVEL_CLASS[levelText] || "badge-neutral";
      const qText =
        qInput.value.trim() || "(Nội dung câu hỏi sẽ hiển thị tại đây)";
      const topicText = getChosenTopic() || "Chưa chọn";
      const qType = typeSel.value;

      let bodyHtml = "";
      if (qType === "Trắc nghiệm 1 đáp án") {
        const checkedRadio = dlg.querySelector('input[name="correct"]:checked');
        const corIdx = checkedRadio ? Number(checkedRadio.value) : 0;
        const optInputs = [...dlg.querySelectorAll("[data-opt-idx]")];
        bodyHtml = `<div class="qb-live-opts">
          ${optInputs
            .map((inp, i) => {
              const letter = String.fromCharCode(65 + i);
              const val = inp.value.trim() || `(Phương án ${letter})`;
              return `<div class="qb-live-opt ${i === corIdx ? "is-correct" : ""}">${letter}. ${esc(val)}</div>`;
            })
            .join("")}
        </div>`;
      } else if (qType === "Đúng / Sai") {
        const tfVal =
          dlg.querySelector('input[name="tf_correct"]:checked')?.value ||
          "Đúng";
        bodyHtml = `<div class="qb-live-opts">
          <div class="qb-live-opt ${tfVal === "Đúng" ? "is-correct" : ""}">A. Đúng</div>
          <div class="qb-live-opt ${tfVal === "Sai" ? "is-correct" : ""}">B. Sai</div>
        </div>`;
      } else {
        const ansVal = ansInput.value.trim() || "(Đáp án sẽ hiển thị tại đây)";
        bodyHtml = `<div class="qb-live-opt is-correct">Đáp án: ${esc(ansVal)}</div>`;
      }

      liveBox.innerHTML = `
        <div class="qb-live-title">Thẻ xem trước tức thì</div>
        <div class="qb-live-badges">
          <span class="badge">${esc(subText)}</span>
          <span class="badge ${lvClass}">${esc(levelText)}</span>
          <span class="badge badge-neutral">${esc(gradeText)}</span>
        </div>
        <div class="qb-live-q">${esc(qText)}</div>
        ${imageDataUrl ? `<img class="qb-live-img" src="${esc(imageDataUrl)}" alt="Xem trước ảnh" />` : ""}
        ${bodyHtml}
        <div class="qb-live-meta">
          <div>Chủ đề: ${esc(topicText)}</div>
          ${attachedTags.length ? `<div>Nhãn: ${attachedTags.map((t) => esc(t)).join(", ")}</div>` : ""}
          ${expInput.value.trim() ? `<div>Lời giải: ${esc(expInput.value.trim())}</div>` : ""}
        </div>
      `;
    }

    function refreshDialogTopics(preferredTopic = "") {
      const sub = subSel.value;
      const topicSet = new Set(customTax.topics || []);
      QUESTIONS.forEach((item) => {
        if ((!sub || item.subject === sub) && item.topic) {
          topicSet.add(item.topic);
        }
      });
      if (preferredTopic) topicSet.add(preferredTopic);

      const topics = [...topicSet].sort((a, b) => a.localeCompare(b, "vi"));
      const selectedVal =
        preferredTopic && topics.includes(preferredTopic) ? preferredTopic : "";

      topicSel.innerHTML =
        `<option value="">Chọn hoặc nhập chủ đề mới</option>` +
        topics
          .map(
            (t) =>
              `<option value="${esc(t)}" ${t === selectedVal ? "selected" : ""}>${esc(t)}</option>`,
          )
          .join("") +
        `<option value="__new__">+ Nhập chủ đề mới...</option>`;

      const isNew = topicSel.value === "__new__";
      topicCustom.hidden = !isNew;
      updateLivePreview();
    }

    function renderDialogTags() {
      const container = dlg.querySelector("#qb-dlg-tag-list");
      const allTags = customTax.tags || [];
      if (!allTags.length) {
        container.innerHTML = `<span class="muted" style="font-size:12px;">Chưa có nhãn nào.</span>`;
        updateLivePreview();
        return;
      }
      container.innerHTML = allTags
        .map((tag) => {
          const isAttached = attachedTags.includes(tag);
          return `<span class="qb-tag-pill ${isAttached ? "is-attached" : ""}" data-toggle-tag="${esc(tag)}" title="Bấm để gắn / bỏ gắn nhãn">
            <span>${esc(tag)}</span>
            <button type="button" class="qb-tag-pill-act" data-rename-tag="${esc(tag)}" title="Đổi tên nhãn">✎</button>
            <button type="button" class="qb-tag-pill-act" data-remove-tag="${esc(tag)}" title="Xóa nhãn">×</button>
          </span>`;
        })
        .join("");
      updateLivePreview();
    }

    refreshDialogTopics(editing?.topic || $("#qb-topic").value || "");
    renderDialogTags();

    // Sự kiện cập nhật chủ đề & preview
    subSel.addEventListener("change", () => refreshDialogTopics());
    gradeSel.addEventListener("change", updateLivePreview);
    levelSel.addEventListener("change", updateLivePreview);
    topicSel.addEventListener("change", () => {
      const isNew = topicSel.value === "__new__";
      topicCustom.hidden = !isNew;
      if (isNew) topicCustom.focus();
      updateLivePreview();
    });
    topicCustom.addEventListener("input", updateLivePreview);

    // Đổi dạng câu hỏi
    typeSel.addEventListener("change", () => {
      const val = typeSel.value;
      dlg.querySelector("#qb-dlg-mc").hidden = val !== "Trắc nghiệm 1 đáp án";
      dlg.querySelector("#qb-dlg-tf").hidden = val !== "Đúng / Sai";
      dlg.querySelector("#qb-dlg-text").hidden =
        val === "Trắc nghiệm 1 đáp án" || val === "Đúng / Sai";
      updateLivePreview();
    });

    // Nhập nội dung & đáp án -> cập nhật preview ngay lập tức
    qInput.addEventListener("input", updateLivePreview);
    ansInput.addEventListener("input", updateLivePreview);
    expInput.addEventListener("input", updateLivePreview);
    dlg.querySelectorAll("[data-opt-idx]").forEach((inp) => {
      inp.addEventListener("input", updateLivePreview);
    });
    dlg.querySelectorAll('input[name="correct"]').forEach((r) => {
      r.addEventListener("change", updateLivePreview);
    });
    dlg.querySelectorAll('input[name="tf_correct"]').forEach((r) => {
      r.addEventListener("change", updateLivePreview);
    });

    // Tải file Word mẫu & nhập từ file Word
    dlg
      .querySelector("#qb-dlg-sample-doc")
      .addEventListener("click", downloadSampleWordFile);

    dlg
      .querySelector("#qb-dlg-word-file")
      .addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const statusEl = dlg.querySelector("#qb-dlg-word-status");
        try {
          const text = await extractTextFromWordFile(file);
          const parsed = parseSingleQuestionFromText(text);
          if (!parsed || !parsed.q) {
            statusEl.textContent =
              "Không đọc được nội dung câu hỏi từ file này. Hãy thử dùng file mẫu.";
            return;
          }
          qInput.value = parsed.q;
          typeSel.value = parsed.type;
          typeSel.dispatchEvent(new Event("change"));

          if (parsed.type === "Trắc nghiệm 1 đáp án") {
            const optInputs = [...dlg.querySelectorAll("[data-opt-idx]")];
            parsed.options.forEach((val, idx) => {
              if (optInputs[idx]) optInputs[idx].value = val;
            });
            const radio = dlg.querySelector(
              `input[name="correct"][value="${parsed.correct}"]`,
            );
            if (radio) radio.checked = true;
          } else {
            ansInput.value = parsed.answer || "";
          }
          if (parsed.explanation) expInput.value = parsed.explanation;

          statusEl.textContent = `Đã trích xuất nội dung từ "${file.name}".`;
          statusEl.style.color = "var(--color-primary-dark)";
          updateLivePreview();
        } catch {
          statusEl.textContent =
            "Không thể đọc file Word này. Vui lòng kiểm tra lại định dạng.";
        }
      });

    // Quản lý Nhãn phân loại (gắn / đổi / xóa)
    const tagInput = dlg.querySelector("#qb-dlg-tag-input");
    dlg.querySelector("#qb-dlg-tag-save").addEventListener("click", () => {
      const name = tagInput.value.trim();
      if (!name) return;
      if (!customTax.tags.includes(name)) {
        customTax.tags.push(name);
        writeJSON(TAX_KEY, customTax);
      }
      if (!attachedTags.includes(name)) {
        attachedTags.push(name);
      }
      tagInput.value = "";
      renderDialogTags();
    });

    tagInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        dlg.querySelector("#qb-dlg-tag-save").click();
      }
    });

    dlg.querySelector("#qb-dlg-tag-list").addEventListener("click", (e) => {
      const renameBtn = e.target.closest("[data-rename-tag]");
      if (renameBtn) {
        e.stopPropagation();
        const oldName = renameBtn.dataset.renameTag;
        const newName = prompt("Đổi tên nhãn:", oldName)?.trim();
        if (newName && newName !== oldName) {
          customTax.tags = customTax.tags.map((t) =>
            t === oldName ? newName : t,
          );
          attachedTags = attachedTags.map((t) => (t === oldName ? newName : t));
          writeJSON(TAX_KEY, customTax);
          renderDialogTags();
        }
        return;
      }

      const removeBtn = e.target.closest("[data-remove-tag]");
      if (removeBtn) {
        e.stopPropagation();
        const targetTag = removeBtn.dataset.removeTag;
        customTax.tags = customTax.tags.filter((t) => t !== targetTag);
        attachedTags = attachedTags.filter((t) => t !== targetTag);
        writeJSON(TAX_KEY, customTax);
        renderDialogTags();
        return;
      }

      const pill = e.target.closest("[data-toggle-tag]");
      if (pill) {
        const targetTag = pill.dataset.toggleTag;
        if (attachedTags.includes(targetTag)) {
          attachedTags = attachedTags.filter((t) => t !== targetTag);
        } else {
          attachedTags.push(targetTag);
        }
        renderDialogTags();
      }
    });

    // Ảnh kèm câu hỏi
    const imgFileInput = dlg.querySelector("#qb-dlg-img-file");
    const imgBox = dlg.querySelector("#qb-dlg-img-box");
    const imgThumb = dlg.querySelector("#qb-dlg-img-thumb");

    imgFileInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        imageDataUrl = String(reader.result || "");
        imgThumb.src = imageDataUrl;
        imgBox.hidden = false;
        updateLivePreview();
      };
      reader.readAsDataURL(file);
    });

    dlg.querySelector("#qb-dlg-img-remove").addEventListener("click", () => {
      imageDataUrl = "";
      imgFileInput.value = "";
      imgThumb.src = "";
      imgBox.hidden = true;
      updateLivePreview();
    });

    dlg.querySelectorAll("[data-close]").forEach((b) =>
      b.addEventListener("click", () => {
        dlg.close();
        dlg.remove();
      }),
    );

    // Lưu câu hỏi
    dlg.querySelector("form").addEventListener("submit", (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.currentTarget);
      const type = String(fd.get("type"));
      const chosenTopic = getChosenTopic() || "Tổng hợp";

      if (topicSel.value === "__new__" && chosenTopic) {
        customTax.topics = [
          ...new Set([...(customTax.topics || []), chosenTopic]),
        ];
        writeJSON(TAX_KEY, customTax);
      }

      const payload = {
        id: editing?.isMine ? editing.id : `q_mine_${Date.now()}`,
        subject: String(fd.get("subject")),
        grade: Number(fd.get("grade")),
        topic: chosenTopic,
        level: String(fd.get("level")),
        type,
        q: String(fd.get("q")).trim(),
        tags: [...attachedTags],
        explanation: String(fd.get("explanation") || "").trim(),
        image: imageDataUrl || undefined,
        isMine: true,
      };

      if (type === "Trắc nghiệm 1 đáp án") {
        payload.options = [0, 1, 2, 3].map((i) =>
          String(fd.get(`opt_${i}`) || "").trim(),
        );
        payload.correct = Number(fd.get("correct") || 0);
      } else if (type === "Đúng / Sai") {
        payload.answer = String(fd.get("tf_correct") || "Đúng");
      } else {
        payload.answer = String(fd.get("answer") || "").trim();
      }

      if (editing?.isMine) {
        Object.assign(editing, payload);
      } else {
        QUESTIONS.unshift(payload);
      }
      saveMineQuestions();
      syncTopicOptions();
      selectedPreviewId = payload.id;
      dlg.close();
      dlg.remove();
      render();
    });
  }

  $("#qb-add").addEventListener("click", () => openQuestionDialog());

  // Thao tác trong khung Xem trước
  $("#qb-preview").addEventListener("click", (e) => {
    const favBtn = e.target.closest("[data-toggle-fav]");
    if (favBtn) {
      const id = favBtn.dataset.toggleFav;
      favIds.has(id) ? favIds.delete(id) : favIds.add(id);
      writeJSON(FAV_KEY, [...favIds]);
      render();
      return;
    }

    const editBtn = e.target.closest("[data-edit-q]");
    if (editBtn) {
      const q = QUESTIONS.find((item) => item.id === editBtn.dataset.editQ);
      if (q) openQuestionDialog(q);
      return;
    }

    const cloneBtn = e.target.closest("[data-clone-q]");
    if (cloneBtn) {
      const q = QUESTIONS.find((item) => item.id === cloneBtn.dataset.cloneQ);
      if (!q) return;
      const copy = {
        ...q,
        id: `q_mine_${Date.now()}`,
        q: `${q.q} (Bản sao)`,
        options: q.options ? [...q.options] : undefined,
        tags: q.tags ? [...q.tags] : [],
        isMine: true,
      };
      QUESTIONS.unshift(copy);
      saveMineQuestions();
      selectedPreviewId = copy.id;
      render();
      return;
    }

    const delBtn = e.target.closest("[data-del-q]");
    if (delBtn) {
      const id = delBtn.dataset.delQ;
      const idx = QUESTIONS.findIndex((item) => item.id === id);
      if (idx !== -1) {
        QUESTIONS.splice(idx, 1);
        deletedIds.add(id);
        checkedIds.delete(id);
        favIds.delete(id);
        saveMineQuestions();
        writeJSON(DELETED_KEY, [...deletedIds]);
        writeJSON(FAV_KEY, [...favIds]);
        if (selectedPreviewId === id) selectedPreviewId = null;
        render();
      }
    }
  });

  // Quản lý Chủ đề & Nhãn
  $("#qb-manage-tax").addEventListener("click", () => {
    const dlg = document.createElement("dialog");
    dlg.className = "qb-dialog";
    dlg.style.width = "min(520px, 95vw)";
    dlg.innerHTML = `
      <form method="dialog" class="qb-dlg-wrap">
        <div class="qb-dlg-head">
          <h3>Quản lý Chủ đề &amp; Nhãn</h3>
          <button type="button" class="qb-dlg-close" data-close>✕</button>
        </div>
        <div style="padding:18px 20px;display:grid;gap:14px;">
          <label style="display:grid;gap:6px;font-size:13px;font-weight:600;">Thêm chủ đề mới
            <input class="input" name="topic" placeholder="Nhập tên chủ đề..." />
          </label>
        </div>
        <div class="qb-dlg-foot">
          <button type="submit" class="btn btn-primary">Thêm</button>
          <button type="button" class="btn" data-close>Đóng</button>
        </div>
      </form>
    `;
    document.body.appendChild(dlg);
    dlg.showModal();
    dlg.querySelectorAll("[data-close]").forEach((b) =>
      b.addEventListener("click", () => {
        dlg.close();
        dlg.remove();
      }),
    );
    dlg.querySelector("form").addEventListener("submit", (ev) => {
      ev.preventDefault();
      const t = String(
        new FormData(ev.currentTarget).get("topic") || "",
      ).trim();
      if (t) {
        customTax.topics = [...new Set([...(customTax.topics || []), t])];
        writeJSON(TAX_KEY, customTax);
        syncTopicOptions();
      }
      dlg.close();
      dlg.remove();
    });
  });

  // Nhập nhiều câu
  $("#qb-bulk-import").addEventListener("click", () => {
    const dlg = document.createElement("dialog");
    dlg.className = "qb-dialog";
    dlg.style.width = "min(620px, 95vw)";
    dlg.innerHTML = `
      <form method="dialog" class="qb-dlg-wrap">
        <div class="qb-dlg-head">
          <h3>Nhập nhiều câu hỏi</h3>
          <button type="button" class="qb-dlg-close" data-close>✕</button>
        </div>
        <div class="qb-form" style="padding:18px 20px;">
          <div class="qb-form-row">
            <label>Môn học
              <select class="select" name="subject">
                ${SUBJECTS.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("")}
              </select>
            </label>
            <label>Khối lớp
              <select class="select" name="grade">
                ${[1, 2, 3, 4, 5].map((g) => `<option value="${g}">Lớp ${g}</option>`).join("")}
              </select>
            </label>
          </div>
          <label>Mỗi dòng 1 câu theo định dạng: <code>Nội dung câu hỏi | Đáp án</code>
            <textarea class="input" name="lines" rows="6" required placeholder="2 + 3 = ? | 5&#10;Thủ đô của Việt Nam là gì? | Hà Nội"></textarea>
          </label>
        </div>
        <div class="qb-dlg-foot">
          <button type="submit" class="btn btn-primary">Nhập câu hỏi</button>
          <button type="button" class="btn" data-close>Hủy</button>
        </div>
      </form>
    `;
    document.body.appendChild(dlg);
    dlg.showModal();
    dlg.querySelectorAll("[data-close]").forEach((b) =>
      b.addEventListener("click", () => {
        dlg.close();
        dlg.remove();
      }),
    );
    dlg.querySelector("form").addEventListener("submit", (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.currentTarget);
      const subject = String(fd.get("subject"));
      const grade = Number(fd.get("grade"));
      const lines = String(fd.get("lines") || "")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);

      lines.forEach((line, i) => {
        const [qText, ans] = line.split("|").map((s) => s.trim());
        if (!qText) return;
        QUESTIONS.unshift({
          id: `q_mine_${Date.now()}_${i}`,
          subject,
          grade,
          topic: "Tổng hợp",
          level: "Nhận biết",
          type: "Điền đáp án",
          q: qText,
          answer: ans || "",
          isMine: true,
        });
      });
      saveMineQuestions();
      syncTopicOptions();
      page = 1;
      dlg.close();
      dlg.remove();
      render();
    });
  });

  renderSavedFilters();
  render();
}
