import {
  ACCOUNT,
  PLANS,
  SUBJECTS,
  DEVICES,
  fmtDate,
  initialsOf,
} from "../../assets/js/data.js";
import {
  profileKey,
  readProfile,
  changePassword,
  deleteCurrentAccount,
  signOut,
  LOGIN_PAGE,
  getStudentSession,
} from "../../assets/js/auth.js";

/* =========================================================
   Hồ sơ cá nhân – lưu cục bộ bằng localStorage (bản demo, chưa có backend)
   ========================================================= */
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png"];
const AVATAR_SIZE = 256;
const MIN_PASSWORD = 8;

const store = {
  read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  },
  write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false; // đầy bộ nhớ hoặc trình duyệt chặn
    }
  },
};

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const toast = (msg) => window.Learnova?.toast?.(msg);

/* ---------- Ảnh đại diện: cắt vuông, thu nhỏ 256px để vừa localStorage ---------- */
function toAvatarDataUrl(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const s = Math.min(img.naturalWidth, img.naturalHeight);
        const sx = (img.naturalWidth - s) / 2;
        const sy = (img.naturalHeight - s) / 2;
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = AVATAR_SIZE;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE);
        ctx.drawImage(img, sx, sy, s, s, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
        resolve(canvas.toDataURL("image/jpeg", 0.88));
      } catch (e) {
        reject(e);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("decode"));
    };
    img.src = url;
  });
}

export function init(root) {
  const $ = (s) => root.querySelector(s);
  const student = getStudentSession();
  const DEVICES_KEY = student ? `learnova.devices:student:${student.email}` : "learnova.devices";
  const loginPage = student ? `${LOGIN_PAGE}?role=student` : LOGIN_PAGE;
  if (student) {
    $("#pf-role option").textContent = "Học sinh";
    $('label[for="pf-school"]').textContent = "Trường học";
    $('label[for="pf-subjects"]').textContent = "Lớp đang tham gia";
    $('label[for="pf-phone"]').textContent = "Số điện thoại";
    $("#pf-phone").required = false;
    $("#pf-phone").removeAttribute("aria-required");
    $("#pf-email").readOnly = true;
    $('label[for="pf-email"]').textContent = "Email đăng nhập";
    $("#pf-plan-text").closest(".card").hidden = true;
  }

  /* ---------- Dữ liệu: mặc định từ ACCOUNT, ghi đè bằng bản đã lưu ---------- */
  const profile = {
    name: ACCOUNT.name,
    dob: ACCOUNT.dob ?? "",
    phone: ACCOUNT.phone,
    email: ACCOUNT.email,
    school: ACCOUNT.school,
    addr: ACCOUNT.address ?? "",
    avatar: "",
    ...(student ? {name:student.name, email:student.email, dob:"", phone:"", school:"", addr:"", ...window.Learnova?.studentProfile?.()} : {}),
    ...readProfile(),
  };
  if (student) profile.email = student.email;

  const avatarEl = $("#pf-avatar");
  function renderAvatar(src = profile.avatar, pending = false) {
    avatarEl.textContent = "";
    avatarEl.classList.toggle("is-pending", pending);
    if (src) {
      const img = document.createElement("img");
      img.src = src;
      img.alt = "";
      avatarEl.append(img);
    } else {
      avatarEl.textContent = initialsOf(profile.name);
    }
  }

  function fillForm() {
    $("#pf-title").textContent = profile.name;
    $("#pf-name").value = profile.name;
    $("#pf-dob").value = profile.dob;
    $("#pf-phone").value = profile.phone;
    $("#pf-email").value = profile.email;
    $("#pf-school").value = profile.school;
    $("#pf-addr").value = profile.addr;
    $("#pf-subjects").value = student ? (window.Learnova?.enrollment?.().joinedClasses().map(c=>c.name).join(", ") || (student.isDemo ? "Toán 3A, Tiếng Việt 3A, Tiếng Anh 3C, Khoa học 3A" : "Chưa tham gia lớp")) : SUBJECTS.map((s) => s.name).join(", ");
    renderAvatar();
  }
  fillForm();
  $("#pf-dob").max = new Date().toISOString().slice(0, 10);

  const plan = PLANS.find((p) => p.id === ACCOUNT.plan);
  $("#pf-plan-text").textContent =
    `Gói ${plan.name}${ACCOUNT.plan === "pro" ? ` · gia hạn ${fmtDate(ACCOUNT.planRenewal)}` : ""}. Gia hạn tài khoản, quản lí phương thức thanh toán và lịch sử giao dịch.`;

  const announce = () => {
    const { name, email, phone, school } = profile;
    if (!student) Object.assign(ACCOUNT, {
      name,
      email,
      phone,
      school,
      initials: initialsOf(name),
    });
    document.dispatchEvent(
      new CustomEvent("learnova:profile-changed", { detail: { ...profile } }),
    );
  };

  /* =========================================================
     TK08 – Đổi ảnh đại diện: chọn tệp → xem trước → lưu
     ========================================================= */
  const fileInput = $("#pf-file");
  const btnChange = $("#pf-photo");
  const btnSave = $("#pf-photo-save");
  const btnCancel = $("#pf-photo-cancel");
  const btnRemove = $("#pf-photo-remove");
  const photoErr = $("#pf-photo-error");
  let pendingAvatar = null;

  function photoError(msg) {
    photoErr.textContent = msg || "";
    photoErr.hidden = !msg;
  }
  function syncPhotoButtons() {
    const pending = !!pendingAvatar;
    btnChange.hidden = pending;
    btnSave.hidden = !pending;
    btnCancel.hidden = !pending;
    btnRemove.hidden = pending || !profile.avatar;
  }
  syncPhotoButtons();

  btnChange.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    fileInput.value = ""; // cho phép chọn lại cùng một tệp
    if (!file) return;
    photoError("");
    if (!PHOTO_TYPES.includes(file.type))
      return photoError("Chỉ chấp nhận ảnh JPG hoặc PNG.");
    if (file.size > MAX_PHOTO_BYTES)
      return photoError("Ảnh vượt quá 5MB. Hãy chọn ảnh nhỏ hơn.");
    try {
      pendingAvatar = await toAvatarDataUrl(file);
    } catch {
      pendingAvatar = null;
      return photoError("Không đọc được ảnh này. Hãy thử tệp khác.");
    }
    renderAvatar(pendingAvatar, true);
    syncPhotoButtons();
    btnSave.focus();
  });
  btnCancel.addEventListener("click", () => {
    pendingAvatar = null;
    photoError("");
    renderAvatar();
    syncPhotoButtons();
  });
  btnSave.addEventListener("click", () => {
    if (!pendingAvatar) return;
    const next = { ...profile, avatar: pendingAvatar };
    if (!store.write(profileKey(), next))
      return photoError(
        "Không thể lưu ảnh (bộ nhớ trình duyệt đầy hoặc bị chặn).",
      );
    profile.avatar = pendingAvatar;
    pendingAvatar = null;
    renderAvatar();
    syncPhotoButtons();
    announce();
    toast("Đã cập nhật ảnh đại diện");
  });
  btnRemove.addEventListener("click", () => {
    const next = { ...profile, avatar: "" };
    if (!store.write(profileKey(), next))
      return photoError("Không thể lưu thay đổi.");
    profile.avatar = "";
    renderAvatar();
    syncPhotoButtons();
    announce();
    toast("Đã xóa ảnh đại diện");
  });

  /* =========================================================
     TK07 – Lưu thông tin cá nhân + đổi mật khẩu (đối chiếu cục bộ)
     ========================================================= */
  const err = $("#pf-error");
  const showError = (msg, field) => {
    err.textContent = msg;
    err.hidden = false;
    field?.focus();
  };

  $("#pf-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    err.hidden = true;

    const f = {
      name: $("#pf-name").value.trim(),
      dob: $("#pf-dob").value,
      phone: $("#pf-phone").value.trim(),
      email: $("#pf-email").value.trim(),
      school: $("#pf-school").value.trim(),
      addr: $("#pf-addr").value.trim(),
    };
    const oldPw = $("#pf-old").value;
    const newPw = $("#pf-new").value;

    // 1) Kiểm tra thông tin hồ sơ
    if (!f.name) return showError("Vui lòng nhập họ và tên.", $("#pf-name"));
    if (!student && !f.phone)
      return showError("Vui lòng nhập số điện thoại.", $("#pf-phone"));
    if (f.phone && !/^\+?\d{9,12}$/.test(f.phone.replace(/[\s.\-()]/g, "")))
      return showError(
        "Số điện thoại không hợp lệ (9–12 chữ số).",
        $("#pf-phone"),
      );
    if (!f.email) return showError("Vui lòng nhập email.", $("#pf-email"));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email))
      return showError("Email không hợp lệ.", $("#pf-email"));
    if (
      f.dob &&
      (f.dob > new Date().toISOString().slice(0, 10) || f.dob < "1900-01-01")
    )
      return showError("Ngày sinh không hợp lệ.", $("#pf-dob"));

    // 2) Kiểm tra mật khẩu (chỉ khi người dùng nhập vào ô mật khẩu)
    const changingPassword = !!(oldPw || newPw);
    if (student) f.email = student.email;
    if (student && changingPassword) {
      if (!/\p{L}/u.test(newPw) || !/[0-9]/.test(newPw) || !/[^\p{L}\p{N}\s]/u.test(newPw))
        return showError("Mật khẩu mới cần ít nhất 8 ký tự, gồm chữ, số và ký tự đặc biệt.", $("#pf-new"));
      const confirmation = $("#pf-confirm");
      if (confirmation && confirmation.value !== newPw)
        return showError("Xác nhận mật khẩu mới chưa khớp.", confirmation);
    }
    if (changingPassword) {
      if (!oldPw)
        return showError("Nhập mật khẩu cũ để đổi mật khẩu mới.", $("#pf-old"));
      if (!newPw) return showError("Nhập mật khẩu mới.", $("#pf-new"));
      if (newPw.length < MIN_PASSWORD)
        return showError(
          `Mật khẩu mới cần ít nhất ${MIN_PASSWORD} ký tự.`,
          $("#pf-new"),
        );
    }

    // 3) Đổi mật khẩu trước: nếu sai mật khẩu cũ thì không lưu gì cả
    if (changingPassword) {
      const result = await changePassword(oldPw, newPw);
      if (!result.ok)
        return showError(result.message, $(`#pf-${result.field}`));
      $("#pf-old").value = "";
      $("#pf-new").value = "";
      if (student && $("#pf-confirm")) $("#pf-confirm").value = "";
    }

    // 4) Lưu hồ sơ
    const next = { ...profile, ...f };
    if (!store.write(profileKey(), next))
      return showError(
        "Không thể lưu: bộ nhớ trình duyệt đầy hoặc đang bị chặn.",
      );
    Object.assign(profile, f);
    $("#pf-title").textContent = profile.name;
    renderAvatar(pendingAvatar ?? profile.avatar, !!pendingAvatar);
    announce();
    toast(
      changingPassword
        ? "Đã lưu thông tin và đổi mật khẩu thành công"
        : "Đã lưu thông tin",
    );
  });

  /* =========================================================
     TK08 – Thiết bị: đăng xuất từng thiết bị
     ========================================================= */
  const deviceId = (d, i) => String(d.id ?? i);
  const signedOut = store.read(DEVICES_KEY, {});
  const devicesEl = $("#pf-devices");

  function renderDevices() {
    devicesEl.innerHTML = DEVICES.map((d, i) => {
      const out = !d.active || signedOut[deviceId(d, i)];
      return `<li>
        <div><strong>${esc(d.name)}</strong><small>${esc(d.place)} · ${esc(d.when)}</small></div>
        <div class="pf-dev-act">
          <span class="badge ${out ? "badge-neutral" : ""}">${out ? "Đã đăng xuất" : "Đang hoạt động"}</span>
          ${out ? "" : `<button type="button" class="btn btn-sm" data-logout="${i}" aria-label="Đăng xuất thiết bị ${esc(d.name)}">Đăng xuất thiết bị</button>`}
        </div>
      </li>`;
    }).join("");
  }
  renderDevices();

  devicesEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-logout]");
    if (!btn) return;
    const i = Number(btn.dataset.logout);
    const d = DEVICES[i];
    if (!d) return;
    signedOut[deviceId(d, i)] = new Date().toISOString();
    if (!store.write(DEVICES_KEY, signedOut))
      return toast("Không thể lưu thay đổi");
    // Phần tử đầu là thiết bị đang dùng: đăng xuất thì kết thúc phiên.
    if (i === 0) {
      delete signedOut[deviceId(d, i)]; // lần đăng nhập sau lại là phiên mới
      store.write(DEVICES_KEY, signedOut);
      signOut();
      return window.location.replace(loginPage);
    }
    renderDevices();
    toast(`Đã đăng xuất thiết bị ${d.name}`);
  });

  /* =========================================================
     TK08 – Xóa tài khoản: hộp xác nhận, gõ lại chữ XOA
     ========================================================= */
  const dlg = $("#pf-del-dialog");
  const delInput = $("#pf-del-input");
  const delOk = $("#pf-del-ok");
  const confirmed = () => delInput.value.trim() === "XOA";

  $("#pf-delete").addEventListener("click", () => {
    delInput.value = "";
    delOk.disabled = true;
    dlg.showModal();
    delInput.focus();
  });
  delInput.addEventListener("input", () => {
    delOk.disabled = !confirmed();
  });
  delInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (confirmed()) delOk.click();
    }
  });
  [$("#pf-del-x"), $("#pf-del-cancel")].forEach((b) =>
    b.addEventListener("click", () => dlg.close()),
  );
  dlg.addEventListener("close", () => {
    delInput.value = "";
    delOk.disabled = true;
  });

  delOk.addEventListener("click", () => {
    if (!confirmed()) return;
    if (!deleteCurrentAccount())
      return toast("Không thể xóa: trình duyệt đang chặn bộ nhớ cục bộ.");
    dlg.close();
    window.location.replace(loginPage);
  });
}
