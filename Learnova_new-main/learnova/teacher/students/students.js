import { initInvitations } from "./student-invitations.js";
import { sendInvitations } from "../../assets/js/enrollment.js";
import {
  approvedComment,
  approveComment,
} from "../../assets/js/learning.js";
import {
  STUDENTS,
  CLASSES,
  CLASS_BY_ID,
  SUBJECTS,
  LINK_LABEL,
  RELATIONS,
  ACCOUNT,
  parentLinkStats,
  studentsOf,
  studentSummary,
  periodFrom,
  fmtDate,
  fmtScore,
  pct,
  saveParent,
  STUDENT_BY_ID,
  createStudent,
  createStudents,
  deleteStudents,
  moveStudent,
  updateStudent,
  copyStudentFields,
  nextStudentCode,
  toISO,
  DEMO_NOW,
} from "../../assets/js/data.js";
import { studentReportHistory } from "../../assets/js/reports.js";
import { recordStudentReports, reportTargets } from "./student-reports.js";
import { enhanceFilter } from "../../assets/js/list-filter.js";
import { getDefaultFilters } from "../../assets/js/prefs.js";
import { wirePopover } from "../../assets/js/list-popover.js";
const PER_PAGE = 8;
const LINK_CLASS = {
  linked: "",
  pending: "badge-warning",
  none: "badge-neutral",
};
const esc = (t) =>
  String(t).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );

export function init(root) {
  let page = 1,
    current = null;
  const $ = (s) => root.querySelector(s);
  const invitations = initInvitations(root);
  const dlg = $("#st-dialog");
  const addDlg = $("#st-add-dialog"),
    addForm = $("#st-add-form");
  const deleteDlg = $("#st-delete-dialog");
  let editingId = null,
    copying = false,
    deletingId = null;
  const syncLink = enhanceFilter($("#st-link"));
  const syncClass = enhanceFilter($("#st-class"));
  const syncSort = enhanceFilter($("#st-sort"));
  let bulkMode = null, movingId = null, importing = [], importVersion = 0, pendingDelete = [];
  const selected = new Set();
  const importDlg = $("#st-import-dialog"), moveDlg = $("#st-move-dialog"), historyDlg = $("#st-history-dialog"), reportDlg = $("#st-report-dialog");
  const eligible = (s) => bulkMode !== "report" || (s.link === "linked" && s.parent);
  wirePopover($("#st-actions-trigger"), $("#st-actions-menu"));

  function updateSelection() {
    $("#st-selected-count").textContent = `Đã chọn ${selected.size} học sinh`;
    $("#st-bulk-confirm").disabled = !selected.size;
    const checks = [...root.querySelectorAll("[data-select-student]:not(:disabled)")];
    $("#st-select-page").checked = checks.length > 0 && checks.every((c) => selected.has(c.dataset.selectStudent));
    $("#st-select-page").indeterminate = checks.some((c) => selected.has(c.dataset.selectStudent)) && !$("#st-select-page").checked;
    $("#st-select-page").disabled = !checks.length;
  }
  function setBulk(mode) {
    bulkMode = mode; selected.clear();
    $("#st-bulk-controls").hidden = !mode;
    $("#st-bulk-confirm").textContent = mode === "delete" ? "Xác nhận xóa" : "Xác nhận gửi báo cáo";
    root.querySelectorAll(".st-selection").forEach((cell) => { cell.hidden = !mode; });
    render();
  }
  $("#st-actions-menu").addEventListener("click", (e) => {
    const action = e.target.closest("[data-bulk]");
    if (action) { $("#st-actions-menu").hidePopover(); setBulk(action.dataset.bulk); }
  });
  $("#st-bulk-cancel").addEventListener("click", () => setBulk(null));
  $("#st-select-page").addEventListener("change", (e) => {
    sorted(filtered()).slice((page - 1) * PER_PAGE, page * PER_PAGE).filter(eligible).forEach((s) => e.target.checked ? selected.add(s.id) : selected.delete(s.id));
    render();
  });
  $("#st-body").addEventListener("change", (e) => {
    const check = e.target.closest("[data-select-student]");
    if (check) { check.checked ? selected.add(check.dataset.selectStudent) : selected.delete(check.dataset.selectStudent); updateSelection(); }
  });
  $("#st-bulk-confirm").addEventListener("click", () => {
    if (!selected.size) return;
    if (bulkMode === "delete") {
      pendingDelete = [...selected]; deletingId = null;
      $("#st-delete-note").textContent = `Xóa ${pendingDelete.length} học sinh đã chọn, cùng liên kết phụ huynh và kết quả học tập? Thao tác này không thể hoàn tác.`;
      $("#st-delete-error").hidden = true; deleteDlg.showModal();
    } else {
      const targets = reportTargets([...selected]);
      $("#st-report-recipients").innerHTML = targets.map((s) => `<li>${esc(s.name)} (${esc(s.id)}) — ${esc(s.parent.name)}</li>`).join("");
      $("#st-report-error").hidden = true; reportDlg.showModal();
    }
  });
  $("#st-report-confirm").addEventListener("click", () => {
    try {
      const report = recordStudentReports([...selected]);
      reportDlg.close(); setBulk(null);
      window.Learnova.toast(`Đã ghi nhận ${report.count} báo cáo minh họa vào lịch sử.`);
    } catch (err) { $("#st-report-error").textContent = err.message; $("#st-report-error").hidden = false; }
  });

  /* chọn lớp: ưu tiên lớp được chọn từ trang Danh sách lớp */
  let preset = "";
  try {
    preset = sessionStorage.getItem("learnova.st.class") || "";
    sessionStorage.removeItem("learnova.st.class");
  } catch {}
  function fillClasses(id) {
    const selectedId = CLASSES.some((c) => c.id === id) ? id : CLASSES[0]?.id;
    $("#st-class").innerHTML =
      CLASSES.map(
        (c) =>
          `<option value="${esc(c.id)}" ${c.id === selectedId ? "selected" : ""}>${esc(c.name)} - ${studentsOf(c.id).length} học sinh</option>`,
      ).join("") || '<option value="">Chưa có lớp học</option>';
    $("#st-class").disabled = !CLASSES.length;
    syncClass();
    $("#st-add").disabled = !CLASSES.some((c) => c.status === "Đang hoạt động");
    $("#st-add").title = $("#st-add").disabled
      ? "Cần có lớp đang hoạt động để thêm học sinh"
      : "";
  }
  fillClasses(preset);

  const inClass = () => studentsOf($("#st-class").value);
  $("#st-sort").value = getDefaultFilters().sort;
  function sorted(list) {
    const mode = $("#st-sort").value;
    const given = (name) => name.trim().split(/\s+/).reverse().join(" ");
    const byName = (a, b) => given(a.name).localeCompare(given(b.name), "vi");
    if (mode === "name") return [...list].sort(byName);
    const sums = new Map(list.map((s) => [s.id, studentSummary(s.id)]));
    return [...list].sort(
      (a, b) =>
        (mode === "avg-asc"
          ? (sums.get(a.id).avg ?? 11) - (sums.get(b.id).avg ?? 11)
          : sums.get(b.id).missing - sums.get(a.id).missing) || byName(a, b),
    );
  }
  function filtered() {
    const q = $("#st-search").value.trim().toLowerCase(),
      l = $("#st-link").value;
    return inClass().filter(
      (s) =>
        (!l || s.link === l) &&
        `${s.name} ${s.id} ${s.email ?? ""} ${s.parent?.name ?? ""} ${s.parent?.phone ?? ""}`
          .toLowerCase()
          .includes(q),
    );
  }
  function renderStats(list) {
    const links = parentLinkStats(list),
      f = list.filter((s) => s.gender === "Nữ").length;
    $("#st-stats").innerHTML = [
      ["Tổng học sinh", list.length, `${f} nữ · ${list.filter(s => s.gender === "Nam").length} nam${list.some(s => !s.gender) ? ` · ${list.filter(s => !s.gender).length} chưa cập nhật` : ""}`],
      [
        "Đang hoạt động",
        list.filter((s) => s.status === "Hoạt động").length,
        `${list.filter((s) => s.status !== "Hoạt động").length} tài khoản tạm khóa`,
      ],
      [
        "Phụ huynh đã liên kết",
        `${links.total ? Math.round((links.linked / links.total) * 100) : 0}%`,
        `${links.linked}/${links.total} học sinh`,
      ],
      [
        "Cần mời phụ huynh",
        links.pending + links.none,
        `${links.pending} chờ xác nhận · ${links.none} chưa có thông tin`,
      ],
    ]
      .map(
        ([l, v, n]) =>
          `<div class="card stat-card"><div class="stat-label">${l}</div><div class="stat-value">${v}</div><div class="stat-note">${n}</div></div>`,
      )
      .join("");
  }
  function render() {
    syncLink();
    syncClass();
    syncSort();
    const list = sorted(filtered()),
      pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
    renderStats(list);
    page = Math.min(page, pages);
    const start = (page - 1) * PER_PAGE,
      slice = list.slice(start, start + PER_PAGE);
    $("#st-body").innerHTML =
      slice
        .map(
          (s) => `<tr>
      ${bulkMode ? `<td><input type="checkbox" data-select-student="${esc(s.id)}" aria-label="Chọn ${esc(s.name)}" ${selected.has(s.id) ? "checked" : ""} ${eligible(s) ? "" : 'disabled title="Học sinh chưa liên kết phụ huynh"'} /></td>` : ""}
      <td class="st-student-name">${esc(s.name)}<small>${esc(s.gender || s.email || "Chưa cập nhật")}</small></td><td class="muted-cell st-code">${esc(s.id)}</td><td class="muted-cell st-dob">${s.dob ? fmtDate(s.dob) : "—"}</td>
      <td>${s.parent ? `${esc(s.parent.name)}<small>${esc(s.parent.phone)}</small>` : '<span class="muted-cell">Chưa có thông tin phụ huynh</span>'}</td>
      <td><span class="badge ${LINK_CLASS[s.link]}">${LINK_LABEL[s.link]}</span></td>
      <td><div class="st-actions"><button class="btn btn-sm" data-detail="${esc(s.id)}">Chi tiết</button><button type="button" class="btn btn-sm st-more" data-menu="${esc(s.id)}" aria-haspopup="menu" aria-expanded="false" aria-controls="st-menu-${esc(s.id)}" aria-label="Thao tác cho ${esc(s.name)}">⋯</button>
        <div class="st-menu" id="st-menu-${esc(s.id)}" popover="auto" role="menu" aria-label="Thao tác cho ${esc(s.name)}"><button type="button" role="menuitem" data-edit="${esc(s.id)}">Sửa học sinh</button><button type="button" role="menuitem" data-copy="${esc(s.id)}">Mời học sinh khác</button><button type="button" role="menuitem" data-move="${esc(s.id)}">Di chuyển học sinh</button><button type="button" role="menuitem" data-history="${esc(s.id)}">Lịch sử gửi báo cáo cho phụ huynh</button><button type="button" role="menuitem" class="st-danger" data-delete="${esc(s.id)}">Xóa học sinh</button></div></div></td></tr>`,
        )
        .join("") ||
      `<tr><td colspan="${bulkMode ? 7 : 6}" class="muted" style="text-align:center;padding:32px">Không tìm thấy học sinh.</td></tr>`;
    root
      .querySelectorAll("[data-menu]")
      .forEach((trigger) =>
        wirePopover(
          trigger,
          document.getElementById(trigger.getAttribute("aria-controls")),
        ),
      );
    $("#st-range").textContent = list.length
      ? `Hiển thị ${start + 1} - ${start + slice.length} trên ${list.length} học sinh`
      : "Không có học sinh phù hợp với bộ lọc.";
    $("#st-pages").innerHTML = Array.from(
      { length: pages },
      (_, i) =>
        `<button data-p="${i + 1}" class="${i + 1 === page ? "is-active" : ""}">${i + 1}</button>`,
    ).join("");
    updateSelection();
  }

  /* ---- hộp thoại chi tiết học sinh + phụ huynh ---- */
  function openDetail(id, editing = false) {
    current = STUDENT_BY_ID[id];
    const s = current,
      sum = studentSummary(id, { from: periodFrom("30") });
    $("#st-d-title").textContent = s.name;
    $("#st-d-sub").textContent =
      `${s.id} · ${CLASS_BY_ID[s.classId]?.name ?? s.classId}`;
    const p = s.parent;
    const parentView = p
      ? `<dl class="st-info"><div><dt>Họ và tên</dt><dd>${esc(p.name)}</dd></div><div><dt>Quan hệ</dt><dd>${esc(p.relation)}</dd></div>
        <div><dt>Số điện thoại</dt><dd>${esc(p.phone)}</dd></div><div><dt>Email</dt><dd>${esc(p.email)}</dd></div></dl>`
      : `<p class="muted">Chưa có thông tin phụ huynh. Thêm thông tin để gửi lời mời liên kết.</p>`;
    const parentForm = `<form class="st-form" id="st-pform">
        <div class="field"><label for="pf-n">Họ và tên phụ huynh *</label><input class="input" id="pf-n" required value="${esc(p?.name ?? "")}"></div>
        <div class="field"><label for="pf-r">Quan hệ</label><select class="select" id="pf-r">${RELATIONS.map((r) => `<option ${r === (p?.relation ?? "Mẹ") ? "selected" : ""}>${r}</option>`).join("")}</select></div>
        <div class="field"><label for="pf-p">Số điện thoại *</label><input class="input" id="pf-p" required value="${esc(p?.phone ?? "")}" placeholder="09xx xxx xxx"></div>
        <div class="field"><label for="pf-e">Email</label><input class="input" id="pf-e" type="email" value="${esc(p?.email ?? "")}" placeholder="email@vidu.com"></div></form>`;
    $("#st-d-body").innerHTML = `
      <dl class="st-info"><div><dt>Ngày sinh</dt><dd>${fmtDate(s.dob)}</dd></div><div><dt>Giới tính</dt><dd>${s.gender}</dd></div>
        <div><dt>Trạng thái</dt><dd>${s.status}</dd></div><div><dt>Ngày tham gia</dt><dd>${fmtDate(s.joined)}</dd></div></dl>
      <div class="st-box"><div class="st-box-head"><h3>Phụ huynh liên kết</h3><span class="badge ${LINK_CLASS[s.link]}">${LINK_LABEL[s.link]}</span></div>
        ${editing ? parentForm : parentView}</div>
      <div class="st-box"><div class="st-box-head"><h3>Kết quả 30 ngày gần nhất</h3><span class="muted">${sum.level?.label ?? "Chưa có điểm"}</span></div>
        <div class="st-subjects">${SUBJECTS.map((x) => `<div><small>${x.name}</small><strong>${fmtScore(sum.bySubject[x.id].avg)}</strong></div>`).join("")}</div>
        <p class="muted">Nộp bài đã hết hạn: ${pct(sum.rate)} (${sum.dueSubmitted}/${sum.dueTotal}) · Chưa nộp quá hạn: ${sum.missing}</p></div>
      <div class="st-box"><label for="st-comment">Nhận xét của giáo viên</label><textarea class="input" id="st-comment" rows="3" maxlength="2000">${esc(approvedComment(id)?.text ?? "")}</textarea><button class="btn btn-sm" data-act="comment">Duyệt và lưu nhận xét</button></div>`;
    const foot = $("#st-d-foot");
    foot.innerHTML = editing
      ? `<button class="btn" data-act="cancel">Hủy</button><button class="btn btn-primary" data-act="save">Lưu thông tin</button>`
      : `<button class="btn" data-act="edit">${p ? "Chỉnh sửa phụ huynh" : "Thêm phụ huynh"}</button>` +
        (s.link === "pending"
          ? `<button class="btn" data-act="resend">Gửi lại lời mời</button>`
          : "") +
        (s.link === "linked"
          ? `<button class="btn btn-primary" data-act="report">Gửi kết quả cho phụ huynh</button>`
          : "");
    if (!dlg.open) dlg.showModal();
  }

  dlg.addEventListener("click", (e) => {
    if (e.target === dlg || e.target.closest("[data-close]"))
      return dlg.close();
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (!act) return;
    if (act === "comment") {
      const text = $("#st-comment").value.trim();
      if (!text) return window.Learnova.toast("Vui lòng nhập nhận xét.");
      if (approveComment(current.id, text))
        window.Learnova.toast("Đã lưu nhận xét của giáo viên.");
      return;
    }
    if (act === "edit") openDetail(current.id, true);
    if (act === "cancel") openDetail(current.id, false);
    if (act === "resend") {
      window.Learnova.toast(`Đã gửi lại lời mời tới ${current.parent.name}`);
      dlg.close();
    }
    if (act === "report") {
      if (ACCOUNT.plan !== "pro") {
        window.Learnova.toast("Tính năng gửi phụ huynh thuộc gói Pro");
        return;
      }
      try {
        sessionStorage.setItem(
          "learnova.an.preset",
          JSON.stringify({
            classId: current.classId,
            studentId: current.id,
            open: true,
          }),
        );
      } catch {}
      dlg.close();
      location.hash = "#/analytics";
    }
    if (act === "save") {
      const f = $("#st-pform");
      if (!f.reportValidity()) return;
      const parent = {
        name: $("#pf-n").value.trim(),
        relation: $("#pf-r").value,
        phone: $("#pf-p").value.trim(),
        email: $("#pf-e").value.trim(),
      };
      const hadLink = current.link === "linked";
      try {
        saveParent(current.id, parent, hadLink ? "linked" : "pending");
      } catch (err) {
        window.Learnova.toast(err.message);
        return;
      }
      window.Learnova.toast(
        hadLink
          ? "Đã cập nhật thông tin phụ huynh"
          : `Đã gửi lời mời liên kết tới ${parent.name}`,
      );
      render();
      openDetail(current.id, false);
    }
  });

  $("#st-body").addEventListener("click", (e) => {
    const menu = e.target.closest(".st-menu");
    if (menu && e.target.closest('[role="menuitem"]')) menu.hidePopover();
    const move = e.target.closest("[data-move]");
    if (move) {
      movingId = move.dataset.move;
      const s = STUDENT_BY_ID[movingId], destinations = CLASSES.filter((c) => c.status === "Đang hoạt động" && c.id !== s.classId);
      $("#st-move-note").textContent = `${s.name} (${s.id}) đang ở ${CLASS_BY_ID[s.classId]?.name}. Kết quả học tập và liên kết phụ huynh được giữ nguyên.`;
      $("#st-move-class").innerHTML = destinations.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("") || '<option value="">Không có lớp phù hợp</option>';
      $("#st-move-confirm").disabled = !destinations.length;
      $("#st-move-error").hidden = true; moveDlg.showModal(); return;
    }
    const history = e.target.closest("[data-history]");
    if (history) {
      const s = STUDENT_BY_ID[history.dataset.history], log = studentReportHistory(s.id);
      $("#st-history-body").innerHTML = `<p><strong>${esc(s.name)} (${esc(s.id)})</strong></p>` + (log.length ? `<ul class="st-history-list">${log.map((entry) => `<li><strong>${esc(new Date(entry.at).toLocaleString("vi-VN"))}</strong><p>${esc(entry.content?.join(", ") ?? "Báo cáo học tập")}</p><small>${esc(entry.channels?.join(", ") ?? "")} · ${esc(entry.status ?? "Dữ liệu mẫu")}</small></li>`).join("")}</ul>` : '<p class="muted">Chưa có lịch sử gửi báo cáo cho học sinh này.</p>');
      historyDlg.showModal(); return;
    }
    const edit = e.target.closest("[data-edit]");
    if (edit) {
      openStudentForm(edit.dataset.edit);
      return;
    }
    const copy = e.target.closest("[data-copy]");
    if (copy) {
      invitations.open();
      return;
    }
    const del = e.target.closest("[data-delete]");
    if (del) {
      deletingId = del.dataset.delete;
      pendingDelete = [deletingId];
      const s = STUDENT_BY_ID[deletingId];
      $("#st-delete-note").textContent =
        `Bạn có chắc muốn xóa ${s.name} (${s.id})? Thông tin học sinh, liên kết phụ huynh và kết quả học tập của học sinh này sẽ bị xóa. Thao tác này không thể hoàn tác.`;
      $("#st-delete-error").hidden = true;
      deleteDlg.showModal();
      return;
    }
    const b = e.target.closest("[data-detail]");
    if (b) {
      const student = STUDENT_BY_ID[b.dataset.detail];
      if (!student) return;
      try {
        sessionStorage.setItem("learnova.an.preset", JSON.stringify({
          classId: student.classId,
          studentId: student.id,
        }));
      } catch {
        window.Learnova.toast("Không thể mở bộ lọc học sinh. Vui lòng cho phép lưu trữ trong trình duyệt và thử lại.");
        return;
      }
      location.hash = "#/analytics";
    }
  });
  $("#st-search").addEventListener("input", () => {
    selected.clear();
    page = 1;
    render();
  });
  $("#st-link").addEventListener("change", () => {
    selected.clear();
    page = 1;
    render();
  });
  $("#st-class").addEventListener("change", () => {
    selected.clear();
    page = 1;
    render();
  });
  $("#st-sort").addEventListener("change", () => {
    page = 1;
    render();
  });
  $("#st-pages").addEventListener("click", (e) => {
    const b = e.target.closest("[data-p]");
    if (b) {
      page = +b.dataset.p;
      render();
    }
  });
  function openStudentForm(id = null, duplicate = false) {
    editingId = duplicate ? null : id;
    copying = duplicate;
    $("#sa-import-entry").hidden = !!id;
    const s = duplicate ? copyStudentFields(id) : STUDENT_BY_ID[id];
    addForm.reset();
    $("#st-add-title").textContent = duplicate
      ? "Nhân bản học sinh"
      : id
        ? "Sửa học sinh"
        : "Thêm học sinh";
    $("#sa-intro").textContent = duplicate
      ? "Kiểm tra thông tin bản sao trước khi lưu. Bản sao có mã mới và chưa có kết quả học tập."
      : "Các trường có dấu * là bắt buộc.";
    $("#sa-submit").textContent = duplicate
      ? "Tạo bản sao"
      : id
        ? "Lưu thay đổi"
        : "Thêm học sinh";
    $("#sa-id").value = editingId || nextStudentCode();
    $("#sa-id-note").textContent = editingId
      ? "Mã học sinh được giữ nguyên khi sửa."
      : "Mã do hệ thống tự tạo.";
    $("#sa-name").value = s?.name ?? "";
    $("#sa-dob").value = s?.dob ?? "";
    $("#sa-gender").value = s?.gender ?? "";
    $("#sa-dob").max = toISO(DEMO_NOW);
    const active = CLASSES.filter(
      (c) => c.status === "Đang hoạt động" || (editingId && c.id === s.classId),
    );
    $("#sa-class").innerHTML = active
      .map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`)
      .join("");
    const classId = s?.classId ?? $("#st-class").value;
    if (active.some((c) => c.id === classId)) $("#sa-class").value = classId;
    $("#sa-has-parent").checked = !!s?.parent;
    $("#sa-parent-fields").hidden = !s?.parent;
    $("#sa-parent-fields").disabled = !s?.parent;
    $("#sa-parent-name").value = s?.parent?.name ?? "";
    $("#sa-relation").value = s?.parent?.relation ?? "Mẹ";
    $("#sa-phone").value = s?.parent?.phone ?? "";
    $("#sa-email").value = s?.parent?.email ?? "";
    $("#sa-parent-note").textContent = editingId
      ? "Liên kết đã xác nhận được giữ khi thông tin liên hệ không đổi."
      : "Phụ huynh mới sẽ có trạng thái Chờ xác nhận.";
    $("#sa-error").hidden = true;
    addDlg.showModal();
  }
  $("#st-add").addEventListener("click", () => invitations.open());
  $("#sa-has-parent").addEventListener("change", (e) => {
    $("#sa-parent-fields").hidden = !e.target.checked;
    $("#sa-parent-fields").disabled = !e.target.checked;
  });
  addDlg.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) addDlg.close();
  });
  addForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const error = $("#sa-error");
    error.hidden = true;
    if (!addForm.checkValidity()) {
      const invalid = addForm.querySelector(":invalid");
      error.textContent = `Vui lòng kiểm tra trường ${invalid.labels?.[0]?.textContent.replace(" *", "") || "bắt buộc"}.`;
      error.hidden = false;
      invalid.focus();
      return;
    }
    try {
      const data = new FormData(addForm);
      const input = {
        name: data.get("name"),
        classId: data.get("classId"),
        dob: data.get("dob"),
        gender: data.get("gender"),
        parent: $("#sa-has-parent").checked
          ? {
              name: data.get("parentName"),
              relation: data.get("relation"),
              phone: data.get("phone"),
              email: data.get("email"),
            }
          : null,
      };
      const s = editingId
        ? updateStudent(editingId, input)
        : createStudent(input);
      fillClasses(s.classId);
      $("#st-search").value = "";
      $("#st-link").value = "";
      page =
        Math.floor(
          sorted(inClass()).findIndex((item) => item.id === s.id) / PER_PAGE,
        ) + 1;
      render();
      addDlg.close();
      window.Learnova.toast(
        editingId
          ? `Đã cập nhật học sinh ${s.name}.`
          : copying
            ? `Đã tạo bản sao học sinh ${s.name}.`
            : `Đã thêm học sinh ${s.name}.`,
      );
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
    }
  });
  deleteDlg.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) deleteDlg.close();
  });
  $("#st-delete-confirm").addEventListener("click", () => {
    try {
      const count = deleteStudents(pendingDelete);
      if (pendingDelete.includes(current?.id)) current = null;
      fillClasses($("#st-class").value);
      setBulk(null);
      deleteDlg.close();
      window.Learnova.toast(`Đã xóa ${count} học sinh.`);
    } catch (err) {
      $("#st-delete-error").textContent = err.message;
      $("#st-delete-error").hidden = false;
    }
  });
  $("#st-move-form").addEventListener("submit", (e) => {
    e.preventDefault();
    try {
      const student = moveStudent(movingId, $("#st-move-class").value);
      selected.clear(); fillClasses($("#st-class").value); render(); moveDlg.close();
      window.Learnova.toast(`Đã chuyển ${student.name} sang ${CLASS_BY_ID[student.classId].name}.`);
    } catch (err) { $("#st-move-error").textContent = err.message; $("#st-move-error").hidden = false; }
  });

  $("#st-import-open").addEventListener("click", () => {
    addDlg.close(); importVersion++; importing = [];
    $("#st-import-file").value = ""; $("#st-import-status").textContent = "Chưa chọn file.";
    $("#st-import-errors").hidden = true; $("#st-import-preview").hidden = true; $("#st-import-confirm").disabled = true;
    importDlg.showModal();
  });
  $("#st-template").addEventListener("click", async () => {
    try { (await import("./invitation-import.js")).downloadStudentTemplate(); }
    catch { window.Learnova.toast("Không tạo được mẫu Excel. Vui lòng thử lại."); }
  });
  $("#st-import-file").addEventListener("change", async (e) => {
    const version = ++importVersion, file = e.target.files[0]; importing = [];
    $("#st-import-confirm").disabled = true; $("#st-import-errors").hidden = true; $("#st-import-preview").hidden = true;
    $("#st-import-status").textContent = file ? "Đang kiểm tra file..." : "Chưa chọn file.";
    if (!file) return;
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error("File không được lớn hơn 5 MB.");
      const { readStudentWorkbook } = await import("./invitation-import.js");
      const result = readStudentWorkbook(await file.arrayBuffer(), file.name);
      if (version !== importVersion || !importDlg.open) return;
      if (result.errors.length) {
        $("#st-import-errors").innerHTML = result.errors.map((message) => `<li>${esc(message)}</li>`).join("");
        $("#st-import-errors").hidden = false;
        $("#st-import-status").textContent = `Có ${result.errors.length} lỗi. Chưa thêm học sinh nào; sửa file rồi chọn lại.`; return;
      }
      importing = result.students;
      $("#st-import-status").textContent = `${importing.length} lời mời hợp lệ. Kiểm tra rồi xác nhận gửi.`;
      $("#st-import-preview").innerHTML = `<table class="table"><thead><tr><th>Học sinh</th><th>Email</th><th>Lớp</th></tr></thead><tbody>${importing.slice(0,20).map(s=>`<tr><td>${esc(s.name)}</td><td>${esc(s.email)}</td><td>${esc(CLASS_BY_ID[s.classId].name)}</td></tr>`).join("")}</tbody></table>`;
      $("#st-import-preview").hidden = false; $("#st-import-confirm").disabled = false;
    } catch (err) {
      if (version !== importVersion || !importDlg.open) return;
      $("#st-import-status").textContent = "Chưa thêm học sinh nào.";
      $("#st-import-errors").textContent = err.message; $("#st-import-errors").hidden = false;
    }
  });
  $("#st-import-confirm").addEventListener("click", () => {
    $("#st-import-confirm").disabled = true;
    try {
      const added = sendInvitations(importing); importing = []; importVersion++;
      selected.clear(); fillClasses(added[0].classId); $("#st-search").value = ""; $("#st-link").value = ""; page = 1; render(); importDlg.close();
      window.Learnova.toast(`Đã gửi ${added.length} lời mời. Chờ học sinh chấp nhận.`);
    } catch (err) { $("#st-import-errors").textContent = err.message; $("#st-import-errors").hidden = false; }
  });
  for (const modal of [importDlg, moveDlg, historyDlg, reportDlg]) modal.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) modal.close(); });
  importDlg.addEventListener("close", () => { importVersion++; importing = []; });
  render();
  const onEnrollmentData = () => { fillClasses($("#st-class").value); render(); };
  document.addEventListener("learnova:data", onEnrollmentData);
  return () => {
    document.removeEventListener("learnova:data", onEnrollmentData);
    invitations.destroy();
    if (dlg.open) dlg.close();
    if (addDlg.open) addDlg.close();
    if (deleteDlg.open) deleteDlg.close();
    for (const modal of [importDlg, moveDlg, historyDlg, reportDlg]) if (modal.open) modal.close();
    importVersion++;
  };
}
