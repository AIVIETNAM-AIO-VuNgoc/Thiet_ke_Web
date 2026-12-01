/* Topbar: tiêu đề/breadcrumb theo trang, chip cây khỏe và chuông thông báo (dữ liệu từ data.js) */
import {
  classSubmitRate,
  HEALTHY_THRESHOLD,
  notifications,
  ago,
  demoNow,
  escapeHTML,
} from "../../assets/js/data.js";
import { activeClasses } from "../../assets/js/learning.js";
import { isNotificationEnabled } from "../../assets/js/prefs.js";
import { getLog } from "../../assets/js/reports.js";
import { initSidebarToggle } from "../sidebar/sidebar-toggle.js";

const NOTIF_STORAGE_KEY = "learnova.readNotifications";
const BREADCRUMB_ROUTES = {
  "Trang chủ": "overview",
  "Tài khoản": "profile",
  "Hỗ trợ": "support",
  "Pháp lý": "policy",
};

export function breadcrumbHTML({ key, title, crumbs = [] }) {
  if (key === "overview") return '<span aria-current="page">Trang chủ</span>';
  const parents = crumbs
    // Không lặp lại trang hiện tại dưới một tên nhóm khác.
    .filter((label) => BREADCRUMB_ROUTES[label] !== key)
    .map((label) => {
      const target = BREADCRUMB_ROUTES[label];
      return target
        ? `<span><a href="#/${target}">${escapeHTML(label)}</a></span>`
        : `<span>${escapeHTML(label)}</span>`;
    });
  parents.push(`<span aria-current="page">${escapeHTML(title)}</span>`);
  return parents.join("");
}

function getReadIds(storageKey) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return new Set(Array.isArray(saved) ? saved : []);
  } catch {
    return new Set();
  }
}

function saveReadIds(ids, storageKey) {
  try {
    localStorage.setItem(storageKey, JSON.stringify([...ids]));
  } catch (err) {
    console.warn("Không thể lưu trạng thái thông báo:", err);
  }
}

/* Thời gian tính từ mốc trong dữ liệu, so với "hôm nay" của bản demo */
function timeLabel(at) {
  return demoNow().getTime() - at < 60000 ? "Vừa xong" : ago(at);
}

/* Thông báo theo loại đang bật trong Cài đặt, mới nhất trước */
function currentNotifications() {
  const sent = getLog()
    .filter((e) => Number.isFinite(e.at))
    .slice(0, 3)
    .map((e) => ({
      id: `parent-${e.at}`,
      type: "parentSent",
      html: `Đã ghi nhận gửi kết quả cho ${Number(e.count) || 0} phụ huynh (${escapeHTML(e.scope)})`,
      at: e.at,
      route: "#/analytics",
    }));
  return [...notifications(), ...sent]
    .filter((n) => isNotificationEnabled(n.type))
    .sort((a, b) => b.at - a.at);
}

export function init(root, { notificationSource = currentNotifications, storageKey = NOTIF_STORAGE_KEY, showHealth = true } = {}) {
  const $ = (s) => root.querySelector(s);
  initSidebarToggle(document.getElementById("sidebar-mount"), document.getElementById("tb-burger"));
  const heading = $("#tb-heading"),
    crumbs = $("#tb-crumbs"),
    health = $("#tb-health"),
    bell = $("#tb-bell"),
    menu = $("#tb-notif"),
    list = $("#tb-notif-list"),
    empty = $("#tb-notif-empty"),
    badge = $("#tb-bell-count"),
    readAll = $("#tb-readall");

  /* ---------- Chip "x/y cây khỏe" theo số lớp đang hoạt động ---------- */
  function refreshHealth() {
    if (!showHealth) return;
    const classes = activeClasses();
    const healthy = classes.filter(
      (c) => Math.round(classSubmitRate(c.id) * 100) >= HEALTHY_THRESHOLD,
    ).length;
    $("#tb-health-text").textContent = `${healthy}/${classes.length} cây khỏe`;
  }

  /* ---------- Thông báo ---------- */
  const readIds = getReadIds(storageKey);
  let items = [];

  function renderNotifications() {
    items = notificationSource().filter((n) => isNotificationEnabled(n.type));
    list.innerHTML = items
      .map(
        (n) => `<li class="${readIds.has(n.id) ? "is-read" : "is-unread"}">
          <button type="button" data-notif-id="${escapeHTML(n.id)}">
            <span class="tb-notif-content">${n.html}</span>
            <small>${timeLabel(n.at)}${readIds.has(n.id) ? "" : " · Chưa đọc"}</small>
          </button></li>`,
      )
      .join("");
    empty.hidden = items.length > 0;
    const unread = items.filter((n) => !readIds.has(n.id)).length;
    badge.textContent = unread > 99 ? "99+" : String(unread);
    badge.hidden = unread === 0;
    readAll.disabled = unread === 0;
    bell.setAttribute(
      "aria-label",
      unread ? `Thông báo (${unread} chưa đọc)` : "Thông báo",
    );
  }

  /* Đi tới đúng bài hoặc đúng trang */
  function openTarget(n) {
    try {
      if (n.taskId) sessionStorage.setItem("learnova.student.assignment", n.taskId);
      if (n.assignment)
        sessionStorage.setItem(
          "learnova.asg.preset",
          JSON.stringify(n.assignment),
        );
      if (n.analytics)
        sessionStorage.setItem(
          "learnova.an.preset",
          JSON.stringify(n.analytics),
        );
    } catch {
      /* vẫn chuyển trang dù không lưu được lựa chọn */
    }
    // Đang ở đúng trang thì hashchange không tự phát, cần phát để trang dựng lại.
    if (window.location.hash === n.route)
      window.dispatchEvent(new Event("hashchange"));
    else window.location.hash = n.route;
  }

  function setOpen(open) {
    menu.hidden = !open;
    bell.setAttribute("aria-expanded", String(open));
  }

  bell.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = menu.hidden;
    if (open) renderNotifications();
    setOpen(open);
  });
  menu.addEventListener("click", (e) => {
    e.stopPropagation();
    const button = e.target.closest("[data-notif-id]");
    const item = button && items.find((n) => n.id === button.dataset.notifId);
    if (!item) return;
    readIds.add(item.id);
    saveReadIds(readIds, storageKey);
    renderNotifications();
    setOpen(false);
    openTarget(item);
  });
  readAll.addEventListener("click", (e) => {
    e.stopPropagation();
    items.forEach((n) => readIds.add(n.id));
    saveReadIds(readIds, storageKey);
    renderNotifications();
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".tb-dd")) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setOpen(false);
  });
  document.addEventListener("learnova:data", () => {
    refreshHealth();
    renderNotifications();
  });
  document.addEventListener("learnova:settings-changed", renderNotifications);
  document.addEventListener("learnova:notifications-changed", renderNotifications);

  /* ---------- Tiêu đề và breadcrumb ---------- */
  document.addEventListener("learnova:page", ({ detail }) => {
    heading.textContent = detail.title;
    crumbs.innerHTML = breadcrumbHTML(detail);
    refreshHealth();
    health.hidden = !showHealth;
    renderNotifications();
    setOpen(false);
  });

  renderNotifications();
}
