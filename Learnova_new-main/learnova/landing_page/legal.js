const section = new URLSearchParams(location.search).get("section") === "policy" ? "policy" : "terms";
const root = document.querySelector("#legal-content");
document.querySelector(`[data-section="${section}"]`).setAttribute("aria-current", "page");

try {
  const response = await fetch(`../teacher/${section}/${section}.html`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  root.innerHTML = await response.text();
  const { init } = await import(`../teacher/${section}/${section}.js`);
  init(root);
  root.querySelectorAll('a[href="#/terms"], a[href="#/policy"]').forEach((link) => {
    link.href = `legal.html?section=${link.getAttribute("href").slice(2)}`;
  });
  document.title = `${section === "policy" ? "Chính sách bảo mật" : "Điều khoản sử dụng"} · Learnova`;
} catch {
  root.textContent = "Chưa thể tải nội dung. Vui lòng tải lại trang hoặc liên hệ support@learnova.vn.";
}
