/* Luồng đăng nhập minh họa cho bản frontend tĩnh, không phải xác thực máy chủ.
   Không lưu mật khẩu trong phiên hoặc đưa thông tin đăng nhập lên URL. */
export const DEMO_TEACHER = Object.freeze({
  email: "thulan@learnova.vn",
  username: "giaovien",
  password: "Learnova123!",
});
export const DEMO_STUDENT = Object.freeze({
  name: "Nguyễn Minh Anh",
  email: "hocsinh@learnova.vn",
  username: "hocsinh",
  password: "Learnova123!",
});

const SESSION_KEY = "learnova.auth.v1";
const ACCOUNTS_KEY = "learnova.accounts.v1";
const PASSWORD_ITERATIONS = 120000;
const DEMO_CREDENTIAL_KEY = "learnova.demoPassword.v1"; // mật khẩu tài khoản mẫu sau khi đổi
export const TEACHER_HOME = new URL(
  "../../index.html#/overview",
  import.meta.url,
).href;
export const STUDENT_HOME = new URL("../../student/index.html#/overview", import.meta.url).href;
export const LOGIN_PAGE = new URL("../../login/login.html", import.meta.url)
  .href;

function readAccounts() {
  const raw = localStorage.getItem(ACCOUNTS_KEY);
  if (raw === null) return [];
  const accounts = JSON.parse(raw);
  if (
    !Array.isArray(accounts) ||
    accounts.some(
      (account) =>
        !account ||
        !["teacher", "student"].includes(account.role) ||
        typeof account.name !== "string" ||
        typeof account.email !== "string" ||
        !/^[a-f0-9]{32}$/.test(account.salt) ||
        !/^[a-f0-9]{64}$/.test(account.passwordHash) ||
        account.iterations !== PASSWORD_ITERATIONS,
    )
  )
    throw new Error("Invalid account storage");
  return accounts;
}

// Tra cứu chính xác email, chỉ trả về danh tính cần cho lời mời lớp học.
export function findStudentByEmail(email) {
  if (!getTeacherSession()) throw new Error("Vui lòng đăng nhập tài khoản giáo viên.");
  const address = String(email ?? "").trim().toLowerCase();
  if (address === DEMO_STUDENT.email) return { name: DEMO_STUDENT.name, email: address };
  const account = readAccounts().find(a => a.role === "student" && a.email === address);
  return account ? { name: account.name, email: account.email } : null;
}

async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bytes = Uint8Array.from(salt.match(/../g), (pair) =>
    parseInt(pair, 16),
  );
  const hash = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: bytes,
      iterations: PASSWORD_ITERATIONS,
      hash: "SHA-256",
    },
    key,
    256,
  );
  return Array.from(new Uint8Array(hash), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

export function registerTeacher(values) {
  if (values.role && values.role !== "teacher")
    return Promise.resolve({ ok: false, message: "Vai trò không hợp lệ.", field: "role" });
  return registerAccount({ ...values, role: "teacher" });
}

export async function registerAccount({
  name,
  email,
  password,
  confirmPassword,
  role = "teacher",
}) {
  const fail = (message, field) => ({ ok: false, message, field });
  if (!["teacher", "student"].includes(role))
    return fail(
      "Vai trò không hợp lệ.",
      "role",
    );
  const fullName = String(name ?? "")
    .trim()
    .replace(/\s+/g, " ");
  const address = String(email ?? "")
    .trim()
    .toLowerCase();
  if (fullName.length < 2 || fullName.length > 80)
    return fail("Họ và tên cần từ 2 đến 80 ký tự.", "fullName");
  if (address.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address))
    return fail("Vui lòng nhập email hợp lệ.", "email");
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 128 ||
    !/\p{L}/u.test(password) ||
    !/[0-9]/.test(password) ||
    !/[^\p{L}\p{N}\s]/u.test(password)
  )
    return fail("Mật khẩu cần từ 8 đến 128 ký tự, gồm chữ, số và ký tự đặc biệt.", "password");
  if (password !== confirmPassword)
    return fail("Mật khẩu xác nhận chưa khớp.", "confirmPassword");

  const duplicate = (accounts) =>
    address === DEMO_TEACHER.email ||
    address === DEMO_STUDENT.email ||
    accounts.some((account) => account.email === address);
  try {
    if (duplicate(readAccounts()))
      return fail(
        "Email này đã được đăng ký. Bạn hãy đăng nhập hoặc dùng email khác.",
        "email",
      );
  } catch {
    return fail(
      "Không đọc được tài khoản đã lưu. Hãy cho phép trình duyệt lưu dữ liệu của trang rồi thử lại.",
    );
  }
  if (!globalThis.crypto?.subtle)
    return fail(
      "Hãy mở trang bằng Live Server tại localhost hoặc HTTPS để tạo tài khoản.",
    );

  try {
    const salt = Array.from(
      crypto.getRandomValues(new Uint8Array(16)),
      (byte) => byte.toString(16).padStart(2, "0"),
    ).join("");
    const passwordHash = await hashPassword(password, salt);
    // Đọc lại sau tác vụ băm để không ghi đè đăng ký vừa hoàn tất trong cùng trình duyệt.
    const accounts = readAccounts();
    if (duplicate(accounts))
      return fail(
        "Email này đã được đăng ký. Bạn hãy đăng nhập hoặc dùng email khác.",
        "email",
      );
    accounts.push({
      role,
      name: fullName,
      email: address,
      salt,
      passwordHash,
      iterations: PASSWORD_ITERATIONS,
    });
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    return { ok: true, email: address };
  } catch {
    return fail(
      "Không lưu được tài khoản. Hãy cho phép trình duyệt lưu dữ liệu của trang rồi thử lại.",
    );
  }
}

const randomSalt = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");

async function demoPasswordMatches(password, role = "teacher") {
  const student = role === "student";
  const saved = JSON.parse(
    globalThis.localStorage.getItem(student ? `${DEMO_CREDENTIAL_KEY}:student` : DEMO_CREDENTIAL_KEY) || "null",
  );
  if (!saved) return password === (student ? DEMO_STUDENT.password : DEMO_TEACHER.password);
  return (await hashPassword(password, saved.salt)) === saved.hash;
}

/* Hồ sơ lưu riêng theo tài khoản đang đăng nhập. */
export function profileKey() {
  const session = getTeacherSession() || getStudentSession();
  if (session?.role === "student") return `learnova.profile:student:${session.email}`;
  return !session || session.isDemo
    ? "learnova.profile"
    : `learnova.profile:${session.email}`;
}
export function readProfile() {
  try {
    return JSON.parse(localStorage.getItem(profileKey()) || "null") || {};
  } catch {
    return {};
  }
}

/* Đối chiếu mật khẩu cũ rồi lưu mật khẩu mới (dạng băm) để lần đăng nhập sau dùng được. */
export async function changePassword(oldPassword, newPassword) {
  const fail = (message, field = "old") => ({ ok: false, message, field });
  const session = getTeacherSession() || getStudentSession();
  if (!session) return fail("Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.");
  if (!globalThis.crypto?.subtle)
    return fail("Hãy mở trang tại localhost hoặc HTTPS để đổi mật khẩu.");
  if (newPassword.length < 8 || newPassword.length > 128 || !newPassword.trim())
    return fail("Mật khẩu mới cần từ 8 đến 128 ký tự.", "new");
  try {
    const account = session.isDemo
      ? null
      : readAccounts().find((item) => item.email === session.email);
    const matches = session.isDemo
      ? await demoPasswordMatches(oldPassword, session.role)
      : (await hashPassword(oldPassword, account.salt)) ===
        account.passwordHash;
    if (!matches) return fail("Mật khẩu cũ không đúng.");
    if (oldPassword === newPassword)
      return fail("Mật khẩu mới phải khác mật khẩu cũ.", "new");
    const salt = randomSalt(),
      hash = await hashPassword(newPassword, salt);
    if (session.isDemo)
      localStorage.setItem(session.role === "student" ? `${DEMO_CREDENTIAL_KEY}:student` : DEMO_CREDENTIAL_KEY, JSON.stringify({ salt, hash }));
    else {
      const accounts = readAccounts();
      Object.assign(
        accounts.find((item) => item.email === session.email),
        { salt, passwordHash: hash },
      );
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    }
    return { ok: true };
  } catch {
    return fail(
      "Không lưu được mật khẩu mới. Hãy cho phép trình duyệt lưu dữ liệu rồi thử lại.",
      "new",
    );
  }
}

/* Xóa tài khoản hiện tại và dữ liệu Learnova trên trình duyệt, giữ các tài khoản khác. */
export function deleteCurrentAccount() {
  const session = getTeacherSession() || getStudentSession();
  if (!session) return false;
  if (session.role === "student") {
    try {
      const ownProfile = profileKey();
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(readAccounts().filter((item) => item.email !== session.email)));
      localStorage.removeItem(ownProfile);
      localStorage.removeItem(`learnova.settings:student:${session.email}`);
      localStorage.removeItem(`learnova.readNotifications:student:${session.email}`);
      localStorage.removeItem(`learnova.devices:student:${session.email}`);
      localStorage.removeItem(`learnova.overview:student:${session.email}`);
      if (session.isDemo) localStorage.removeItem(`${DEMO_CREDENTIAL_KEY}:student`);
      signOut();
      return true;
    } catch { return false; }
  }
  try {
    const others = readAccounts().filter(
      (item) => item.email !== session.email,
    );
    const ownProfile = profileKey();
    for (const key of Object.keys({ ...localStorage })) {
      if (key.includes(":student:") || key === `${DEMO_CREDENTIAL_KEY}:student`) continue;
      const otherProfile =
        key.startsWith("learnova.profile") && key !== ownProfile;
      const otherCredential = key === DEMO_CREDENTIAL_KEY && !session.isDemo;
      if (
        /^learnova[._]/.test(key) &&
        key !== ACCOUNTS_KEY &&
        !otherProfile &&
        !otherCredential
      )
        localStorage.removeItem(key);
    }
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(others));
    for (const key of Object.keys({ ...sessionStorage }))
      if (key.startsWith("learnova.")) sessionStorage.removeItem(key);
    signOut();
    return true;
  } catch {
    return false;
  }
}

function getSession(role) {
  for (const name of ["sessionStorage", "localStorage"]) {
    try {
      const session = JSON.parse(
        globalThis[name].getItem(SESSION_KEY) || "null",
      );
      if (session?.role !== role) continue;
      if (role === "teacher" && session.email === DEMO_TEACHER.email)
        return { ...session, isDemo: true };
      if (role === "student" && session.email === DEMO_STUDENT.email)
        return { role, email: DEMO_STUDENT.email, name: DEMO_STUDENT.name, isDemo: true };
      const account = readAccounts().find(
        (account) => account.email === session.email && account.role === role,
      );
      if (account)
        return {
          role,
          email: account.email,
          name: account.name,
          isDemo: false,
        };
    } catch {
      /* Trình duyệt chặn lưu trữ hoặc dữ liệu phiên bị hỏng. */
    }
  }
  return null;
}

export function getTeacherSession() { return getSession("teacher"); }
export function getStudentSession() { return getSession("student"); }

export async function signIn({
  username,
  password,
  role = "teacher",
  remember = false,
}) {
  if (!["teacher", "student"].includes(role)) {
    return {
      ok: false,
      message:
        "Vai trò không hợp lệ.",
    };
  }
  const account = String(username ?? "")
    .trim()
    .toLowerCase();
  let authenticated = false;
  let email = DEMO_TEACHER.email;
  if (role === "teacher" && [DEMO_TEACHER.email, DEMO_TEACHER.username].includes(account)) {
    try {
      authenticated = await demoPasswordMatches(password);
    } catch {
      return {
        ok: false,
        message:
          "Không đọc được tài khoản đã lưu. Hãy cho phép trình duyệt lưu dữ liệu của trang rồi thử lại.",
      };
    }
  } else if (role === "student" && [DEMO_STUDENT.email, DEMO_STUDENT.username].includes(account)) {
    try {
      const saved = JSON.parse(localStorage.getItem(`${DEMO_CREDENTIAL_KEY}:student`) || "null");
      authenticated = saved ? await hashPassword(password, saved.salt) === saved.hash : password === DEMO_STUDENT.password;
    } catch { authenticated = false; }
    email = DEMO_STUDENT.email;
  } else {
    try {
      const registered = readAccounts().find((item) => item.email === account && item.role === role);
      if (
        registered &&
        typeof password === "string" &&
        password.length <= 128
      ) {
        authenticated =
          (await hashPassword(password, registered.salt)) ===
          registered.passwordHash;
        email = registered.email;
      }
    } catch {
      return {
        ok: false,
        message:
          "Không đọc được tài khoản đã lưu. Hãy dùng cùng trình duyệt đã đăng ký và thử lại.",
      };
    }
  }
  if (!authenticated) {
    return {
      ok: false,
      message:
        "Email, tên đăng nhập hoặc mật khẩu chưa đúng. Vui lòng thử lại.",
    };
  }
  const session = { role, email };
  try {
    const target = remember ? localStorage : sessionStorage;
    const other = remember ? sessionStorage : localStorage;
    other.removeItem(SESSION_KEY);
    target.setItem(SESSION_KEY, JSON.stringify(session));
    return { ok: true, redirect: role === "student" ? STUDENT_HOME : TEACHER_HOME };
  } catch {
    return {
      ok: false,
      message:
        "Không lưu được phiên đăng nhập. Hãy cho phép trình duyệt lưu dữ liệu của trang rồi thử lại.",
    };
  }
}

export function signOut() {
  for (const name of ["sessionStorage", "localStorage"]) {
    try {
      globalThis[name].removeItem(SESSION_KEY);
    } catch {
      /* Có thể lưu trữ bị chặn. */
    }
  }
}
