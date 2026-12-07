/* Sidebar: tô sáng mục đang mở, khối tài khoản ở cuối, đóng menu khi chọn trang (mobile) */
import { ACCOUNT } from "../../assets/js/data.js";
import { signOut, LOGIN_PAGE, readProfile } from "../../assets/js/auth.js";
import { initSidebarResize } from "./sidebar-resize.js";

export function init(root) {
  initSidebarResize(root);
  const $ = (s) => root.querySelector(s);
  const menu = $("#sb-menu"),
    menuButton = $("#sb-menu-btn");

  function renderAccount() {
    $("#sb-name").textContent = ACCOUNT.name;
    $("#sb-role").textContent = ACCOUNT.role;
    const avatar = $("#sb-avatar");
    const photo = readProfile().avatar;
    if (photo) {
      const img = document.createElement("img");
      img.src = photo;
      img.alt = "";
      avatar.textContent = "";
      avatar.append(img);
    } else avatar.textContent = ACCOUNT.initials;
  }
  function setOpen(open) {
    menu.hidden = !open;
    menuButton.setAttribute("aria-expanded", String(open));
  }

  menuButton.addEventListener("click", (e) => {
    e.stopPropagation();
    setOpen(menu.hidden);
  });
  document.addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setOpen(false);
  });
  $("#sb-logout").addEventListener("click", () => {
    signOut();
    window.location.replace(LOGIN_PAGE);
  });
  document.addEventListener("learnova:profile-changed", renderAccount);
  renderAccount();

  const links = root.querySelectorAll(".sb-link");
  document.addEventListener("learnova:page", (e) => {
    links.forEach((a) => {
      const active = a.dataset.route === e.detail.key;
      a.classList.toggle("is-active", active);
      active
        ? a.setAttribute("aria-current", "page")
        : a.removeAttribute("aria-current");
    });
    setOpen(false);
  });
}
