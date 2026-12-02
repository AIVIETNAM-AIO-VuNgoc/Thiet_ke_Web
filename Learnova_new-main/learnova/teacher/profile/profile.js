import { ACCOUNT, PLANS, SUBJECTS, DEVICES, fmtDate } from "../../assets/js/data.js";

export function init(root) {
  const $ = (s) => root.querySelector(s);
  $("#pf-avatar").textContent = ACCOUNT.initials; $("#pf-title").textContent = ACCOUNT.name;
  $("#pf-name").value = ACCOUNT.name; $("#pf-phone").value = ACCOUNT.phone; $("#pf-email").value = ACCOUNT.email;
  $("#pf-school").value = ACCOUNT.school; $("#pf-subjects").value = SUBJECTS.map((s) => s.name).join(", ");
  const plan = PLANS.find((p) => p.id === ACCOUNT.plan);
  $("#pf-plan-text").textContent = `Gói ${plan.name}${ACCOUNT.plan === "pro" ? ` · gia hạn ${fmtDate(ACCOUNT.planRenewal)}` : ""}. Gia hạn tài khoản, quản lí phương thức thanh toán và lịch sử giao dịch.`;
  $("#pf-devices").innerHTML = DEVICES.map((d) => `<li><div><strong>${d.name}</strong><small>${d.place} · ${d.when}</small></div>
    <span class="badge ${d.active ? "" : "badge-neutral"}">${d.active ? "Đang hoạt động" : "Đã đăng xuất"}</span></li>`).join("");

  $("#pf-photo").addEventListener("click", () => window.Learnova.toast("Chọn ảnh đại diện (minh họa)"));
  $("#pf-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const err = $("#pf-error"), oldPw = $("#pf-old").value, newPw = $("#pf-new").value;
    if (newPw && !oldPw) { err.textContent = "Nhập mật khẩu cũ để đổi mật khẩu mới."; err.hidden = false; return; }
    if (newPw && newPw.length < 8) { err.textContent = "Mật khẩu mới cần ít nhất 8 ký tự."; err.hidden = false; return; }
    err.hidden = true;
    window.Learnova.toast("Đã lưu thông tin");
  });
}
