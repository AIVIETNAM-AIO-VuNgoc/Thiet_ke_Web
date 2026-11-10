import { escapeHTML, ASSIGNMENTS, CLASSES, SUBJECTS, subjectName, classLabel, phaseOf, assignmentStats, fmtDate, fmtScore } from "../../assets/js/data.js";
const PHASES = ["Đang giao", "Sắp giao", "Đã kết thúc", "Bản nháp"];
const PHASE_CLASS = { "Đang giao": "", "Sắp giao": "badge-warning", "Đã kết thúc": "badge-neutral", "Bản nháp": "badge-neutral" };

export function init(root) {
  let tab = "all";
  const $ = (s) => root.querySelector(s);
  $("#asg-class").insertAdjacentHTML("beforeend", CLASSES.map((c) => `<option value="${escapeHTML(c.id)}">${escapeHTML(c.name)}</option>`).join(""));
  $("#asg-subject").insertAdjacentHTML("beforeend", SUBJECTS.map((s) => `<option value="${s.id}">${s.name}</option>`).join(""));
  const withPhase = ASSIGNMENTS.map((a) => ({ a, phase: phaseOf(a), st: assignmentStats(a) }));
  $("#asg-tabs").innerHTML = `<button class="is-active" data-tab="all">Tất cả <span>${withPhase.length}</span></button>`
    + PHASES.map((p) => `<button data-tab="${p}">${p} <span>${withPhase.filter((x) => x.phase === p).length}</span></button>`).join("");

  function render() {
    const q = $("#asg-search").value.trim().toLowerCase(), c = $("#asg-class").value, sub = $("#asg-subject").value, k = $("#asg-kind").value;
    let rows = withPhase.filter(({ a, phase }) => (tab === "all" || phase === tab) && a.title.toLowerCase().includes(q)
      && (!c || a.classIds.includes(c)) && (!sub || a.subject === sub) && (!k || a.kind === k));
    rows = [...rows].sort((x, y) => $("#asg-sort").value === "due" ? x.a.due.localeCompare(y.a.due) : y.a.created.localeCompare(x.a.created));
    $("#asg-body").innerHTML = rows.map(({ a, phase, st }) => {
      const p = Math.round(st.rate * 100), started = phase !== "Bản nháp" && phase !== "Sắp giao";
      return `<tr>
        <td>${a.title}<small>Tạo ${fmtDate(a.created)}${a.grading === "manual" ? " · Giáo viên chấm" : ""}</small></td>
        <td>${subjectName(a.subject)}</td><td>${classLabel(a)}</td>
        <td><span class="badge ${a.kind === "Bài tập" ? "badge-neutral" : ""}">${a.kind}</span></td><td>${fmtDate(a.due)}</td>
        <td><div class="asg-progress">${started ? `${st.submitted}/${st.expected} học sinh · ${p}%` : `0/${st.expected} học sinh`}<i><b style="width:${started ? p : 0}%"></b></i></div></td>
        <td>${fmtScore(st.avg)}</td>
        <td><span class="badge ${PHASE_CLASS[phase]}">${phase}</span></td></tr>`;
    }).join("") || `<tr><td colspan="8" class="muted" style="text-align:center;padding:32px">Chưa có bài nào ở mục này.</td></tr>`;
  }
  $("#asg-tabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]"); if (!b) return;
    tab = b.dataset.tab;
    root.querySelectorAll("#asg-tabs button").forEach((x) => x.classList.toggle("is-active", x === b));
    render();
  });
  ["#asg-search", "#asg-class", "#asg-subject", "#asg-kind", "#asg-sort"].forEach((s) => $(s).addEventListener("input", render));
  $("#asg-add").addEventListener("click", () => window.Learnova.toast("Mở trình tạo bài mới (minh họa)"));
  render();
}
