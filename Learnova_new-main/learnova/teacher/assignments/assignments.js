import { ASSIGNMENTS, CLASSES, SUBJECTS, subjectName, classLabel, phaseOf, assignmentStats, fmtDate, fmtScore } from "../../assets/js/data.js";
import { mountAssignmentFlows } from './flows.js';
import { classTabs, esc } from '../../assets/js/learning.js';
const PHASES = ["Đang giao", "Sắp giao", "Đã kết thúc", "Bản nháp"];
const PHASE_CLASS = { "Đang giao": "", "Sắp giao": "badge-warning", "Đã kết thúc": "badge-neutral", "Bản nháp": "badge-neutral" };

export function init(root) {
  let tab = "all";
  const $ = (s) => root.querySelector(s);
  let preset = null;
  try { preset = JSON.parse(sessionStorage.getItem('learnova.asg.preset') || 'null'); sessionStorage.removeItem('learnova.asg.preset'); } catch {}
  $("#asg-class").insertAdjacentHTML("beforeend", CLASSES.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join(""));
  $("#asg-subject").insertAdjacentHTML("beforeend", SUBJECTS.map((s) => `<option value="${s.id}">${s.name}</option>`).join(""));
  let withPhase = ASSIGNMENTS.map((a) => ({ a, phase: phaseOf(a), st: assignmentStats(a) }));
  $("#asg-tabs").innerHTML = `<button class="is-active" data-tab="all">Tất cả <span>${withPhase.length}</span></button>`
    + PHASES.map((p) => `<button data-tab="${p}">${p} <span>${withPhase.filter((x) => x.phase === p).length}</span></button>`).join("");

  function render() {
    withPhase = ASSIGNMENTS.map(a => ({a, phase:phaseOf(a), st:assignmentStats(a)}));
    $('#asg-tabs').innerHTML = `<button class="${tab === 'all' ? 'is-active' : ''}" data-tab="all">Tất cả <span>${withPhase.length}</span></button>` + PHASES.map(p => `<button class="${tab === p ? 'is-active' : ''}" data-tab="${p}">${p} <span>${withPhase.filter(x => x.phase === p).length}</span></button>`).join('');
    const q = $("#asg-search").value.trim().toLowerCase(), c = $("#asg-class").value, sub = $("#asg-subject").value, k = $("#asg-kind").value;
    let rows = withPhase.filter(({ a, phase }) => (tab === "all" || phase === tab) && a.title.toLowerCase().includes(q)
      && (!c || a.classIds.includes(c)) && (!sub || a.subject === sub) && (!k || a.kind === k)
      && (!preset?.assigned || !['Bản nháp','Sắp giao'].includes(phase)));
    rows = [...rows].sort((x, y) => $("#asg-sort").value === "due" ? x.a.due.localeCompare(y.a.due) : y.a.created.localeCompare(x.a.created));
    $("#asg-body").innerHTML = rows.map(({ a, phase, st }) => {
      const p = Math.round(st.rate * 100), started = phase !== "Bản nháp" && phase !== "Sắp giao";
      return `<tr>
        <td><button class="asg-title" data-detail="${esc(a.id)}">${esc(a.title)}</button><small>Tạo ${fmtDate(a.created)}${a.grading === "manual" ? " · Giáo viên chấm" : ""}</small></td>
        <td>${subjectName(a.subject)}</td><td>${classLabel(a)}</td>
        <td><span class="badge ${a.kind === "Bài tập" ? "badge-neutral" : ""}">${a.kind}</span></td><td>${fmtDate(a.due)}</td>
        <td><div class="asg-progress">${started ? `${st.submitted}/${st.expected} học sinh · ${p}%` : `0/${st.expected} học sinh`}<i><b style="width:${started ? p : 0}%"></b></i></div></td>
        <td>${fmtScore(st.avg)}</td>
        <td><span class="badge ${PHASE_CLASS[phase]}">${phase}</span></td><td><button class="btn btn-sm" data-detail="${esc(a.id)}">Chi tiết</button>${st.pending ? ` <button class="btn btn-sm" data-grade="${esc(a.id)}">Chấm (${st.pending})</button>` : ''}</td></tr>`;
    }).join("") || `<tr><td colspan="9" class="muted" style="text-align:center;padding:32px">Chưa có bài nào ở mục này.</td></tr>`;
  }
  $("#asg-tabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]"); if (!b) return;
    tab = b.dataset.tab;
    root.querySelectorAll("#asg-tabs button").forEach((x) => x.classList.toggle("is-active", x === b));
    render();
  });
  ["#asg-search", "#asg-class", "#asg-subject", "#asg-kind", "#asg-sort"].forEach((s) => $(s).addEventListener("input", render));
  if (preset?.classId && CLASSES.some(c => c.id === preset.classId)) $('#asg-class').value = preset.classId;
  classTabs(root, 'assignments', () => $('#asg-class').value);
  const cleanup = mountAssignmentFlows(root, render, preset);
  render();
  return cleanup;
}
