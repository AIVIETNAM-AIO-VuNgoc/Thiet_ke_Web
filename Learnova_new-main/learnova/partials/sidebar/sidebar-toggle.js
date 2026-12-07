const STORAGE_KEY = "learnova.sidebar.collapsed";

export function initSidebarToggle(root, button) {
  const doc = root.ownerDocument ?? document;
  const view = doc.defaultView ?? window;
  const desktop = view.matchMedia("(min-width: 961px)");
  let collapsed = false;
  let mobileOpen = false;
  let hideTimer;
  try { collapsed = view.localStorage.getItem(STORAGE_KEY) === "1"; } catch { /* Không bắt buộc lưu tùy chọn. */ }

  function sync() {
    clearTimeout(hideTimer);
    button.classList.remove("is-revealed");
    const open = desktop.matches ? !collapsed : mobileOpen;
    doc.body.classList.toggle("sidebar-collapsed", desktop.matches && collapsed);
    doc.body.classList.toggle("sidebar-open", !desktop.matches && mobileOpen);
    root.inert = !open;
    root.setAttribute("aria-hidden", String(!open));
    button.textContent = open ? "«" : "»";
    button.setAttribute("aria-expanded", String(open));
    const label = open ? "Thu gọn thanh bên" : "Mở thanh bên";
    button.setAttribute("aria-label", label);
    button.title = label;
    button.hidden = false;
    if (!open) reveal();
  }
  function reveal() {
    button.classList.add("is-revealed");
    scheduleHide();
  }
  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => button.classList.remove("is-revealed"), 1800);
  }
  root.addEventListener("pointermove", (event) => {
    if (event.clientX >= root.getBoundingClientRect().right - 40) reveal();
  });
  doc.addEventListener("pointermove", (event) => {
    if (desktop.matches && collapsed && event.clientX <= 40) reveal();
  });
  button.addEventListener("pointerenter", reveal);
  button.addEventListener("pointermove", reveal);
  button.addEventListener("pointerleave", scheduleHide);
  function closeMobile(focus = false) {
    if (desktop.matches || !mobileOpen) return;
    mobileOpen = false;
    sync();
    if (focus) button.focus();
  }
  button.addEventListener("click", () => {
    if (desktop.matches) {
      collapsed = !collapsed;
      try { view.localStorage.setItem(STORAGE_KEY, collapsed ? "1" : "0"); } catch { /* Vẫn thu/mở được. */ }
    } else mobileOpen = !mobileOpen;
    sync();
  });
  doc.addEventListener("click", (event) => {
    if (!root.contains(event.target) && !button.contains(event.target)) closeMobile();
  });
  doc.addEventListener("keydown", (event) => { if (event.key === "Escape") closeMobile(true); });
  doc.addEventListener("learnova:page", () => closeMobile());
  desktop.addEventListener("change", () => { mobileOpen = false; sync(); });
  sync();
}
