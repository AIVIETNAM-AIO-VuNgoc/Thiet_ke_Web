/* Footer: tô đậm link pháp lý của trang đang mở */
export function init(root) {
  const links = root.querySelectorAll(".footer-links a[data-route]");
  document.addEventListener("learnova:page", (e) => {
    links.forEach((a) => a.dataset.route === e.detail.key ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  });
}
