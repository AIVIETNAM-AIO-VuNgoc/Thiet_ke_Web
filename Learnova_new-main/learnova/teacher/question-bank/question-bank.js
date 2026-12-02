import { QUESTIONS, SUBJECTS, subjectName } from "../../assets/js/data.js";
const PER_PAGE = 8;
const LV = { "Nhận biết": "lv-nhan", "Thông hiểu": "lv-thong", "Vận dụng": "lv-van" };
const FAV_KEY = "learnova.favQuestions";

export function init(root) {
  let page = 1, selected = null, tab = "all";
  const $ = (s) => root.querySelector(s);
  let favs = new Set(); try { favs = new Set(JSON.parse(localStorage.getItem(FAV_KEY) || "[]")); } catch {}
  const saveFavs = () => { try { localStorage.setItem(FAV_KEY, JSON.stringify([...favs])); } catch {} };

  $("#qb-subject").insertAdjacentHTML("beforeend", SUBJECTS.map((s) => `<option value="${s.id}">${s.name}</option>`).join(""));
  $("#qb-grade").insertAdjacentHTML("beforeend", [1, 2, 3, 4, 5].map((g) => `<option value="${g}">Lớp ${g}</option>`).join(""));
  $("#qb-n-all").textContent = QUESTIONS.length; $("#qb-n-mine").textContent = QUESTIONS.length;

  const list = () => {
    const q = $("#qb-search").value.trim().toLowerCase(), sub = $("#qb-subject").value, g = $("#qb-grade").value, l = $("#qb-level").value;
    return QUESTIONS.filter((x) => (tab !== "fav" || favs.has(x.id)) && x.q.toLowerCase().includes(q)
      && (!sub || x.subject === sub) && (!g || String(x.grade) === g) && (!l || x.level === l));
  };
  function render() {
    $("#qb-n-fav").textContent = favs.size;
    const data = list(), pages = Math.max(1, Math.ceil(data.length / PER_PAGE));
    page = Math.min(page, pages);
    const start = (page - 1) * PER_PAGE, slice = data.slice(start, start + PER_PAGE);
    $("#qb-body").innerHTML = slice.map((x) => `
      <tr data-q="${x.id}" class="${selected === x.id ? "is-selected" : ""}">
        <td>${x.q}</td><td>${subjectName(x.subject)}</td><td>Lớp ${x.grade}</td><td>${x.topic}</td>
        <td><span class="badge ${LV[x.level]}">${x.level}</span></td><td><span class="badge badge-neutral">${x.type}</span></td></tr>`).join("")
      || `<tr><td colspan="6" class="muted" style="text-align:center;padding:32px">Chưa có câu hỏi nào ở mục này.</td></tr>`;
    $("#qb-range").textContent = data.length ? `Hiển thị ${start + 1}–${start + slice.length} / ${data.length} câu hỏi` : "";
    $("#qb-pages").innerHTML = Array.from({ length: pages }, (_, i) => `<button data-p="${i + 1}" class="${i + 1 === page ? "is-active" : ""}">${i + 1}</button>`).join("");
  }
  function renderPreview() {
    const x = QUESTIONS.find((q) => q.id === selected);
    if (!x) { $("#qb-preview").innerHTML = `<h2 class="card-title">Xem trước câu hỏi</h2><p class="card-sub">Chọn một câu hỏi trong bảng để xem chi tiết.</p>`; return; }
    $("#qb-preview").innerHTML = `<h2 class="card-title">Xem trước câu hỏi</h2>
      <p style="margin-top:12px;font-weight:600">${x.q}</p>
      ${x.options ? `<ul class="qb-opts">${x.options.map((o, i) => `<li class="${i === x.correct ? "is-correct" : ""}">${o}</li>`).join("")}</ul>`
        : `<p class="card-sub" style="margin-top:12px"><b>Đáp án / tiêu chí:</b> ${x.answer}</p>`}
      <dl style="margin:16px 0 0;display:grid;gap:10px"><div><dt class="muted">Môn · Khối</dt><dd style="margin:2px 0 0;font-weight:500">${subjectName(x.subject)} · Lớp ${x.grade}</dd></div>
        <div><dt class="muted">Chủ đề</dt><dd style="margin:2px 0 0;font-weight:500">${x.topic}</dd></div>
        <div><dt class="muted">Mức độ · Dạng</dt><dd style="margin:2px 0 0;font-weight:500">${x.level} · ${x.type}</dd></div></dl>
      <button class="btn qb-fav" data-fav="${x.id}">${favs.has(x.id) ? "★ Bỏ yêu thích" : "☆ Yêu thích"}</button>`;
  }
  ["#qb-search", "#qb-subject", "#qb-grade", "#qb-level"].forEach((s) => $(s).addEventListener("input", () => { page = 1; render(); }));
  $("#qb-tabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]"); if (!b) return;
    tab = b.dataset.tab; page = 1;
    root.querySelectorAll("#qb-tabs button").forEach((x) => x.classList.toggle("is-active", x === b));
    render();
  });
  $("#qb-body").addEventListener("click", (e) => { const tr = e.target.closest("[data-q]"); if (tr) { selected = tr.dataset.q; render(); renderPreview(); } });
  $("#qb-preview").addEventListener("click", (e) => {
    const b = e.target.closest("[data-fav]"); if (!b) return;
    favs.has(b.dataset.fav) ? favs.delete(b.dataset.fav) : favs.add(b.dataset.fav);
    saveFavs(); render(); renderPreview();
  });
  $("#qb-pages").addEventListener("click", (e) => { const b = e.target.closest("[data-p]"); if (b) { page = +b.dataset.p; render(); } });
  $("#qb-add").addEventListener("click", () => window.Learnova.toast("Mở form tạo câu hỏi (minh họa)"));
  render(); renderPreview();
}
