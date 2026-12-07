/* Topbar: tiêu đề/breadcrumb theo trang, chip cây khỏe và chuông thông báo (dữ liệu từ data.js) */
import {
  classSubmitRate, //tính tỉ lệ nộp bài
  HEALTHY_THRESHOLD, //ngưỡng cây khỏe
  notifications, //lấy thông báo từ data.js
  ago, //chuyển thời gian thành dạng tương đối
  demoNow, //lấy thời gian hiện tại của bản demo
  escapeHTML,
} from "../../assets/js/data.js";
import { activeClasses } from "../../assets/js/learning.js"; //lấy các lớp đang hoạt động
import { isNotificationEnabled } from "../../assets/js/prefs.js"; //kiểm tra các thông báo đã được bật trong cài đặt
import { getLog } from "../../assets/js/reports.js"; //lấy nhật kí gửi kết quả
import { initSidebarToggle } from "../sidebar/sidebar-toggle.js"; //khởi tạo chức năng đóng mở sidebar

const NOTIF_STORAGE_KEY = "learnova.readNotifications"; //key lưu trạng thái thông báo đã đọc trong localStorage
const BREADCRUMB_ROUTES = {
  //gãn nhãn các thông tin
  "Trang chủ": "overview",
  "Tài khoản": "profile",
  "Hỗ trợ": "support",
  "Pháp lý": "policy",
};
//thanh điều hướng phân cấp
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
//Lấy và lưu danh sách đã đọc
function getReadIds(storageKey) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return new Set(Array.isArray(saved) ? saved : []); //nếu đúng là mảng thì dùng saved, dùng set giúp loại bỏ id trùng lặp nhanh hơn
  } catch {
    //cấu trúc try...catch nếu dòng nào torgn khối lệnh lỗi thì bỏ qua và trỏ về đây ====>>>>> cấu trúc cần ôn thêm
    return new Set();
  }
}
/*Lưu ngược danh sách vào storageKey, dùng JSON.stringify để chuyển mảng thành chuỗi trước khi lưu vào localStorage*/
function saveReadIds(ids, storageKey) {
  try {
    localStorage.setItem(storageKey, JSON.stringify([...ids])); //toàn tư spread trải các phần tử trong set thành mảng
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
    .filter((e) => Number.isFinite(e.at)) //lọc ra các bản ghi có thời gian gửi hợp , nếu muốn ẩn dòng nhật kí gửi kết quả thì thêm điều kiện Number.isFinite(e.at) && (Number(e.count) || 0) > 0
    .slice(0, 3)
    .map((e) => ({
      id: `parent-${e.at}`, //tạo id duy nhất cho thông báo dựa trên thời gian gửi
      type: "parentSent",
      html: `Đã ghi nhận gửi kết quả cho ${Number(e.count) || 0} phụ huynh (${escapeHTML(e.scope)})`, //nội dung thông báo
      at: e.at,
      route: "#/analytics",
    }));
  return [...notifications(), ...sent] //gộp thoogn báo có sẵn và 3 thông báo của phụ huynh vưaf gửi thành bản chung
    .filter((n) => isNotificationEnabled(n.type)) //lọc bỏ thông báo đã tắt
    .sort((a, b) => b.at - a.at);
}

export function init(
  root,
  {
    notificationSource = currentNotifications,
    storageKey = NOTIF_STORAGE_KEY,
    showHealth = true,
  } = {},
) {
  const $ = (s) => root.querySelector(s); //tạo hàm viết tắt để tìm nhanh
  initSidebarToggle(
    //khởi tạo chức năng đóng mở sidebar
    document.getElementById("sidebar-mount"),
    document.getElementById("tb-burger"),
  );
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
    if (!showHealth) return; //dừng hàm nếu tùy chọn tắt
    const classes = activeClasses();
    const healthy = classes.filter(
      (c) => Math.round(classSubmitRate(c.id) * 100) >= HEALTHY_THRESHOLD,
    ).length;
    $("#tb-health-text").textContent = `${healthy}/${classes.length} cây khỏe`;
  }

  /* -------------- Thông báo ---------------*/
  const readIds = getReadIds(storageKey);
  let items = [];
  //Khởi tạo danh sách
  function renderNotifications() {
    //ve danh sách thông báo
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
    empty.hidden = items.length > 0; //ẩn thông báo không có dữ liệu nếu có 1 thông báo
    const unread = items.filter((n) => !readIds.has(n.id)).length; //đếm số thông báo chưa đọc
    badge.textContent = unread > 99 ? "99+" : String(unread); //kiểm soát từ 99+ tin nhắn thì chỉ hiện 99+ thôi
    badge.hidden = unread === 0; //ẩn dấu chấm đỏ nếu đã đọc hết
    readAll.disabled = unread === 0; //vô hiệu óa "đánh dấu tất cả"
    bell.setAttribute(
      //nhãn hỗ trợ tiếp cận trình đọc màn hình
      "aria-label",
      unread ? `Thông báo (${unread} chưa đọc)` : "Thông báo",
    );
  }

  /* Đi tới đúng bài hoặc đúng trang */
  function openTarget(n) {
    try {
      if (n.taskId)
        sessionStorage.setItem("learnova.student.assignment", n.taskId);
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
    // Đang ở đúng trang thì hashchange không tự phát, cần phát để trang dựng lại vì vậy dựng chuông giả để chuyển trang.
    if (window.location.hash === n.route)
      window.dispatchEvent(new Event("hashchange"));
    else window.location.hash = n.route;
  }

  function setOpen(open) {
    //hàm bật tắt thông báo và cập nhật thuộc tính cho trang
    menu.hidden = !open;
    bell.setAttribute("aria-expanded", String(open));
  }

  bell.addEventListener("click", (e) => {
    e.stopPropagation(); //đảm bảo cho thông báo được giữ nguyên mà không bị tắt bởi document.addEventListener
    const open = menu.hidden; //đảo trạng thái
    if (open) renderNotifications();
    setOpen(open);
  });
  menu.addEventListener("click", (e) => {
    //bắt sự kiện click vào thông báo
    e.stopPropagation(); //e=event, stopPropagation để ngăn chặn sự kiện click lan ra ngoài menu
    const button = e.target.closest("[data-notif-id]");
    const item = button && items.find((n) => n.id === button.dataset.notifId);
    if (!item) return;
    readIds.add(item.id); //thêm id thông báo vào danh sách đã đọc
    saveReadIds(readIds, storageKey); //lưu danh sách đã đọc vào localStorage
    renderNotifications(); //cập nhật lại danh sách thông báo
    setOpen(false); //đóng menu thông báo
    openTarget(item); //chuyển tới đúng bài hoặc đúng trang
  });
  readAll.addEventListener("click", (e) => {
    // click vào nút "đánh dấu tất cả"
    e.stopPropagation(); //ngăn chặn sự kiện click lan ra ngoài menu
    items.forEach((n) => readIds.add(n.id)); //thêm tất cả id thông báo vào danh sách đã đọc
    saveReadIds(readIds, storageKey); //lưu danh sách đã đọc vào localStorage
    renderNotifications();
  });
  document.addEventListener("click", (e) => {
    //thông báo khi người dùng bấm ra ngoài vùng chuông
    if (!e.target.closest(".tb-dd")) setOpen(false); //nếu click ra ngoài menu thông báo thì đóng menu
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setOpen(false); //nếu nhấn phím Escape thì đóng menu
  });

  //đàm thoại nội bộ
  document.addEventListener("learnova:data", () => {
    refreshHealth(); //cập nhật chip cây khỏe
    renderNotifications(); //cập nhật danh sách thông báo
  });
  document.addEventListener("learnova:settings-changed", renderNotifications);
  document.addEventListener(
    "learnova:notifications-changed", //cập nhật danh sách thông báo khi có thay đổi
    renderNotifications, //cập nhật danh sách thông báo khi có thay đổi
  );

  /* ---------- Tiêu đề và breadcrumb ---------- */
  document.addEventListener("learnova:page", ({ detail }) => {
    //cập nhật tiêu đề và breadcrumb khi có sự kiện learnova:page
    heading.textContent = detail.title; //cập nhật tiêu đề
    crumbs.innerHTML = breadcrumbHTML(detail); //cập nhật breadcrumb
    refreshHealth(); //cập nhật chip cây khỏe
    health.hidden = !showHealth; //ẩn chip cây khỏe nếu tùy chọn tắt
    renderNotifications(); //cập nhật danh sách thông báo
    setOpen(false); //đóng menu thông báo khi chuyển trang
  });

  renderNotifications();
}
