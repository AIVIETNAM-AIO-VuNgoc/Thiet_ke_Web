import { computeDashboard, className } from "./dashboard.js";
import { initCharts } from "./charts.js";
import { reportPreview } from "./export.js";
import { approvedComment, approveComment } from "../../assets/js/learning.js";
import {
  ACCOUNT,
  CLASSES,
  SUBJECTS,
  STUDENTS,
  STUDENT_BY_ID,
  LINK_LABEL,
  PERIODS,
  REPORT_CONTENT,
  REPORT_CHANNELS,
  studentsOf,
  buildComment,
  fmtScore,
  fmtDate,
  fmtDateTime,
  pct,
  subjectName,
  demoNow,
  toISO,
} from "../../assets/js/data.js";
import {
  attentionLabel,
  getAttentionCriteria,
  getDefaultFilters,
} from "../../assets/js/prefs.js";
import { getLog, addLog } from "../../assets/js/reports.js";

const esc = (t) =>
  String(t).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const LINK_BADGE = {
  linked: "",
  pending: "badge-warning",
  none: "badge-neutral",
};
export function init(root) {
  const $ = (s) => root.querySelector(s);
  const dlg = $("#an-dialog");
  // Bộ lọc mặc định từ Cài đặt.
  const prefs = getDefaultFilters();
  const periodId =
    {
      all: PERIODS.find((p) => !p.days)?.id,
      term: PERIODS.find((p) => !p.days)?.id,
      "7d": PERIODS.find((p) => p.days === 7)?.id,
      "30d": "30",
    }[prefs.range] || "30";
  const defaults = {
    classId: "",
    studentId: "",
    subject: SUBJECTS.some((s) => s.id === prefs.subject) ? prefs.subject : "",
    period: periodId,
    kind: "",
  };
  const state = { ...defaults };
  let currentDashboard;
  const renderCharts = initCharts(root, () => currentDashboard);
  let target = null; // người nhận đang mở trong hộp thoại gửi

  /* ---------- bộ lọc ---------- */
  $("#an-class").innerHTML =
    `<option value="">Tất cả lớp</option>` +
    CLASSES.map(
      (c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`,
    ).join("");
  $("#an-subject").innerHTML =
    `<option value="">Tất cả môn</option>` +
    SUBJECTS.map((s) => `<option value="${s.id}">${s.name}</option>`).join("");
  $("#an-period").innerHTML = PERIODS.map(
    (p) =>
      `<option value="${p.id}" ${p.id === state.period ? "selected" : ""}>${p.label}</option>`,
  ).join("");
  function fillStudents() {
    const list = state.classId ? studentsOf(state.classId) : STUDENTS;
    $("#an-student").innerHTML =
      `<option value="">Tất cả học sinh</option>` +
      list.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}${state.classId ? "" : ` · ${esc(className(s.classId))}`}</option>`).join("");
    $("#an-student").disabled = !list.length;
    $("#an-student").value = state.studentId;
  }
  function syncControls() {
    $("#an-class").value = state.classId;
    fillStudents();
    $("#an-subject").value = state.subject;
    $("#an-period").value = state.period;
    $("#an-kind").value = state.kind;
  }

  /* ---------- tính toán ---------- */
  function compute() { return computeDashboard(state); }
  const periodLabel = () =>
    PERIODS.find((p) => p.id === state.period).label.toLowerCase();
  const scopeLabel = () =>
    state.studentId
      ? STUDENT_BY_ID[state.studentId].name
      : state.classId
        ? className(state.classId)
        : "Tất cả các lớp";

  /* ---------- vẽ từng khối ---------- */
  function renderKpis({kpis}) {
    $('#an-kpis').innerHTML = kpis.map((k,i) => `<article class="card stat-card an-kpi"><div class="an-kpi-top"><span class="stat-label">${esc(k.label)}</span><span class="an-kpi-index">0${i+1}</span></div><div class="stat-value ${String(k.value).length > 12 ? 'an-kpi-long' : ''}">${esc(k.value)}</div><p class="stat-note">${esc(k.note)}</p></article>`).join('');
  }
  function renderStudentCard(c) {
    $('#an-personal').hidden = !state.studentId;
    if (!state.studentId) { $('#an-student-extra').innerHTML = ''; return; }
    const sum = c.sums[0], student = sum.student, parent = student.parent, comment = approvedComment(student.id);
    $('#an-personal-sub').textContent = `${student.name} · ${className(student.classId)} · ${periodLabel()}`;
    $('#an-student-extra').innerHTML = `<div class="an-extra"><div><h3>Phụ huynh liên kết</h3>${parent ? `<strong>${esc(parent.name)}</strong> (${esc(parent.relation)})<p class="muted">${esc(parent.phone)} · ${esc(parent.email)}</p>` : '<p class="muted">Chưa có thông tin phụ huynh.</p>'}<span class="badge ${LINK_BADGE[student.link]}">${LINK_LABEL[student.link]}</span></div><div><label for="an-student-comment">Nhận xét chung</label><p class="card-sub" id="an-comment-status">${comment?.approved ? 'Nhận xét của giáo viên · đã lưu và duyệt' : 'Nhận xét gợi ý (tự động) · giáo viên có thể sửa trước khi lưu'}</p><textarea class="input" id="an-student-comment" rows="4" maxlength="2000" placeholder="Nhập nhận xét chung về kết quả, tiến bộ và nội dung cần củng cố...">${esc(comment?.text ?? buildComment(sum))}</textarea><button class="btn btn-primary btn-sm" data-approve-student="${esc(student.id)}">Lưu và duyệt nhận xét chung</button><p class="card-sub">Nhận xét đã duyệt được dùng trong báo cáo PDF và kết quả gửi phụ huynh.</p></div></div>`;
  }

  function renderWatch({ support }) {
    const list = [...support].sort((a,b) => (a.avg ?? 11)-(b.avg ?? 11));
    $("#an-watch").innerHTML =
      list
        .map((x) => {
          const rule = getAttentionCriteria();
          const why = [
            x.avg != null && x.avg < rule.avgBelow
              ? `Điểm TB ${fmtScore(x.avg)}`
              : "",
            x.progress != null && x.progress <= -1 ? `Giảm ${fmtScore(Math.abs(x.progress))} điểm so với kỳ trước` : "",
            x.missing >= rule.overdueAtLeast
              ? `${x.missing} bài quá hạn chưa nộp`
              : "",
          ]
            .filter(Boolean)
            .join(" · ");
          return `<li><div><button class="an-link" data-view-student-full="${x.student.id}">${esc(x.student.name)}</button><small>${esc(className(x.student.classId))} · ${why}</small></div>
        <button class="btn btn-sm" data-send-one="${x.student.id}">Gửi PH</button></li>`;
        })
        .join("") ||
      `<li class="empty">Không có học sinh cần quan tâm trong phạm vi này.</li>`;
  }
  function renderHistory() {
    $("#an-history").innerHTML =
      `<table class="table"><thead><tr><th>Phạm vi / ngày</th><th>Nội dung</th><th>Kênh</th><th>Trạng thái</th></tr></thead><tbody>${
        getLog()
          .map(
            (e) =>
              `<tr><td>${esc(e.scope)}<small>${fmtDateTime(e.at)} · ${e.count} phụ huynh · bỏ qua ${e.skipped || 0}</small></td><td>${esc(e.content.join(", "))}</td><td>${esc(e.channels.join(", "))}</td><td><span class="badge">${esc(e.status || "Đã ghi nhận (bản minh họa)")}</span></td></tr>`,
          )
          .join("") || '<tr><td colspan="4">Chưa có lịch sử ghi nhận.</td></tr>'
      }</tbody></table>`;
  }
  function render() {
    const c = compute();
    currentDashboard = c;
    $("#an-scope-label").textContent = `${scopeLabel()} · ${periodLabel()} · ${state.subject ? subjectName(state.subject) : "Tất cả môn"} · ${state.kind || "Tất cả bài"}`;
    $("#an-send-top-label").textContent = state.studentId
      ? "Gửi cho phụ huynh của em"
      : state.classId
        ? `Gửi cả ${className(state.classId)} cho phụ huynh`
        : "Gửi kết quả cho phụ huynh";
    renderKpis(c);
    renderCharts();
    renderStudentCard(c);
    renderWatch(c);
    renderHistory();
  }

  /* ---------- hộp thoại: gửi kết quả cho phụ huynh ---------- */
  function previewHTML(student) {
    const sum = target.summaries.get(student.id);
    const on = new Set(
      [...dlg.querySelectorAll("[name=content]:checked")].map((i) => i.value),
    );
    const note = dlg.querySelector("#an-note")?.value.trim();
    let h = `<p>Kính gửi phụ huynh em <b>${esc(student.name)}</b> (${esc(className(student.classId))}),</p><p>Kết quả học tập – ${periodLabel()}:</p>`;
    if (on.has("scores"))
      h += `<table>${SUBJECTS.map((s) => `<tr><td>${s.name}</td><td>${fmtScore(sum.bySubject[s.id].avg)}</td></tr>`).join("")}</table>`;
    if (on.has("level"))
      h += `<p>Mức đánh giá: <b>${sum.level?.label ?? "Chưa có điểm"}</b> (điểm TB ${fmtScore(sum.avg)})</p>`;
    if (on.has("missing"))
      h += `<p>Bài chưa nộp (quá hạn): <b>${sum.missing}</b></p>`;
    if (on.has("comment")) {
      const comment = approvedComment(student.id);
      h += `<p><b>${comment?.approved ? "Nhận xét của giáo viên" : "Nhận xét gợi ý (tự động)"}:</b> ${esc(comment?.text ?? buildComment(sum))}</p>`;
    }
    h += `<p>Hoàn thành bài: ${pct(sum.completion.rate)} (${sum.completion.completed}/${sum.completion.total} lượt giao).</p>`;
    if (note) h += `<p>Lời nhắn của giáo viên: ${esc(note)}</p>`;
    return (
      h + `<p>Trân trọng,<br>${esc(ACCOUNT.name)} – ${esc(ACCOUNT.school)}</p>`
    );
  }
  function openSend(t) {
    target = t;
    target.summaries = new Map(compute().sums.map(s => [s.student.id,s]));
    const rec = t.ids.map((id) => STUDENT_BY_ID[id]).filter(Boolean);
    if (!rec.length) {
      window.Learnova.toast("Chưa có học sinh trong phạm vi đã chọn.");
      return;
    }
    const ok = rec.filter((s) => s.link === "linked"),
      pend = rec.filter((s) => s.link === "pending"),
      none = rec.filter((s) => s.link === "none");
    const locked = ACCOUNT.plan !== "pro";
    $("#an-d-sub").textContent = `${t.label} · ${periodLabel()}`;
    $("#an-d-body").innerHTML = `
      ${locked ? `<div class="an-lock">Tính năng gửi kết quả cho phụ huynh thuộc gói Pro. <a href="#/billing">Xem gói dịch vụ</a></div>` : ""}
      <div><span class="an-d-label">Người nhận</span><div class="an-chips">
        <span class="an-chip">${ok.length} phụ huynh đủ điều kiện ghi nhận</span>
        ${pend.length ? `<span class="an-chip warn">${pend.length} chờ xác nhận – bỏ qua</span>` : ""}
        ${none.length ? `<span class="an-chip off">${none.length} chưa có thông tin – bỏ qua</span>` : ""}</div>
        ${ok.length ? "" : `<p class="card-sub" style="margin-top:8px">Chưa có phụ huynh đã liên kết. Hãy mời phụ huynh ở trang Danh sách học sinh.</p>`}</div>
      <div><span class="an-d-label">Nội dung gửi</span><div class="an-opts">${REPORT_CONTENT.map((o) => `<label class="check"><input type="checkbox" name="content" value="${o.id}" checked> ${o.id === "comment" ? "Nhận xét (cần giáo viên duyệt)" : o.label}</label>`).join("")}</div></div>
      <div><span class="an-d-label">Kênh gửi</span><div class="an-opts">${REPORT_CHANNELS.map((o) => `<label class="check"><input type="checkbox" name="channel" value="${o.id}" checked> ${o.label}</label>`).join("")}</div></div>
      <div><h3 class="an-d-label">Duyệt nhận xét trước khi ghi nhận</h3><p class="card-sub">Nhận xét gợi ý (tự động) có thể sửa. Chỉ nội dung được duyệt mới mang nhãn “Nhận xét của giáo viên”.</p>
      <div class="an-review-list">${ok
        .map((student) => {
          const comment = approvedComment(student.id);
          const sum = target.summaries.get(student.id);
          return `<details><summary>${esc(student.name)} · ${comment?.approved ? "Đã duyệt" : "Chưa duyệt"}</summary><label for="review-${student.id}">${comment?.approved ? "Nhận xét của giáo viên" : "Nhận xét gợi ý (tự động)"}</label><textarea class="input" id="review-${student.id}" data-review="${student.id}" maxlength="2000" rows="3">${esc(comment?.text ?? buildComment(sum))}</textarea></details>`;
        })
        .join(
          "",
        )}</div><button class="btn btn-sm" data-approve-reviews>Duyệt và lưu các nhận xét bên trên</button></div>
      <p class="an-lock">Bản minh họa: chỉ lưu lịch sử trong trình duyệt, chưa gửi thông báo hoặc email thực tế.</p>
      <div><label class="an-d-label" for="an-note">Lời nhắn của giáo viên (không bắt buộc)</label><textarea class="input an-note" id="an-note" maxlength="300" placeholder="Ví dụ: Cô cảm ơn phụ huynh đã đồng hành cùng con."></textarea></div>
      <div><span class="an-d-label">Xem trước${ok[0] ? ` – gửi tới phụ huynh em ${esc(ok[0].name)}` : ""}</span><div class="an-preview" id="an-preview">${previewHTML(ok[0] ?? rec[0])}</div></div>`;
    $("#an-d-send").disabled = locked || !ok.length;
    target.ok = ok;
    target.total = rec.length;
    refreshPreview();
    if (!dlg.open) dlg.showModal();
  }
  const refreshPreview = () => {
    if (target)
      $("#an-preview").innerHTML = previewHTML(
        target.ok[0] ?? STUDENT_BY_ID[target.ids[0]],
      );
  };
  dlg.addEventListener("input", (e) => {
    if (e.target.dataset.review) e.target.dataset.dirty = "true";
    refreshPreview();
  });
  dlg.addEventListener("click", (e) => {
    if (!e.target.closest("[data-approve-reviews]")) return;
    const editors = [...dlg.querySelectorAll("[data-review]")];
    if (editors.some((el) => !el.value.trim()))
      return window.Learnova.toast("Vui lòng nhập đủ nhận xét.");
    let saved = true;
    for (const el of editors) {
      if (!approveComment(el.dataset.review, el.value.trim())) {
        saved = false;
        break;
      }
      delete el.dataset.dirty;
      el.closest("details").querySelector("summary").textContent =
        `${STUDENT_BY_ID[el.dataset.review].name} · Đã duyệt`;
      el.previousElementSibling.textContent = "Nhận xét của giáo viên";
    }
    if (saved) window.Learnova.toast("Đã duyệt và lưu nhận xét của giáo viên.");
    refreshPreview();
  });
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg || e.target.closest("[data-close]")) dlg.close();
    if (e.target.closest("a")) dlg.close();
  });
  $("#an-d-send").addEventListener("click", () => {
    const content = [...dlg.querySelectorAll("[name=content]:checked")].map(
      (i) => REPORT_CONTENT.find((o) => o.id === i.value).label,
    );
    const channels = [...dlg.querySelectorAll("[name=channel]:checked")].map(
      (i) => REPORT_CHANNELS.find((o) => o.id === i.value).label,
    );
    if (!content.length || !channels.length) {
      window.Learnova.toast("Chọn ít nhất 1 nội dung và 1 kênh gửi");
      return;
    }
    if (content.includes("Nhận xét của giáo viên")) {
      const dirty = [...dlg.querySelectorAll("[data-review]")].some(
        (el) => el.dataset.dirty,
      );
      if (dirty || target.ok.some((s) => !approvedComment(s.id)?.approved))
        return window.Learnova.toast(
          "Vui lòng duyệt các nhận xét trước khi ghi nhận.",
        );
    }
    const comments = Object.fromEntries(
      target.ok.map((s) => [s.id, approvedComment(s.id)?.text || ""]),
    );
    const saved = addLog({
      status: "Đã ghi nhận (bản minh họa)",
      recipients: target.ok.map((s) => s.id),
      comments,
      note: $("#an-note").value.trim(),
      filters: {
        classId: state.classId,
        subject: state.subject,
        kind: state.kind,
        period: state.period,
      },
      at: demoNow().getTime(),
      scope: target.label,
      count: target.ok.length,
      skipped: target.total - target.ok.length,
      content,
      channels,
    });
    if (!saved) return;
    window.Learnova.toast(
      `Đã ghi nhận (bản minh họa): ${target.ok.length} phụ huynh`,
    );
    dlg.close();
    renderHistory();
  });

  root.addEventListener('input', e => {
    if (e.target.id === 'an-student-comment') $('#an-comment-status').textContent = 'Đang chỉnh sửa · chưa lưu và duyệt';
  });
  /* ---------- sự kiện ---------- */
  const change = (k) => (e) => {
    state[k] = e.target.value;
    if (k === "classId") {
      state.studentId = "";
      fillStudents();
    }
    render();
  };
  $("#an-class").addEventListener("change", change("classId"));
  $("#an-student").addEventListener("change", change("studentId"));
  $("#an-subject").addEventListener("change", change("subject"));
  $("#an-period").addEventListener("change", change("period"));
  $("#an-kind").addEventListener("change", change("kind"));
  $("#an-export").addEventListener("click", () =>
    reportPreview(
      compute(),
      `${scopeLabel()} · ${periodLabel()} · ${state.kind || "Tất cả loại bài"} · ${state.subject ? subjectName(state.subject) : "Tất cả môn"}`,
    ),
  );
  $("#an-reset").addEventListener("click", () => {
    Object.assign(state, defaults);
    syncControls();
    render();
  });
  $("#an-send-top").addEventListener("click", () => {
    const c = compute();
    openSend({ ids: c.scope.map((s) => s.id), label: scopeLabel() });
  });
  root.addEventListener("click", (e) => {
    const g = (a) => e.target.closest(`[${a}]`)?.getAttribute(a);
    const approveId = g("data-approve-student");
    if (approveId) {
      const text = $("#an-student-comment").value.trim();
      if (!text) return window.Learnova.toast("Vui lòng nhập nhận xét.");
      if (approveComment(approveId, text)) {
        renderStudentCard(compute());
        window.Learnova.toast("Đã lưu nhận xét chung của giáo viên.");
      }
      return;
    }
    const vsf = g("data-view-student-full"), one = g("data-send-one");
    if (vsf) {
      state.classId = STUDENT_BY_ID[vsf].classId;
      state.studentId = vsf;
      syncControls();
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (one) {
      openSend({ ids: [one], label: STUDENT_BY_ID[one].name });
      return;
    }
  });

  /* ---------- khởi tạo (có thể được mở sẵn từ trang Học sinh) ---------- */
  let preset = null;
  try {
    preset = JSON.parse(sessionStorage.getItem("learnova.an.preset") || "null");
    sessionStorage.removeItem("learnova.an.preset");
  } catch {}
  if (preset) {
    state.classId = preset.classId || "";
    state.studentId = preset.studentId || "";
  }
  $("#an-watch-card .card-sub").textContent = `${attentionLabel()} hoặc giảm ít nhất 1 điểm so với kỳ trước.`;
  syncControls();
  render();
  if (preset?.focus === "watch") {
    const card = $("#an-watch-card");
    card.scrollIntoView({ behavior: "smooth", block: "start" });
    card.focus({ preventScroll: true });
  }
  if (preset?.open && state.studentId)
    openSend({
      ids: [state.studentId],
      label: STUDENT_BY_ID[state.studentId].name,
    });
  return () => {
    if (dlg.open) dlg.close();
    document.querySelector("#an-export-dialog")?.remove();
  };
}
