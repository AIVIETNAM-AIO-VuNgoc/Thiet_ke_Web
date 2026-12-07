import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { DEMO_TEACHER, DEMO_STUDENT, signIn, signOut, getTeacherSession, getStudentSession, registerTeacher, registerAccount, STUDENT_HOME, profileKey, changePassword, deleteCurrentAccount } from "../assets/js/auth.js";

function storage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
    clear: () => values.clear(),
    values,
  };
}

beforeEach(() => {
  globalThis.localStorage = storage();
  globalThis.sessionStorage = storage();
});

const credentials = (overrides = {}) => ({ username: DEMO_TEACHER.email, password: DEMO_TEACHER.password, role: "teacher", ...overrides });

test("Hồ sơ và mật khẩu học sinh mẫu tách riêng giáo viên", async () => {
  await signIn({ username: DEMO_STUDENT.email, password: DEMO_STUDENT.password, role: "student" });
  assert.match(profileKey(), /:student:/);
  assert.equal((await changePassword("wrong", "Changed123!")).ok, false);
  assert.equal((await changePassword(DEMO_STUDENT.password, "Changed123!")).ok, true);
  signOut();
  assert.equal((await signIn({ username: DEMO_STUDENT.email, password: DEMO_STUDENT.password, role: "student" })).ok, false);
  assert.equal((await signIn({ username: DEMO_STUDENT.email, password: "Changed123!", role: "student" })).ok, true);
  assert.equal((await signIn(credentials())).ok, true);
  assert.equal(profileKey(), "learnova.profile");
});

test("Xóa học sinh giữ tài khoản và hồ sơ giáo viên", async () => {
  const values = { name: "Student", email: "delete@example.com", password: "Password123!", confirmPassword: "Password123!", role: "student" };
  await registerAccount(values);
  await signIn({ username: values.email, password: values.password, role: "student" });
  localStorage.setItem("learnova.profile", JSON.stringify({ name: "Teacher" }));
  localStorage.setItem(profileKey(), JSON.stringify({ name: "Student" }));
  assert.equal(deleteCurrentAccount(), true);
  assert.equal(getStudentSession(), null);
  assert.equal(JSON.parse(localStorage.getItem("learnova.profile")).name, "Teacher");
  assert.equal((await signIn({ username: values.email, password: values.password, role: "student" })).ok, false);
  assert.equal((await signIn(credentials())).ok, true);
});

test("Học sinh dùng thử đăng nhập bằng email hoặc tên, ghi nhớ và đăng xuất", async () => {
  for (const username of [" HOCSINH@LEARNOVA.VN ", DEMO_STUDENT.username]) {
    const result = await signIn({ username, password: DEMO_STUDENT.password, role: "student", remember: true });
    assert.equal(result.redirect, STUDENT_HOME);
    assert.equal(getStudentSession().name, DEMO_STUDENT.name);
    assert.equal(getStudentSession().isDemo, true);
    assert.equal(getTeacherSession(), null);
    assert(![...localStorage.values.values()].join("").includes(DEMO_STUDENT.password));
    signOut();
    assert.equal(getStudentSession(), null);
  }
});

test("Chặn sai mật khẩu, sai vai trò và đăng ký trùng email học sinh mẫu", async () => {
  for (const fields of [{ password: "wrong" }, { role: "teacher" }]) {
    assert.equal((await signIn({ username: DEMO_STUDENT.email, password: DEMO_STUDENT.password, role: "student", ...fields })).ok, false);
    assert.equal(getStudentSession(), null);
  }
  assert.equal((await registerAccount({ name: "Test Student", email: DEMO_STUDENT.email, password: "Password123!", confirmPassword: "Password123!", role: "student" })).field, "email");
});

test("Giáo viên đăng nhập đúng mở Tổng quan, không lưu mật khẩu", async () => {
  const result = await signIn(credentials());
  assert.equal(result.ok, true);
  const target = new URL(result.redirect);
  assert.equal(target.hash, "#/overview");
  assert(target.pathname.endsWith("/index.html"));
  assert.equal(getTeacherSession().role, "teacher");
  assert.equal(localStorage.values.size, 0);
  const stored = [...sessionStorage.values.values()].join("");
  assert(!stored.includes(DEMO_TEACHER.password));
  assert(!stored.includes('"password"'));
});

test("Cho phép email có chữ hoa hoặc tên đăng nhập với khoảng trắng ngoài", async () => {
  assert.equal((await signIn(credentials({ username: " THULAN@LEARNOVA.VN " }))).ok, true);
  signOut();
  assert.equal((await signIn(credentials({ username: " giaovien " }))).ok, true);
});

test("Sai tài khoản hoặc mật khẩu không tạo phiên", async () => {
  for (const fields of [{ username: "unknown" }, { password: "wrong" }, { password: DEMO_TEACHER.password + " " }, { username: "", password: "" }]) {
    assert.equal((await signIn(credentials(fields))).ok, false);
    assert.equal(getTeacherSession(), null);
  }
});

test("Học sinh và vai trò chưa hỗ trợ không được vào tài khoản giáo viên", async () => {
  for (const role of ["student", "parent", "admin"]) {
    assert.equal((await signIn(credentials({ role }))).ok, false);
    assert.equal(getTeacherSession(), null);
  }
});

test("Ghi nhớ phiên và chuyển sang phiên tạm thời không để lại phiên cũ", async () => {
  await signIn(credentials({ remember: true }));
  assert.equal(localStorage.values.size, 1);
  assert.equal(sessionStorage.values.size, 0);
  assert.equal(getTeacherSession().email, DEMO_TEACHER.email);
  await signIn(credentials({ remember: false }));
  assert.equal(localStorage.values.size, 0);
  assert.equal(sessionStorage.values.size, 1);
  await signIn(credentials({ remember: true }));
  assert.equal(localStorage.values.size, 1);
  assert.equal(sessionStorage.values.size, 0);
  signOut();
  assert.equal(localStorage.values.size + sessionStorage.values.size, 0);
  assert.equal(getTeacherSession(), null);
});

test("Phiên hỏng hoặc sai vai trò không được nhận là giáo viên", async () => {
  await signIn(credentials());
  const key = [...sessionStorage.values.keys()][0];
  for (const value of ["{broken", "null", JSON.stringify({ role: "student", email: DEMO_TEACHER.email }), JSON.stringify({ role: "teacher", email: "other@example.com" })]) {
    sessionStorage.setItem(key, value);
    assert.equal(getTeacherSession(), null);
  }
});

test("Lưu trữ bị chặn trả lỗi thay vì báo đăng nhập thành công", async () => {
  sessionStorage.setItem = () => { throw new Error("blocked"); };
  const result = await signIn(credentials());
  assert.equal(result.ok, false);
  assert.match(result.message, /Không lưu được phiên/);
  assert.equal(getTeacherSession(), null);
});

const registration = (overrides = {}) => ({ name: "Trần Minh Anh", email: "minhanh@example.com", password: "Matkhau123!", confirmPassword: "Matkhau123!", role: "teacher", ...overrides });

test("Đăng ký cả hai vai trò yêu cầu đủ chữ, số, ký tự đặc biệt và tối thiểu 8 ký tự", async () => {
  for (const role of ["teacher", "student"]) {
    for (const password of ["Ab12!xy", "12345678!", "abcdefgh!", "Abcdef12", "Abcdef1 "]) {
      const result = await registerAccount(registration({ role, password, confirmPassword: password }));
      assert.equal(result.ok, false, `${role}: ${password}`);
      assert.equal(result.field, "password");
    }
    const password = "Abcdef1!";
    assert.equal((await registerAccount(registration({ role, email: `${role}@example.com`, password, confirmPassword: password }))).ok, true);
  }
});

test("Tạo giáo viên, chuẩn hóa họ tên/email, đăng nhập lại và giữ tài khoản sau đăng xuất", async () => {
  const created = await registerTeacher(registration({ name: "  Trần   Minh Anh ", email: " MINHANH@EXAMPLE.COM " }));
  assert.equal(created.ok, true);
  assert.equal(created.email, "minhanh@example.com");
  assert.equal(getTeacherSession(), null);
  const login = await signIn({ username: " MINHANH@EXAMPLE.COM ", password: "Matkhau123!", remember: true });
  assert.equal(login.ok, true);
  assert.equal(new URL(login.redirect).hash, "#/overview");
  assert.deepEqual(getTeacherSession(), { role: "teacher", email: "minhanh@example.com", name: "Trần Minh Anh", isDemo: false });
  const stored = [...localStorage.values.values(), ...sessionStorage.values.values()].join("");
  assert(!stored.includes("Matkhau123!"));
  signOut();
  assert.equal(getTeacherSession(), null);
  assert.equal((await signIn({ username: created.email, password: "wrong-password" })).ok, false);
  assert.equal((await signIn({ username: created.email, password: "Matkhau123!" })).ok, true);
});

test("Cùng mật khẩu được băm với salt khác nhau cho từng tài khoản", async () => {
  await registerTeacher(registration());
  await registerTeacher(registration({ email: "teacher2@example.com" }));
  const accounts = JSON.parse([...localStorage.values.values()][0]);
  assert.equal(accounts.length, 2);
  assert.notEqual(accounts[0].salt, accounts[1].salt);
  assert.notEqual(accounts[0].passwordHash, accounts[1].passwordHash);
  assert.equal(accounts[0].password, undefined);
  assert.equal(accounts[1].password, undefined);
});

test("Chặn email trùng không phân biệt hoa/thường và email tài khoản mẫu", async () => {
  assert.equal((await registerTeacher(registration())).ok, true);
  const before = [...localStorage.values.values()];
  assert.equal((await registerTeacher(registration({ email: " MINHANH@EXAMPLE.COM " }))).field, "email");
  assert.equal((await registerTeacher(registration({ email: DEMO_TEACHER.email }))).field, "email");
  assert.deepEqual([...localStorage.values.values()], before);
});

test("Đăng ký chặn trường thiếu, email sai, mật khẩu yếu và xác nhận không khớp", async () => {
  for (const fields of [{ name: " " }, { name: "A" }, { name: "A".repeat(81) }, { email: "sai-email" }, { password: "short", confirmPassword: "short" },
    { password: "        ", confirmPassword: "        " }, { password: "A".repeat(129), confirmPassword: "A".repeat(129) }, { confirmPassword: "khong-khop" }]) {
    assert.equal((await registerTeacher(registration(fields))).ok, false);
    assert.equal(localStorage.values.size, 0);
  }
});

test("Hàm đăng ký riêng cho giáo viên không tạo tài khoản thuộc vai trò khác", async () => {
  for (const role of ["student", "parent", "admin"]) {
    assert.equal((await registerTeacher(registration({ role }))).ok, false);
  }
  assert.equal(localStorage.values.size, 0);
});

test("Lưu tài khoản thất bại không báo thành công và không đăng nhập được tài khoản dở dang", async () => {
  localStorage.setItem = () => { throw new Error("quota"); };
  assert.equal((await registerTeacher(registration())).ok, false);
  assert.equal((await signIn({ username: "minhanh@example.com", password: "Matkhau123!" })).ok, false);
  assert.equal(getTeacherSession(), null);
});

test("Kho tài khoản hỏng không bị ghi đè khi đăng ký", async () => {
  await registerTeacher(registration());
  const key = [...localStorage.values.keys()][0];
  localStorage.setItem(key, "{broken");
  assert.equal((await registerTeacher(registration({ email: "teacher2@example.com" }))).ok, false);
  assert.equal(localStorage.getItem(key), "{broken");
});

test("Hai đăng ký email giống nhau chạy cùng lúc chỉ tạo một tài khoản", async () => {
  const results = await Promise.all([registerTeacher(registration()), registerTeacher(registration())]);
  assert.equal(results.filter((result) => result.ok).length, 1);
  const accounts = JSON.parse([...localStorage.values.values()][0]);
  assert.equal(accounts.length, 1);
});

test("Học sinh đăng ký, đăng nhập vào khu vực riêng, ghi nhớ và đăng xuất", async () => {
  const created = await registerAccount(registration({ role: "student" }));
  assert.equal(created.ok, true);
  assert.equal(getStudentSession(), null);
  const result = await signIn({ username: " MINHANH@EXAMPLE.COM ", password: "Matkhau123!", role: "student", remember: true });
  assert.equal(result.redirect, STUDENT_HOME);
  assert(new URL(result.redirect).pathname.endsWith("/student/index.html"));
  assert.deepEqual(getStudentSession(), { role: "student", email: created.email, name: "Trần Minh Anh", isDemo: false });
  assert.equal(getTeacherSession(), null);
  assert.equal(sessionStorage.values.size, 0);
  assert(![...localStorage.values.values()].join("").includes("Matkhau123!"));
  signOut();
  assert.equal(getStudentSession(), null);
  assert.equal((await signIn({ username: created.email, password: "Matkhau123!", role: "student" })).ok, true);
  assert.equal(sessionStorage.values.size, 1);
});

test("Tách vai trò đăng nhập và không chấp nhận phiên giả mạo đổi vai trò", async () => {
  await registerAccount(registration({ role: "student" }));
  await registerTeacher(registration({ email: "teacher@example.com" }));
  for (const [username, role] of [["minhanh@example.com", "teacher"], ["teacher@example.com", "student"]]) {
    assert.equal((await signIn({ username, password: "Matkhau123!", role })).ok, false);
  }
  sessionStorage.setItem("learnova.auth.v1", JSON.stringify({ role: "teacher", email: "minhanh@example.com" }));
  assert.equal(getTeacherSession(), null);
  sessionStorage.setItem("learnova.auth.v1", JSON.stringify({ role: "student", email: "teacher@example.com" }));
  assert.equal(getStudentSession(), null);
  assert.equal((await signIn({ username: "teacher@example.com", password: "Matkhau123!" })).ok, true);
  assert.equal(getTeacherSession().role, "teacher");
  assert.equal(getStudentSession(), null);
});

test("Đăng ký học sinh kiểm tra thông tin, email trùng và vai trò không hợp lệ", async () => {
  for (const fields of [{ name: "" }, { email: "invalid" }, { confirmPassword: "different" }, { role: "parent" }]) {
    assert.equal((await registerAccount(registration({ role: "student", ...fields }))).ok, false);
  }
  await registerTeacher(registration());
  assert.equal((await registerAccount(registration({ role: "student" }))).field, "email");
  assert.equal(getStudentSession(), null);
});
