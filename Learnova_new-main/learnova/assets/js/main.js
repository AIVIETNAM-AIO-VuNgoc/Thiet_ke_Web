/* =========================================================
   LEARNOVA – ĐIỀU KHIỂN CHUNG
   - nạp partial (sidebar, topbar, footer)
   - router theo hash:  index.html#/classes  → teacher/classes/
   Lưu ý: dùng fetch() + import() nên cần chạy qua máy chủ cục bộ
   (VS Code Live Server, hoặc `python -m http.server`).
   ========================================================= */
const ROOT = new URL("../../", import.meta.url);
const url = (path) => new URL(path, ROOT).href;

/* Danh sách trang: key = tên thư mục trong /teacher */
export const ROUTES = {
  "overview":      { title: "Tổng quan",           crumbs: ["Trang chủ"] },
  "classes":       { title: "Danh sách lớp",       crumbs: ["Trang chủ", "Lớp học"] },
  "students":      { title: "Danh sách học sinh",  crumbs: ["Trang chủ", "Lớp học"] },
  "question-bank": { title: "Ngân hàng câu hỏi",   crumbs: ["Trang chủ"] },
  "assignments":   { title: "Danh sách bài",       crumbs: ["Trang chủ", "Bài tập & kiểm tra"] },
  "analytics":     { title: "Phân tích học tập",   crumbs: ["Trang chủ", "Kết quả"] },
  "profile":       { title: "Thông tin cá nhân",   crumbs: ["Trang chủ", "Tài khoản"] },
  "billing":       { title: "Thanh toán",          crumbs: ["Trang chủ", "Tài khoản"] },
  "policy":        { title: "Chính sách bảo mật",  crumbs: ["Trang chủ", "Pháp lý"] },
  "terms":         { title: "Điều khoản sử dụng",  crumbs: ["Trang chủ", "Pháp lý"] },
};
const DEFAULT_ROUTE = "overview";

/* Tiện ích toàn cục */
window.Learnova = {
  toast(message) {
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    document.getElementById("toast-stack").append(el);
    setTimeout(() => el.remove(), 2800);
  },
};

function addCss(id, href) {
  let link = document.getElementById(id);
  if (!link) { link = document.createElement("link"); link.id = id; link.rel = "stylesheet"; document.head.append(link); }
  link.href = href;
}

async function mountPartial(name, mountId) {
  const base = `partials/${name}/${name}`;
  const mount = document.getElementById(mountId);
  mount.innerHTML = await fetch(url(`${base}.html`)).then((r) => r.text());
  addCss(`css-${name}`, url(`${base}.css`));
  const mod = await import(url(`${base}.js`));
  mod.init?.(mount);
}

let cleanup = null;
async function renderRoute() {
  const key = location.hash.replace(/^#\//, "") || DEFAULT_ROUTE;
  const dir = ROUTES[key] ? key : DEFAULT_ROUTE;
  const route = ROUTES[dir];
  const mount = document.getElementById("page-mount");

  cleanup?.(); cleanup = null;
  const base = `teacher/${dir}/${dir}`;
  mount.innerHTML = await fetch(url(`${base}.html`)).then((r) => r.text());
  document.getElementById("page-css").href = url(`${base}.css`);
  document.title = `${route.title} – Learnova`;
  document.dispatchEvent(new CustomEvent("learnova:page", { detail: { key: dir, ...route } }));
  window.scrollTo(0, 0);
  const mod = await import(url(`${base}.js`));
  cleanup = mod.init?.(mount) ?? null;
}

await Promise.all([
  mountPartial("sidebar", "sidebar-mount"),
  mountPartial("topbar", "topbar-mount"),
  mountPartial("footer", "footer-mount"),
]);
window.addEventListener("hashchange", renderRoute);
renderRoute();
