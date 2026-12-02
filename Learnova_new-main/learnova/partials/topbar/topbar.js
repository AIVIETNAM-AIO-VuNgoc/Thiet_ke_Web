/* Topbar: tiêu đề/breadcrumb theo trang, menu chuông & menu giáo viên (dữ liệu từ data.js) */
import { classSubmitRate, HEALTHY_THRESHOLD, ACCOUNT, PLANS, notifications } from "../../assets/js/data.js";
import { activeClasses } from '../../assets/js/learning.js';
import { signOut, LOGIN_PAGE } from "../../assets/js/auth.js";

export function init(root) {
  const $ = (id) => root.querySelector(id);
  const heading = $("#tb-heading"), crumbs = $("#tb-crumbs"), health = $("#tb-health");
  function refreshHealth() {
    const classes = activeClasses(), healthy = classes.filter(c => Math.round(classSubmitRate(c.id)*100) >= HEALTHY_THRESHOLD).length;
    $('#tb-health-text').textContent = `${healthy}/${classes.length} cây khỏe`;
  }
  document.addEventListener('learnova:data', refreshHealth);

  /* thông tin tài khoản */
  const planName = PLANS.find((p) => p.id === ACCOUNT.plan)?.name ?? ACCOUNT.plan;
  const acc = { initials: ACCOUNT.initials, name: ACCOUNT.name, role: ACCOUNT.role, email: ACCOUNT.email, plan: `Gói ${planName}` };
  root.querySelectorAll("[data-acc]").forEach((el) => { el.textContent = acc[el.dataset.acc]; });

  /* thông báo */
  const items = notifications();
  $("#tb-notif-list").innerHTML = items.map((n) => `<li class="is-unread">${n.html}<small>${n.when}</small></li>`).join("")
    || `<li class="muted">Chưa có thông báo mới.</li>`;
  const badge = $("#tb-bell-count");
  const setCount = (n) => { badge.textContent = n; badge.dataset.zero = String(n === 0); };
  setCount(items.length);

  document.addEventListener("learnova:page", ({ detail }) => {
    heading.textContent = detail.title;
    crumbs.innerHTML = [...detail.crumbs, ...(detail.crumbs.length > 1 ? [detail.title] : [])].map((c) => `<span>${c}</span>`).join("");
    refreshHealth();
    health.hidden = false;
    closeAll();
  });

  /* dropdown */
  const dropdowns = [{ btn: $("#tb-bell"), menu: $("#tb-notif") }, { btn: $("#tb-user"), menu: $("#tb-usermenu") }];
  function closeAll(except) {
    dropdowns.forEach((d) => { if (d !== except) { d.menu.hidden = true; d.btn.setAttribute("aria-expanded", "false"); } });
  }
  dropdowns.forEach((d) => d.btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = d.menu.hidden;
    closeAll(d);
    d.menu.hidden = !open; d.btn.setAttribute("aria-expanded", String(open));
  }));
  document.addEventListener("click", (e) => { if (!e.target.closest(".tb-dd")) closeAll(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAll(); });
  $("#tb-usermenu").addEventListener("click", (e) => { if (e.target.closest("a")) closeAll(); });

  $("#tb-readall").addEventListener("click", () => {
    root.querySelectorAll("#tb-notif-list li").forEach((li) => li.classList.remove("is-unread"));
    setCount(0);
  });
  $("#tb-logout").addEventListener("click", () => {
    closeAll();
    signOut();
    window.location.replace(LOGIN_PAGE);
  });

  $("#tb-burger").addEventListener("click", (e) => { e.stopPropagation(); document.body.classList.toggle("sidebar-open"); });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".sidebar") && !e.target.closest("#tb-burger")) document.body.classList.remove("sidebar-open");
  });
}
