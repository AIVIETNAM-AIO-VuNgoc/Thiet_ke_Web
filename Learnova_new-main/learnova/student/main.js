import { getStudentSession, readProfile, signOut, LOGIN_PAGE } from "../assets/js/auth.js";
import { initSidebarResize } from "../partials/sidebar/sidebar-resize.js";
import { init as initTopbar } from "../partials/topbar/topbar.js";
import { ACCOUNT, initialsOf } from "../assets/js/data.js";
import { init as initFooter } from "../partials/footer/footer.js";
import { ROUTES, STUDENT_ROUTES } from "./routes.js";
import { studentNotifications } from "./notifications.js";

const ROOT = new URL("../", import.meta.url);
const url = (path) => new URL(path, ROOT).href;
const login = `${LOGIN_PAGE}?role=student`;

async function loadHTML(path) {
  const response = await fetch(url(path));
  if (!response.ok) throw new Error(`Không tải được giao diện (${response.status}).`);
  return response.text();
}

window.Learnova = {
  toast(message) {
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    document.getElementById("toast-stack").append(el);
    setTimeout(() => el.remove(), 2800);
  },
};

function initSidebar(root, session) {
  root.querySelector(".sb-logo").src = url("assets/images/learnova-logo.png");
  const nav = root.querySelector(".sb-nav");
  nav.replaceChildren(...Object.entries(STUDENT_ROUTES).map(([key, route]) => {
    const link = document.createElement("a");
    link.className = "sb-link";
    link.dataset.route = key;
    link.href = `#/${key}`;
    link.textContent = route.title;
    return link;
  }));

  root.querySelector("#sb-name").textContent = session.name;
  root.querySelector("#sb-name").title = session.name;
  root.querySelector("#sb-role").textContent = "Học sinh";
  root.querySelector("#sb-avatar").textContent = session.name.split(/\s+/).slice(-2).map((part) => part[0]).join("").toUpperCase();
  function renderAccount() {
    root.querySelector("#sb-name").textContent = ACCOUNT.name;
    root.querySelector("#sb-name").title = ACCOUNT.name;
    const avatar = root.querySelector("#sb-avatar");
    avatar.textContent = initialsOf(ACCOUNT.name);
    const photo = readProfile().avatar;
    if (photo) {
      const image = document.createElement("img");
      image.src = photo;
      image.alt = "";
      avatar.replaceChildren(image);
    }
  }
  renderAccount();
  document.addEventListener("learnova:profile-changed", renderAccount);
  const menu = root.querySelector("#sb-menu");
  const button = root.querySelector("#sb-menu-btn");
  const close = () => { menu.hidden = true; button.setAttribute("aria-expanded", "false"); };
  button.addEventListener("click", () => {
    menu.hidden = !menu.hidden;
    button.setAttribute("aria-expanded", String(!menu.hidden));
  });
  document.addEventListener("click", (event) => { if (!root.querySelector(".sb-bottom").contains(event.target)) close(); });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") close(); });
  root.querySelector("#sb-logout").addEventListener("click", () => {
    signOut();
    window.location.replace(login);
  });
  document.addEventListener("learnova:page", ({ detail }) => {
    root.querySelectorAll(".sb-link").forEach((link) => {
      const active = link.dataset.route === detail.key;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    close();
  });
  initSidebarResize(root);
}

let cleanup;
let renderVersion = 0;
async function renderRoute() {
  if (!getStudentSession()) { window.location.replace(login); return; }
  const version = ++renderVersion;
  const requested = location.hash.replace(/^#\//, "") || "overview";
  if (!ROUTES[requested]) { location.replace("#/overview"); return; }
  const route = ROUTES[requested];
  const mount = document.getElementById("page-mount");
  cleanup?.();
  cleanup = null;
  try {
    const html = route.base ? await loadHTML(`${route.base}.html`) : null;
    if (version !== renderVersion) return;
    document.getElementById("page-css").href = route.base ? url(`${route.base}.css`) : new URL("student.css", import.meta.url).href;
    if (html !== null) mount.innerHTML = html;
    else {
      const section = document.createElement("section");
      section.className = "card student-placeholder";
      const title = document.createElement("h2");
      title.className = "card-title";
      title.textContent = route.title;
      const description = document.createElement("p");
      description.className = "card-sub";
      description.textContent = "Nội dung đang được chuẩn bị.";
      section.append(title, description);
      mount.replaceChildren(section);
    }
    document.title = `${route.title} – Học sinh Learnova`;
    document.dispatchEvent(new CustomEvent("learnova:page", { detail: { key: requested, ...route } }));
    window.scrollTo(0, 0);
    if (route.base) {
      const module = await import(url(`${route.base}.js`));
      if (version === renderVersion) cleanup = module.init?.(mount);
    }
  } catch (error) {
    if (version !== renderVersion) return;
    mount.textContent = "Không tải được trang. Vui lòng tải lại để thử lại.";
    console.error(error);
  }
}

const session = getStudentSession();
if (!session) window.location.replace(login);
else {
  try {
    Object.assign(ACCOUNT, {
      name: session.name, email: session.email, role: "Học sinh", phone: "", school: "",
      dob: "", address: "", plan: "free", planRenewal: "", ...readProfile(),
    });
    const names = ["sidebar", "topbar", "footer"];
    const html = await Promise.all(names.map((name) => loadHTML(`partials/${name}/${name}.html`)));
    names.forEach((name, index) => { document.getElementById(`${name}-mount`).innerHTML = html[index]; });
    initSidebar(document.getElementById("sidebar-mount"), session);
    initTopbar(document.getElementById("topbar-mount"), {
      showHealth: false,
      storageKey: `learnova.readNotifications:student:${session.email}`,
      notificationSource: studentNotifications,
    });
    const footer = document.getElementById("footer-mount");
    footer.querySelector('[href="landing_page/landing_page.html"]').href = url("landing_page/landing_page.html");
    initFooter(footer);
    const checkSession = () => { if (!getStudentSession()) window.location.replace(login); };
    window.addEventListener("pageshow", checkSession);
    window.addEventListener("storage", checkSession);
    window.addEventListener("hashchange", renderRoute);
    await renderRoute();
  } catch (error) {
    document.getElementById("page-mount").textContent = "Không tải được giao diện. Vui lòng tải lại để thử lại.";
    console.error(error);
  }
}
