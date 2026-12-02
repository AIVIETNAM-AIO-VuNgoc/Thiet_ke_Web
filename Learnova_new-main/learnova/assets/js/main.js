import { getTeacherSession, readProfile, LOGIN_PAGE } from "./auth.js";
import "./learning.js";
// Nạp prefs.js cũng áp dụng cỡ chữ đã lưu ngay khi tải trang.
import { needsAttention } from "./prefs.js";
import { setWatchRule } from "./data.js";
import { hydrateAssignmentsExt } from "../../teacher/assignments/flows.js";
import { synchronizeAutomaticGrades } from "./results-data.js";

setWatchRule((avg, overdue) => needsAttention(avg, overdue));

const ROOT = new URL("../../", import.meta.url);
const url = (path) => new URL(path, ROOT).href;
/* Danh sách trang: key = tên thư mục trong /teacher */
export const ROUTES = {
  overview: { title: "Tổng quan", crumbs: ["Trang chủ"] },
  classes: { title: "Danh sách lớp", crumbs: ["Trang chủ"] },
  students: { title: "Danh sách học sinh", crumbs: ["Trang chủ"] },
  "question-bank": { title: "Ngân hàng câu hỏi", crumbs: ["Trang chủ"] },
  assignments: {
    title: "Danh sách bài",
    crumbs: ["Trang chủ"],
  },
  results: { title: "Chi tiết kết quả", crumbs: ["Trang chủ"] },
  analytics: { title: "Phân tích học tập", crumbs: ["Trang chủ"] },
  profile: { title: "Thông tin cá nhân", crumbs: ["Trang chủ", "Tài khoản"] },
  billing: { title: "Thanh toán", crumbs: ["Trang chủ", "Tài khoản"] },
  settings: { title: "Cài đặt", crumbs: ["Trang chủ", "Tài khoản"] },
  support: {
    title: "Trung tâm trợ giúp",
    crumbs: ["Trang chủ", "Hỗ trợ"],
    base: "partials/support/support",
  },
  policy: { title: "Chính sách bảo mật", crumbs: ["Trang chủ", "Pháp lý"] },
  terms: { title: "Điều khoản sử dụng", crumbs: ["Trang chủ", "Pháp lý"] },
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
  if (!link) {
    link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    document.head.append(link);
  }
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

  cleanup?.();
  cleanup = null;
  hydrateAssignmentsExt();
  synchronizeAutomaticGrades();
  const base = route.base ?? `teacher/${dir}/${dir}`;
  mount.innerHTML = await fetch(url(`${base}.html`)).then((r) => r.text());
  document.getElementById("page-css").href = url(`${base}.css`);
  document.title = `${route.title} – Learnova`;
  document.dispatchEvent(
    new CustomEvent("learnova:page", { detail: { key: dir, ...route } }),
  );
  window.scrollTo(0, 0);
  const mod = await import(url(`${base}.js`));
  cleanup = mod.init?.(mount) ?? null;
}

const teacherSession = getTeacherSession();
if (!teacherSession) {
  window.location.replace(LOGIN_PAGE);
} else {
  if (!teacherSession.isDemo) {
    const { ACCOUNT } = await import("./data.js");
    Object.assign(ACCOUNT, {
      name: teacherSession.name,
      email: teacherSession.email,
      initials: teacherSession.name
        .split(/\s+/)
        .slice(-2)
        .map((part) => part[0])
        .join("")
        .toUpperCase(),
      phone: "",
      school: "",
      plan: "free",
      planRenewal: "",
    });
  }
  // Hồ sơ đã lưu được áp lại khi tải trang (sidebar, báo cáo dùng chung ACCOUNT).
  const { ACCOUNT, initialsOf } = await import("./data.js");
  const saved = readProfile();
  for (const key of ["name", "email", "phone", "school"])
    if (typeof saved[key] === "string") ACCOUNT[key] = saved[key];
  ACCOUNT.initials = initialsOf(ACCOUNT.name);
  await Promise.all([
    mountPartial("sidebar", "sidebar-mount"),
    mountPartial("topbar", "topbar-mount"),
    mountPartial("footer", "footer-mount"),
  ]);
  window.addEventListener("hashchange", renderRoute);
  window.addEventListener("pageshow", () => {
    if (!getTeacherSession()) window.location.replace(LOGIN_PAGE);
  });
  renderRoute();
}
