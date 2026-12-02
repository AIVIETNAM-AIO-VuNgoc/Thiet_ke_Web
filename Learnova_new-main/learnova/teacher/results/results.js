import {
  ASSIGNMENTS,
  ASSIGNMENT_BY_ID,
  CLASSES,
  SUBJECTS,
  JOINED,
  DEMO_NOW,
  subjectName,
  classLabel,
  assignmentStats,
  endOfDay,
  fmtDate,
  fmtDateTime,
  fmtScore,
} from "../../assets/js/data.js";
import {
  hydrateAssignmentsExt,
  getAssignmentPhase,
} from "../assignments/flows.js";
import { getDefaultFilters } from "../../assets/js/prefs.js";
import { esc } from "../../assets/js/learning.js";
import {
  KIND_LABEL,
  correctAnswerText,
  getSubmissionDetail,
  saveSubmissionGrade,
  synchronizeAutomaticGrades,
} from "../../assets/js/results-data.js";

const PER_PAGE = 8;
const PHASES = [
  "Đang giao",
  "Sắp giao",
  "Đã kết thúc",
  "Bản nháp",
  "Đã lưu trữ",
];
const PHASE_CLASS = {
  "Đang giao": "",
  "Sắp giao": "badge-warning",
  "Đã kết thúc": "badge-neutral",
  "Bản nháp": "badge-neutral",
  "Đã lưu trữ": "badge-neutral",
};
/* Bài chưa giao cho học sinh thì chưa có gì để chấm. */
const NOT_GRADABLE = new Set(["Bản nháp", "Sắp giao"]);
const SESSION_KEY = "learnova.results.filters";
const ROSTER_TABS = [
  ["all", "Tất cả"],
  ["pending", "Chờ chấm"],
  ["graded", "Đã chấm"],
  ["missing", "Chưa nộp"],
];

export function init(root) {
  hydrateAssignmentsExt();
  synchronizeAutomaticGrades();

  let sessionState = {};
  try {
    sessionState = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "{}");
  } catch {}

  let tab = sessionState.tab || "all";
  let page = sessionState.page || 1;
  const $ = (s) => root.querySelector(s);

  /* ---------------- Danh sách bài (giao diện như trang "Danh sách bài") ---------------- */
  $("#res-class").insertAdjacentHTML(
    "beforeend",
    CLASSES.map(
      (c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`,
    ).join(""),
  );
  $("#res-subject").insertAdjacentHTML(
    "beforeend",
    SUBJECTS.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join(
      "",
    ),
  );
  if (sessionState.search) $("#res-search").value = sessionState.search;
  if (
    sessionState.classId &&
    CLASSES.some((c) => c.id === sessionState.classId)
  )
    $("#res-class").value = sessionState.classId;
  const preferred = getDefaultFilters().subject;
  $("#res-subject").value =
    sessionState.subject ??
    (SUBJECTS.some((s) => s.id === preferred) ? preferred : "");
  if (sessionState.kind) $("#res-kind").value = sessionState.kind;
  if (sessionState.sort) $("#res-sort").value = sessionState.sort;

  function saveSession() {
    try {
      sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
          tab,
          page,
          search: $("#res-search").value,
          classId: $("#res-class").value,
          subject: $("#res-subject").value,
          kind: $("#res-kind").value,
          sort: $("#res-sort").value,
        }),
      );
    } catch {}
  }
  const hasActiveFilters = () =>
    Boolean(
      $("#res-search").value.trim() ||
      $("#res-class").value ||
      $("#res-subject").value ||
      $("#res-kind").value,
    );

  function renderList() {
    $("#res-clear-filter").hidden = !hasActiveFilters();
    const withPhase = ASSIGNMENTS.filter((a) => !a.deleted).map((a) => ({
      a,
      phase: getAssignmentPhase(a),
      st: assignmentStats(a),
    }));

    $("#res-tabs").innerHTML =
      `<button class="${tab === "all" ? "is-active" : ""}" data-tab="all">Tất cả <span>${withPhase.length}</span></button>` +
      PHASES.map(
        (p) =>
          `<button class="${tab === p ? "is-active" : ""}" data-tab="${p}">${p} <span>${withPhase.filter((x) => x.phase === p).length}</span></button>`,
      ).join("");

    const q = $("#res-search").value.trim().toLowerCase();
    const c = $("#res-class").value;
    const sub = $("#res-subject").value;
    const k = $("#res-kind").value;

    let rows = withPhase.filter(
      ({ a, phase }) =>
        (tab === "all" || phase === tab) &&
        a.title.toLowerCase().includes(q) &&
        (!c || (a.classIds || []).includes(c)) &&
        (!sub || a.subject === sub) &&
        (!k || a.kind === k),
    );
    rows = [...rows].sort((x, y) =>
      $("#res-sort").value === "due"
        ? (x.a.due || "").localeCompare(y.a.due || "")
        : (y.a.created || "").localeCompare(x.a.created || ""),
    );

    const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
    page = Math.min(page, pages);
    const start = (page - 1) * PER_PAGE;
    const slice = rows.slice(start, start + PER_PAGE);

    $("#res-body").innerHTML =
      slice
        .map(({ a, phase, st }) => {
          const p = Math.round(st.rate * 100);
          const started = !NOT_GRADABLE.has(phase);
          const qCount = a.questions?.length || a.questionIds?.length || 0;
          return `<tr data-row="${esc(a.id)}" ${started ? "" : 'data-locked="1"'}>
        <td>
          <button class="res-title" data-grade="${esc(a.id)}" ${started ? "" : "disabled"}>${esc(a.title)}</button>
          <small>Tạo ${fmtDate(a.created)}${qCount ? ` · ${qCount} câu` : ""}${a.grading === "manual" ? " · Giáo viên chấm" : " · Chấm tự động"}</small>
        </td>
        <td>${esc(subjectName(a.subject))}</td>
        <td>${esc(classLabel(a) || "Chưa gán lớp")}</td>
        <td><span class="badge ${a.kind === "Bài tập" ? "badge-neutral" : ""}">${esc(a.kind)}</span></td>
        <td>${a.due ? fmtDate(a.due) : "Chưa đặt"}</td>
        <td><div class="res-progress">${started ? `${st.submitted}/${st.expected} học sinh · ${p}%` : `0/${st.expected} học sinh`}<i><b style="width:${started ? p : 0}%"></b></i></div></td>
        <td>${fmtScore(st.avg)}</td>
        <td><span class="badge ${PHASE_CLASS[phase] || ""}">${esc(phase)}</span></td>
        <td><button class="btn btn-sm btn-primary" data-grade="${esc(a.id)}" ${started ? "" : `disabled title="Bài chưa được giao cho học sinh"`}>${st.pending || !st.submitted ? "Chấm bài" : "Xem kết quả"}${st.pending ? ` (${st.pending})` : ""}</button></td>
      </tr>`;
        })
        .join("") ||
      `<tr><td colspan="9" class="muted" style="text-align:center;padding:32px">Chưa có bài nào ở mục này.</td></tr>`;

    $("#res-range").textContent = rows.length
      ? `Hiển thị ${start + 1}–${start + slice.length} / ${rows.length} bài`
      : "";
    $("#res-pages").innerHTML = Array.from(
      { length: pages },
      (_, i) =>
        `<button data-p="${i + 1}" class="${i + 1 === page ? "is-active" : ""}">${i + 1}</button>`,
    ).join("");
    saveSession();
  }

  $("#res-tabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]");
    if (!b) return;
    tab = b.dataset.tab;
    page = 1;
    renderList();
  });
  [
    "#res-search",
    "#res-class",
    "#res-subject",
    "#res-kind",
    "#res-sort",
  ].forEach((s) =>
    $(s).addEventListener("input", () => {
      page = 1;
      renderList();
    }),
  );
  $("#res-clear-filter").addEventListener("click", () => {
    $("#res-search").value = "";
    $("#res-class").value = "";
    $("#res-subject").value = "";
    $("#res-kind").value = "";
    page = 1;
    renderList();
  });
  $("#res-pages").addEventListener("click", (e) => {
    const b = e.target.closest("[data-p]");
    if (b) {
      page = +b.dataset.p;
      renderList();
    }
  });

  /* ---------------- Chi tiết kết quả & chấm bài ---------------- */
  let asg = null; // bài đang chấm
  let rosterTab = "pending";
  let rosterSearch = "";
  let currentId = null; // mã học sinh đang mở
  let dirty = false;

  const rowsOf = () => JOINED.filter((r) => r.assignmentId === asg.id);
  const isOverdue = () => asg.due && endOfDay(asg.due) < DEMO_NOW;
  function statusOf(r) {
    if (r.submitted)
      return r.graded
        ? { key: "graded", label: (r.autoGraded ?? (asg.grading === "auto")) ? "Đã tự động chấm" : "Đã chấm", cls: "" }
        : { key: "pending", label: "Chờ chấm", cls: "badge-warning" };
    return isOverdue()
      ? { key: "missing", label: "Quá hạn", cls: "badge-danger" }
      : { key: "missing", label: "Chưa nộp", cls: "badge-neutral" };
  }
  const sortedRows = () =>
    [...rowsOf()].sort((x, y) =>
      (x.s?.name || "").localeCompare(y.s?.name || "", "vi"),
    );
  function visibleRows() {
    const q = rosterSearch.trim().toLowerCase();
    return sortedRows().filter(
      (r) =>
        (rosterTab === "all" || statusOf(r).key === rosterTab) &&
        (r.s?.name || "").toLowerCase().includes(q),
    );
  }

  async function confirmLeave() {
    if (!dirty) return true;
    const dialog = $("#rg-leave-dialog");
    if (dialog.open) return false;
    dialog.returnValue = "cancel";
    return new Promise((resolve) => {
      dialog.addEventListener("close", () => resolve(dialog.returnValue === "discard"), { once: true });
      dialog.showModal();
    });
  }

  function renderStats() {
    const rows = rowsOf();
    const submitted = rows.filter((r) => r.submitted);
    const graded = submitted.filter((r) => r.graded);
    const scored = rows.filter((r) => r.score != null);
    const avg = scored.length
      ? scored.reduce((t, r) => t + r.score, 0) / scored.length
      : null;
    const stat = (label, value) =>
      `<div class="rg-stat"><small>${label}</small><strong>${value}</strong></div>`;
    $("#rg-stats").innerHTML =
      stat("Đã nộp", `${submitted.length}/${rows.length}`) +
      stat("Chờ chấm", submitted.length - graded.length) +
      stat("Đã chấm", graded.length) +
      stat("Chưa nộp", rows.length - submitted.length) +
      stat("Điểm TB", fmtScore(avg));
  }

  function renderRoster() {
    const rows = sortedRows();
    const count = (key) =>
      key === "all"
        ? rows.length
        : rows.filter((r) => statusOf(r).key === key).length;
    $("#rg-tabs").innerHTML = ROSTER_TABS.map(
      ([key, label]) =>
        `<button type="button" class="${rosterTab === key ? "is-active" : ""}" data-rtab="${key}">${label} <span>${count(key)}</span></button>`,
    ).join("");
    const list = visibleRows();
    $("#rg-students").innerHTML =
      list
        .map((r) => {
          const st = statusOf(r);
          return `<li><button type="button" class="rg-student ${r.studentId === currentId ? "is-active" : ""}" data-student="${esc(r.studentId)}">
            <span><b>${esc(r.s?.name || r.studentId)}</b><small>${esc(r.s?.classId || "")}${r.submitted && r.at ? ` · nộp ${fmtDateTime(r.at)}` : ""}</small></span>
            <span><span class="badge ${st.cls}">${st.label}</span>${r.score != null ? `<br><small>${fmtScore(r.score)}/10</small>` : ""}</span>
          </button></li>`;
        })
        .join("") ||
      `<li class="rg-empty">Không có học sinh nào ở mục này.</li>`;
  }

  function optionsHTML(q, it) {
    return `<ul class="rg-opts">${q.options
      .map((text, i) => {
        const key = i === q.correct;
        const picked = i === it.selected;
        return `<li class="${key ? "is-key" : ""} ${picked && !key ? "is-picked-wrong" : ""}">
          <b>${String.fromCharCode(65 + i)}.</b> <span>${esc(text)}</span>
          <em>${[picked ? "Học sinh chọn" : "", key ? "Đáp án đúng" : ""].filter(Boolean).join(" · ")}</em></li>`;
      })
      .join("")}</ul>`;
  }

  function questionHTML(it) {
    const q = it.question;
    const state =
      it.correct === true
        ? "is-right"
        : it.correct === false
          ? "is-wrong"
          : "is-manual";
    const badge =
      it.correct === true
        ? `<span class="badge">Máy chấm: Đúng</span>`
        : it.correct === false
          ? `<span class="badge badge-danger">Máy chấm: Sai</span>`
          : `<span class="badge badge-warning">Giáo viên chấm</span>`;
    let body;
    if (q.kind === "mc") body = optionsHTML(q, it);
    else
      body = `<div class="rg-answer"><small>Học sinh trả lời</small>${esc(it.response || "(Bỏ trống)").replace(/\n/g, "<br>")}</div>
        <div class="rg-key"><small>${q.kind === "essay" ? "Tiêu chí chấm" : "Đáp án đúng"}</small>${esc(correctAnswerText(q))}</div>`;
    return `<article class="rg-q ${state}" data-q="${esc(q.id)}">
      <div class="rg-q-head">
        <strong>Câu ${q.no}</strong>
        <small>${esc(KIND_LABEL[q.kind])}${q.level ? ` · ${esc(q.level)}` : ""}${q.topic ? ` · ${esc(q.topic)}` : ""} · ${q.points} điểm</small>
        ${badge}
      </div>
      <div class="rg-q-text">${esc(q.q)}</div>
      ${body}
      <div class="rg-score">
        <label for="sc-${esc(q.id)}">Điểm (0–${q.points})</label>
        <input class="input" id="sc-${esc(q.id)}" data-score="${esc(q.id)}" data-no="${q.no}" data-max="${q.points}" type="number" min="0" max="${q.points}" step="0.01" required aria-describedby="err-sc-${esc(q.id)}" value="${it.score ?? ""}">
        <button class="btn btn-sm" type="button" data-fill="${esc(q.id)}" data-val="${q.points}">Đủ điểm</button>
        <button class="btn btn-sm" type="button" data-fill="${esc(q.id)}" data-val="0">0 điểm</button>
        <input class="input rg-note" data-note="${esc(q.id)}" maxlength="500" placeholder="Nhận xét cho câu này (không bắt buộc)" value="${esc(it.note)}">
        <small class="rg-score-error" id="err-sc-${esc(q.id)}" hidden></small>
      </div>
    </article>`;
  }

  function renderWork() {
    const mount = $("#rg-work");
    const row = rowsOf().find((r) => r.studentId === currentId);
    dirty = false;
    if (!row) {
      mount.innerHTML = `<div class="rg-empty">Chọn một học sinh ở danh sách bên trái để xem bài làm và chấm điểm.</div>`;
      return;
    }
    const st = statusOf(row);
    const head = `<div class="rg-who">
      <div><b>${esc(row.s?.name || row.studentId)}</b> · Lớp ${esc(row.s?.classId || "")}
        <span class="badge ${st.cls}">${st.label}</span>
        ${row.submitted && row.at ? `<br><small class="muted">Nộp lúc ${fmtDateTime(row.at)}</small>` : ""}</div>`;
    if (!row.submitted) {
      mount.innerHTML = `${head}</div><div class="rg-empty">${esc(row.s?.name || "Học sinh")} chưa nộp bài nên chưa có nội dung để chấm.</div>`;
      return;
    }
    const d = getSubmissionDetail(row);
    mount.innerHTML = `<form id="rg-form" data-sid="${esc(row.studentId)}" novalidate>
      ${head}<div class="rg-total"><span id="rg-live-total">${fmtScore(d.total)}</span><small> / ${d.paper.total} điểm</small></div></div>
      <p class="rg-form-error" id="rg-form-error" role="alert" hidden></p>
      ${row.graded && (row.autoGraded ?? (asg.grading === "auto")) ? '<p class="rg-note-auto" role="status">Đã tự động chấm. Bạn có thể bổ sung nhận xét hoặc điều chỉnh điểm rồi lưu.</p>' : ""}
      ${d.mismatch != null ? `<p class="rg-note-warn">Điểm tổng đã lưu trước đó là ${fmtScore(d.mismatch)} (chấm ở màn hình khác), chưa khớp điểm từng câu. Hãy rà lại từng câu rồi lưu để đồng bộ.</p>` : ""}
      ${d.allScored ? "" : `<p class="rg-note-warn">Các câu trắc nghiệm, đúng/sai, điền đáp án đã được máy chấm sẵn (có thể sửa). Hãy nhập điểm cho các câu tự luận rồi lưu.</p>`}
      <div class="rg-questions">${d.items.map(questionHTML).join("")}</div>
      <div class="rg-foot" style="margin-top:16px">
        <label class="field"><span>Nhận xét chung cho học sinh</span>
          <textarea class="input" id="rg-comment" rows="3" maxlength="2000" placeholder="Nhận xét bài làm...">${esc(d.comment)}</textarea></label>
        <div class="rg-foot-actions">
          <button class="btn" type="button" id="rg-auto">Chấm lại trắc nghiệm tự động</button>
          <button class="btn" type="submit">Lưu điểm</button>
          <button class="btn btn-primary" type="button" id="rg-save-next">Lưu và chấm bài tiếp theo</button>
        </div>
      </div>
    </form>`;
    mount._detail = d;
  }

  const liveTotal = () => {
    const total = [...root.querySelectorAll("[data-score]")].reduce(
      (t, i) => t + (Number.isFinite(i.valueAsNumber) ? i.valueAsNumber : 0),
      0,
    );
    const el = $("#rg-live-total");
    if (el) el.textContent = fmtScore(Math.round(total * 100) / 100);
  };

  async function selectStudent(id) {
    if (id === currentId || !await confirmLeave()) return;
    currentId = id;
    renderRoster();
    renderWork();
  }

  async function openAssignment(id, studentId) {
    const a = ASSIGNMENT_BY_ID[id];
    if (!a || NOT_GRADABLE.has(getAssignmentPhase(a)) || !await confirmLeave()) return;
    asg = a;
    const rows = rowsOf();
    const pending = rows.some((r) => r.submitted && !r.graded);
    rosterTab = pending && !studentId ? "pending" : "all";
    rosterSearch = "";
    $("#rg-search").value = "";
    $("#rg-name").textContent = a.title;
    $("#rg-meta").textContent =
      `${subjectName(a.subject)} · ${a.kind} · Lớp ${classLabel(a)} · Hạn nộp ${a.due ? fmtDate(a.due) : "chưa đặt"}${a.grading === "manual" ? " · Giáo viên chấm" : " · Chấm tự động"}`;
    $("#res-list").hidden = true;
    $("#res-grade").hidden = false;
    renderStats();
    const first = rows.find((r) => r.studentId === studentId) || visibleRows()[0] || sortedRows().find((r) => r.submitted);
    currentId = first?.studentId ?? null;
    renderRoster();
    renderWork();
    window.scrollTo(0, 0);
  }

  async function backToList() {
    if (!await confirmLeave()) return;
    dirty = false;
    asg = null;
    currentId = null;
    $("#res-grade").hidden = true;
    $("#res-list").hidden = false;
    renderList();
  }

  function collect() {
    const scores = {},
      notes = {};
    root.querySelectorAll("[data-score]").forEach((i) => {
      scores[i.dataset.score] = i.value;
    });
    root.querySelectorAll("[data-note]").forEach((i) => {
      notes[i.dataset.note] = i.value.trim();
    });
    return { scores, notes, comment: $("#rg-comment")?.value ?? "" };
  }

  function save(goNext) {
    const form = $("#rg-form");
    if (!form) return;
    const row = rowsOf().find((r) => r.studentId === form.dataset.sid);
    if (!row) return;
    const inputs = [...form.querySelectorAll("[data-score]")];
    let bad = null;
    for (const input of inputs) {
      const valid = input.checkValidity();
      input.setAttribute("aria-invalid", String(!valid));
      const message = root.querySelector(`[id="err-${input.id}"]`);
      message.hidden = valid;
      message.textContent = valid ? "" : input.validity.valueMissing
        ? `Vui lòng nhập điểm cho câu ${input.dataset.no}.`
        : `Điểm câu ${input.dataset.no} phải từ 0 đến ${input.dataset.max}, tối đa 2 chữ số thập phân.`;
      if (!valid && !bad) bad = input;
    }
    const error = $("#rg-form-error");
    error.hidden = !bad;
    if (bad) {
      error.textContent = "Chưa lưu điểm. Vui lòng kiểm tra các câu được đánh dấu bên dưới.";
      bad.focus();
      return;
    }
    const res = saveSubmissionGrade(row, collect());
    if (!res.ok) {
      error.textContent = res.error || "Không lưu được điểm.";
      error.hidden = false;
      return;
    }
    dirty = false;
    window.Learnova?.toast(
      `Đã lưu điểm ${row.s?.name || ""}: ${fmtScore(res.total)}/10.`,
    );
    renderStats();
    if (goNext) {
      const order = sortedRows();
      const at = order.findIndex((r) => r.studentId === row.studentId);
      const next = [...order.slice(at + 1), ...order.slice(0, at)].find(
        (r) => r.submitted && !r.graded,
      );
      if (next) currentId = next.studentId;
      else window.Learnova?.toast("Đã chấm hết bài chờ.");
    }
    renderRoster();
    renderWork();
  }

  /* ---------------- Sự kiện ---------------- */
  root.addEventListener("click", (e) => {
    const t = e.target;
    const grade = t.closest("[data-grade]");
    if (grade && !grade.disabled) return openAssignment(grade.dataset.grade);
    const tr = t.closest("tr[data-row]");
    if (tr && !tr.dataset.locked && !t.closest("button"))
      return openAssignment(tr.dataset.row);
    if (t.closest("#rg-back")) return backToList();
    const rt = t.closest("[data-rtab]");
    if (rt) {
      rosterTab = rt.dataset.rtab;
      return renderRoster();
    }
    const stu = t.closest("[data-student]");
    if (stu && stu.classList.contains("rg-student"))
      return selectStudent(stu.dataset.student);
    const fill = t.closest("[data-fill]");
    if (fill) {
      const input = root.querySelector(`[data-score="${fill.dataset.fill}"]`);
      input.value = fill.dataset.val;
      dirty = true;
      return liveTotal();
    }
    if (t.closest("#rg-auto")) {
      const d = $("#rg-work")._detail;
      d?.items.forEach((it) => {
        if (it.correct == null) return;
        const input = root.querySelector(`[data-score="${it.question.id}"]`);
        if (input) input.value = it.correct ? it.question.points : 0;
      });
      dirty = true;
      return liveTotal();
    }
    if (t.closest("#rg-save-next")) return save(true);
  });
  root.addEventListener("input", (e) => {
    if (e.target.id === "rg-search") {
      rosterSearch = e.target.value;
      return renderRoster();
    }
    if (e.target.closest("#rg-form")) {
      dirty = true;
      if (e.target.matches("[data-score]")) {
        e.target.removeAttribute("aria-invalid");
        root.querySelector(`[id="err-${e.target.id}"]`).hidden = true;
        liveTotal();
      }
    }
  });
  root.addEventListener("submit", (e) => {
    if (e.target.id !== "rg-form") return;
    e.preventDefault();
    save(false);
  });
  root.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || !e.target.matches?.("[data-score]")) return;
    e.preventDefault();
    const all = [...root.querySelectorAll("[data-score]")];
    all[all.indexOf(e.target) + 1]?.focus();
  });

  renderList();
  try {
    const preset = JSON.parse(sessionStorage.getItem("learnova.results.preset") || "null");
    sessionStorage.removeItem("learnova.results.preset");
    if (preset?.assignmentId) openAssignment(preset.assignmentId, preset.studentId);
  } catch { /* Không có bài được chọn từ Tổng quan. */ }
  return () => {
    dirty = false;
    if ($("#rg-leave-dialog").open) $("#rg-leave-dialog").close("cancel");
  };
}
