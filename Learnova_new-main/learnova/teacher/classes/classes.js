import { CLASSES, ASSIGNMENTS, studentsOf, parentLinkStats, fmtDate, DEMO_NOW, toDate, STUDENTS } from "../../assets/js/data.js";

export function init(root) {
  const $ = (s) => root.querySelector(s);
  const grades = [...new Set(CLASSES.map((c) => c.grade))];
  $("#cl-grade").insertAdjacentHTML("beforeend", grades.map((g) => `<option value="${g}">Khối ${g}</option>`).join(""));

  const links = parentLinkStats();
  $("#cl-stats").innerHTML = [
    ["Tổng số lớp", CLASSES.length, `Khối ${grades[0]} – ${grades.at(-1)}`],
    ["Tổng học sinh", STUDENTS.length, `Trung bình ${Math.round(STUDENTS.length / CLASSES.length)} học sinh/lớp`],
    ["Đang hoạt động", CLASSES.length, "Đang giảng dạy"],
    ["Phụ huynh liên kết", `${Math.round((links.linked / links.total) * 100)}%`, `${links.linked}/${links.total} học sinh`],
  ].map(([l, v, n]) => `<div class="card stat-card"><div class="stat-label">${l}</div><div class="stat-value">${v}</div><div class="stat-note">${n}</div></div>`).join("");

  const latest = (id) => ASSIGNMENTS.filter((a) => a.status === "Đã giao" && a.classIds.includes(id) && toDate(a.created) <= DEMO_NOW)
    .sort((a, b) => b.created.localeCompare(a.created))[0];

  function render() {
    const q = $("#cl-search").value.trim().toLowerCase(), g = $("#cl-grade").value;
    const rows = CLASSES.filter((c) => (`${c.name} ${c.code}`).toLowerCase().includes(q) && (!g || String(c.grade) === g));
    $("#cl-body").innerHTML = rows.map((c) => {
      const st = studentsOf(c.id), l = parentLinkStats(st), a = latest(c.id);
      return `<tr><td>${c.name}</td><td class="code">${c.code}</td><td>${st.length}</td>
        <td>${l.linked}/${l.total} <small>(${Math.round((l.linked / l.total) * 100)}%)</small></td>
        <td><span class="badge">Đang hoạt động</span></td>
        <td>${a ? `Giao bài: ${a.title}<small>${fmtDate(a.created)}</small>` : "—"}</td>
        <td><button class="btn btn-sm" data-detail="${c.id}">Chi tiết</button></td></tr>`;
    }).join("") || `<tr><td colspan="7" class="muted" style="text-align:center;padding:32px">Không có lớp phù hợp.</td></tr>`;
    $("#cl-total").textContent = `Tổng cộng ${rows.length} lớp`;
  }
  $("#cl-search").addEventListener("input", render);
  $("#cl-grade").addEventListener("change", render);
  $("#cl-add").addEventListener("click", () => window.Learnova.toast("Mở form thêm lớp (minh họa)"));
  $("#cl-body").addEventListener("click", (e) => {
    const b = e.target.closest("[data-detail]"); if (!b) return;
    try { sessionStorage.setItem("learnova.st.class", b.dataset.detail); } catch {}
    location.hash = "#/students";
  });
  render();
}
