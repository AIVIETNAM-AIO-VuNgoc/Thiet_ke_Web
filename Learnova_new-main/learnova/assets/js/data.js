/* ============================================================
   LEARNOVA – CƠ SỞ DỮ LIỆU MINH HỌA DUY NHẤT (tiểu học, lớp 1–5)
   Mọi trang đều đọc dữ liệu từ file này, không trang nào tự giữ
   số liệu riêng. Thứ tự: tài khoản → môn học → lớp → học sinh +
   phụ huynh → bài → kết quả (sinh tự động) → hàm thống kê.
   Dữ liệu sinh bằng bộ số ngẫu nhiên cố định nên lần nào mở
   cũng giống nhau. Ngày "hôm nay" của bản demo = DEMO_NOW.
   ============================================================ */

/* ---------- 0. Tiện ích ---------- */
export const DEMO_NOW = new Date(2026, 10, 28, 9, 0, 0); // 28/11/2026 09:00
export const demoNow = () => new Date(DEMO_NOW.getTime() + performance.now());
export const SCHOOL_YEAR_START = "2026-09-05";

const pad = (n, w = 2) => String(n).padStart(w, "0");
export const escapeHTML = (value) =>
  String(value).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
export const toDate = (iso) => new Date(`${iso}T00:00:00`);
export const endOfDay = (iso) => new Date(`${iso}T23:59:59`);
export const toISO = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fmtDate = (iso) => {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
};
export const fmtDateTime = (ms) => {
  const d = new Date(ms);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const fmtScore = (n) =>
  n == null ? "—" : n.toFixed(1).replace(".", ",");
export const fmtMoney = (n) => `${n.toLocaleString("vi-VN")}đ`;
export const pct = (x) => (x == null ? "—" : `${Math.round(x * 100)}%`);
export function ago(ms) {
  const m = Math.max(1, Math.round((DEMO_NOW.getTime() - ms) / 60000));
  if (m < 60) return `${m} phút trước`;
  if (m < 1440) return `${Math.round(m / 60)} giờ trước`;
  return `${Math.round(m / 1440)} ngày trước`;
}

function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(20261128);
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const gauss = () => {
  let u = 0,
    v = 0;
  while (!u) u = rng();
  while (!v) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

export const initialsOf = (name) => {
  const words = String(name).trim().split(/\s+/).filter(Boolean);
  return (
    words
      .slice(-2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "?"
  );
};

/* ---------- 1. Tài khoản giáo viên, gói dịch vụ ---------- */
export const ACCOUNT = {
  name: "Nguyễn Thu Lan",
  initials: "TL",
  role: "Giáo viên Tiểu học",
  email: "thulan@learnova.vn",
  phone: "0912 345 678",
  school: "Trường Tiểu học Minh Họa",
  plan: "pro", // "free" | "pro"  – đổi để thử khóa tính năng gửi phụ huynh
  planRenewal: "2026-12-15",
};
export const PLANS = [
  {
    id: "free",
    name: "Free",
    tagline: "Dành cho giáo viên mới bắt đầu",
    priceMonth: 0,
    priceYear: 0,
    features: [
      ["Tối đa 2 lớp học", true],
      ["Dưới 100 học sinh", true],
      ["Tạo bài tập và bài kiểm tra", true],
      ["Ngân hàng câu hỏi cơ bản", true],
      ["Chấm bài và báo cáo cơ bản", true],
      ["Tự động theo dõi và cảnh báo học sinh cần quan tâm", false],
      ["Phân tích học tập chuyên sâu", false],
      ["Gửi kết quả cho phụ huynh", false],
    ],
  },
  {
    id: "pro",
    name: "Pro",
    tagline: "Dành cho giáo viên phụ trách nhiều lớp",
    badge: "Phổ biến",
    priceMonth: 199000,
    priceYear: 159000,
    features: [
      ["Từ 2 đến 5 lớp học", true],
      ["Dưới 200 học sinh", true],
      ["Mọi tính năng của gói Free", true],
      ["Tự động theo dõi và cảnh báo học sinh có nguy cơ tụt điểm", true],
      ["Phân tích học tập chuyên sâu theo lớp, học sinh, môn học", true],
      ["AI gợi ý câu hỏi và hỗ trợ chấm tự luận (sắp ra mắt)", true],
      ["Gửi kết quả và báo cáo tự động cho phụ huynh", true],
    ],
  },
];
export const TRANSACTIONS = [
  {
    date: "2026-11-15",
    desc: "Gói Pro – 1 tháng",
    amount: 199000,
    status: "Thành công",
  },
  {
    date: "2026-10-15",
    desc: "Gói Pro – 1 tháng",
    amount: 199000,
    status: "Thành công",
  },
];
export const DEVICES = [
  {
    name: "Windows · Chrome",
    place: "Hà Nội, Việt Nam",
    when: "Hôm nay, 08:45",
    active: true,
  },
  {
    name: "iPhone · Safari",
    place: "Hà Nội, Việt Nam",
    when: "26/11/2026, 19:42",
    active: true,
  },
];
export const REPORT_SCHEDULE = {
  label: "Báo cáo tháng 11",
  nextDue: "2026-11-30",
};

/* ---------- 2. Môn học & thang đánh giá ---------- */
export const SUBJECTS = [
  { id: "toan", name: "Toán" },
  { id: "van", name: "Tiếng Việt" },
  { id: "anh", name: "Tiếng Anh" },
];
export const subjectName = (id) =>
  SUBJECTS.find((s) => s.id === id)?.name ?? id;
/* Mức đánh giá theo điểm trung bình (thang 10) – chỉnh ngưỡng theo quy định của trường */
export const RESULT_LEVELS = [
  { id: "tot", label: "Hoàn thành tốt", min: 8.5 },
  { id: "dat", label: "Hoàn thành", min: 5 },
  { id: "chua", label: "Chưa hoàn thành", min: 0 },
];
export const levelOf = (score) =>
  score == null ? null : RESULT_LEVELS.find((l) => score >= l.min);

/* ---------- 3. Lớp học ---------- */
const CLASS_DEFS = [
  { id: "1A", grade: 1, size: 32, bias: 0 },
  { id: "2B", grade: 2, size: 33, bias: 0.02 },
  { id: "3A", grade: 3, size: 34, bias: 0 },
  { id: "4C", grade: 4, size: 31, bias: -0.08 },
  { id: "5A", grade: 5, size: 35, bias: 0.03 },
  { id: "1B", grade: 1, size: 20, bias: 0.01, color: "blue" },
  { id: "2A", grade: 2, size: 20, bias: -0.03, color: "amber" },
  { id: "3B", grade: 3, size: 20, bias: 0.02, color: "rose" },
  {
    id: "4A",
    grade: 4,
    size: 20,
    bias: 0,
    status: "Đã kết thúc",
    color: "blue",
  },
  {
    id: "5B",
    grade: 5,
    size: 20,
    bias: -0.02,
    status: "Lưu trữ",
    color: "amber",
  },
];
export const CLASS_STATUSES = ["Đang hoạt động", "Đã kết thúc", "Lưu trữ"];
export const CLASS_COLORS = {
  green: "Xanh lá",
  blue: "Xanh dương",
  amber: "Vàng",
  rose: "Hồng",
};
export const CLASSES = CLASS_DEFS.map((c) => ({
  ...c,
  name: `Lớp ${c.id}`,
  code: `TH-${c.id}`,
  status: c.status ?? CLASS_STATUSES[0],
  subjects: SUBJECTS.map((s) => s.id),
  year: "2026-2027",
  color: c.color ?? "green",
}));
export const CLASS_BY_ID = Object.fromEntries(CLASSES.map((c) => [c.id, c]));

/* ---------- 4. Học sinh + phụ huynh liên kết ---------- */
export const LINK_LABEL = {
  linked: "Đã liên kết",
  pending: "Chờ xác nhận",
  none: "Chưa liên kết",
};
export const RELATIONS = ["Mẹ", "Bố", "Ông", "Bà", "Người giám hộ"];
const HO = [
  "Nguyễn",
  "Trần",
  "Lê",
  "Phạm",
  "Hoàng",
  "Huỳnh",
  "Phan",
  "Vũ",
  "Võ",
  "Đặng",
  "Bùi",
  "Đỗ",
  "Hồ",
  "Ngô",
  "Dương",
  "Lý",
];
const MID_M = [
  "Gia",
  "Minh",
  "Quốc",
  "Đức",
  "Bảo",
  "Anh",
  "Hoàng",
  "Tuấn",
  "Nhật",
  "Khánh",
  "Hữu",
  "Thành",
];
const FIRST_M = [
  "An",
  "Bảo",
  "Khôi",
  "Minh",
  "Huy",
  "Nam",
  "Phúc",
  "Kiệt",
  "Long",
  "Đạt",
  "Hưng",
  "Quân",
  "Dũng",
  "Hải",
  "Khang",
  "Thịnh",
  "Lâm",
  "Tùng",
];
const MID_F = [
  "Ngọc",
  "Khánh",
  "Bảo",
  "Thu",
  "Phương",
  "Gia",
  "Diệu",
  "Minh",
  "Mai",
  "Thảo",
  "Hà",
  "Yến",
];
const FIRST_F = [
  "An",
  "Anh",
  "Châu",
  "Chi",
  "Diệp",
  "Hân",
  "Khuê",
  "Linh",
  "Mai",
  "My",
  "Nhi",
  "Ngân",
  "Quỳnh",
  "Trang",
  "Vy",
  "Uyên",
  "Thư",
  "Hà",
];
const DAD_MID = ["Văn", "Quang", "Đình", "Hữu", "Minh", "Anh"];
const DAD_FIRST = [
  "Hùng",
  "Dũng",
  "Tuấn",
  "Long",
  "Hải",
  "Nam",
  "Sơn",
  "Thắng",
  "Cường",
  "Hiếu",
  "Phong",
  "Trung",
];
const MOM_MID = ["Thị", "Thu", "Ngọc", "Thanh", "Mai"];
const MOM_FIRST = [
  "Lan",
  "Hương",
  "Hoa",
  "Linh",
  "Thủy",
  "Hạnh",
  "Nga",
  "Phương",
  "Trang",
  "Huệ",
  "Loan",
  "Dung",
];

export const STUDENTS = [];
{
  const used = new Set();
  let seq = 0;
  for (const c of CLASS_DEFS) {
    for (let i = 0; i < c.size; i++) {
      seq++;
      const gender = rng() < 0.5 ? "Nam" : "Nữ",
        m = gender === "Nam";
      let name,
        tries = 0;
      do {
        const mid = pick(m ? MID_M : MID_F),
          first = pick(m ? FIRST_M : FIRST_F);
        name = `${pick(HO)} ${mid === first ? "Gia" : mid} ${first}`;
      } while (used.has(name) && ++tries < 20);
      used.add(name);

      const r = rng();
      const link = r < 0.82 ? "linked" : r < 0.94 ? "pending" : "none";
      const q = rng(),
        relation = q < 0.55 ? "Mẹ" : q < 0.93 ? "Bố" : "Bà";
      const ho = name.split(" ")[0];
      const parentName =
        relation === "Bố"
          ? `${ho} ${pick(DAD_MID)} ${pick(DAD_FIRST)}`
          : relation === "Bà"
            ? `${pick(HO)} Thị ${pick(["Lan", "Hoa", "Cúc", "Mai", "Hạnh"])}`
            : `${pick(HO)} ${pick(MOM_MID)} ${pick(MOM_FIRST)}`;
      const weak = rng() < 0.09; // nhóm học sinh cần hỗ trợ
      STUDENTS.push({
        id: `HS2026${pad(seq, 3)}`,
        name,
        gender,
        classId: c.id,
        dob: `${2026 - (c.grade + 5)}-${pad(1 + Math.floor(rng() * 12))}-${pad(1 + Math.floor(rng() * 28))}`,
        status: i === 11 ? "Tạm khóa" : "Hoạt động",
        joined: SCHOOL_YEAR_START,
        link,
        parent:
          link === "none"
            ? null
            : {
                name: parentName,
                relation,
                phone: `0900 000 ${pad(seq, 3)}`,
                email: `phuhuynh${pad(seq, 3)}@example.com`,
              },
        ability: {
          toan: gauss() * 1.4 - (weak ? 2.8 : 0),
          van: gauss() * 1.4 - (weak ? 2.8 : 0),
          anh: gauss() * 1.5 - (weak ? 2.8 : 0),
        }, // năng lực nền từng môn
        dil: gauss() * 0.08 - (weak ? 0.3 : 0), // mức chăm nộp bài
      });
    }
  }
}
/* Chỉnh sửa thông tin phụ huynh do giáo viên nhập được lưu trong trình duyệt */
const PARENT_KEY = "learnova.parentEdits";
const readEdits = () => {
  try {
    return JSON.parse(localStorage.getItem(PARENT_KEY) || "{}");
  } catch {
    return {};
  }
};
{
  const e = readEdits();
  STUDENTS.forEach((s) => {
    if (e[s.id]) {
      s.parent = e[s.id].parent;
      s.link = e[s.id].link;
    }
  });
}
export function saveParent(studentId, parent, link) {
  const s = STUDENT_BY_ID[studentId];
  if (!s) throw new Error("Học sinh không còn tồn tại.");
  persistClasses(
    CLASSES,
    undefined,
    STUDENTS.map((item) =>
      item.id === studentId ? { ...item, parent, link } : item,
    ),
    "học sinh",
  );
  s.parent = parent;
  s.link = link;
}
export const STUDENT_BY_ID = Object.fromEntries(STUDENTS.map((s) => [s.id, s]));
export const studentsOf = (classId) =>
  STUDENTS.filter((s) => s.classId === classId);
export const parentLinkStats = (list = STUDENTS) => ({
  linked: list.filter((s) => s.link === "linked").length,
  pending: list.filter((s) => s.link === "pending").length,
  none: list.filter((s) => s.link === "none").length,
  total: list.length,
});

/* ---------- 5. Bài tập / kiểm tra ---------- */
/* rate = tỷ lệ nộp mục tiêu, mean = điểm trung bình mục tiêu, grading = auto | manual (giáo viên chấm) */
const A = (id, title, subject, kind, classIds, created, due, extra = {}) => ({
  id,
  title,
  subject,
  kind,
  classIds,
  created,
  due,
  status: "Đã giao",
  grading: "auto",
  rate: 0.8,
  mean: 7.5,
  ...extra,
});
export const ASSIGNMENTS = [
  A(
    "a01",
    "Phép cộng trong phạm vi 10",
    "toan",
    "Bài tập",
    ["1A"],
    "2026-10-30",
    "2026-11-06",
    { rate: 0.88, mean: 8.6 },
  ),
  A(
    "a02",
    "Luyện từ và câu: Từ chỉ sự vật",
    "van",
    "Bài tập",
    ["3A"],
    "2026-10-31",
    "2026-11-07",
    { rate: 0.82, mean: 7.4 },
  ),
  A(
    "a03",
    "Unit 3: My daily routine",
    "anh",
    "Bài tập",
    ["5A"],
    "2026-11-01",
    "2026-11-07",
    { rate: 0.84, mean: 7.8 },
  ),
  A(
    "a04",
    "Kiểm tra 15 phút – Bảng nhân 2 và 5",
    "toan",
    "Bài kiểm tra",
    ["2B"],
    "2026-11-06",
    "2026-11-13",
    { rate: 0.9, mean: 7.9 },
  ),
  A(
    "a05",
    "Luyện đọc: vần an, at, ăn, ât",
    "van",
    "Bài tập",
    ["1A"],
    "2026-11-08",
    "2026-11-12",
    { rate: 0.92, mean: 8.5 },
  ),
  A(
    "a06",
    "Nhân với số có hai chữ số",
    "toan",
    "Bài tập",
    ["4C"],
    "2026-11-09",
    "2026-11-14",
    { rate: 0.84, mean: 6.9 },
  ),
  A(
    "a07",
    "Unit 4: Fruits and colours",
    "anh",
    "Bài tập",
    ["3A"],
    "2026-11-09",
    "2026-11-14",
    { rate: 0.86, mean: 8.0 },
  ),
  A(
    "a08",
    "Tập làm văn: Tả một người thân",
    "van",
    "Bài kiểm tra",
    ["5A"],
    "2026-11-12",
    "2026-11-18",
    { rate: 0.72, mean: 7.1, grading: "manual", gradedShare: 0.85 },
  ),
  A(
    "a09",
    "Chu vi hình chữ nhật",
    "toan",
    "Bài tập",
    ["3A"],
    "2026-11-13",
    "2026-11-20",
    { rate: 0.66, mean: 7.0 },
  ),
  A(
    "a10",
    "Unit 5: Hobbies and free time",
    "anh",
    "Bài tập",
    ["4C"],
    "2026-11-15",
    "2026-11-21",
    { rate: 0.58, mean: 7.3 },
  ),
  A(
    "a11",
    "Chính tả: Viết đoạn văn về gia đình",
    "van",
    "Bài tập",
    ["2B"],
    "2026-11-15",
    "2026-11-20",
    { rate: 0.7, mean: 7.2, grading: "manual", gradedShare: 0.5 },
  ),
  A(
    "a12",
    "Kiểm tra 15 phút – Phân số và số thập phân",
    "toan",
    "Bài kiểm tra",
    ["5A"],
    "2026-11-20",
    "2026-11-25",
    { rate: 0.94, mean: 8.1 },
  ),
  A(
    "a13",
    "Kiểm tra 15 phút – Animals",
    "anh",
    "Bài kiểm tra",
    ["2B"],
    "2026-11-21",
    "2026-11-27",
    { rate: 0.9, mean: 8.3 },
  ),
  A(
    "a14",
    "Luyện viết đoạn văn kể chuyện",
    "van",
    "Bài tập",
    ["4C"],
    "2026-11-23",
    "2026-11-28",
    { rate: 0.62, mean: 7.0, grading: "manual", gradedShare: 0 },
  ),
  A(
    "a15",
    "Hình khối và đo lường",
    "toan",
    "Bài tập",
    ["3A"],
    "2026-11-26",
    "2026-12-04",
    { status: "Bản nháp" },
  ),
  A(
    "a16",
    "Unit 1: Hello! Số đếm 1–10",
    "anh",
    "Bài tập",
    ["1A"],
    "2026-11-27",
    "2026-12-01",
    { rate: 0.4, mean: 8.4 },
  ),
  A(
    "a17",
    "Ôn tập từ vựng Unit 1–5",
    "anh",
    "Bài tập",
    ["3A", "4C"],
    "2026-11-25",
    "2026-12-03",
    { rate: 0.55, mean: 7.4 },
  ),
  A(
    "a18",
    "Tỉ số phần trăm",
    "toan",
    "Bài tập",
    ["5A"],
    "2026-11-30",
    "2026-12-07",
  ),
];
// Mỗi lớp bổ sung có đủ bài của ba môn để kiểm tra hoạt động và báo cáo.
for (const c of CLASS_DEFS.slice(5)) {
  for (const subject of SUBJECTS)
    ASSIGNMENTS.push(
      A(
        `demo-${c.id}-${subject.id}`,
        `Ôn tập ${subject.name} - ${c.id}`,
        subject.id,
        "Bài tập",
        [c.id],
        "2026-11-10",
        "2026-11-25",
        { rate: 0.8, mean: 7.2 },
      ),
    );
}
export const ASSIGNMENT_BY_ID = Object.fromEntries(
  ASSIGNMENTS.map((a) => [a.id, a]),
);
export const classLabel = (a) => a.classIds.join(", ");
export function phaseOf(a) {
  if (a.status === "Bản nháp") return "Bản nháp";
  if (toDate(a.created) > DEMO_NOW) return "Sắp giao";
  return endOfDay(a.due) < DEMO_NOW ? "Đã kết thúc" : "Đang giao";
}

/* ---------- 6. Kết quả làm bài (sinh tự động từ dữ liệu trên) ---------- */
export const SUBMISSIONS = [];
for (const a of ASSIGNMENTS) {
  if (a.status !== "Đã giao" || toDate(a.created) > DEMO_NOW) continue;
  const t0 = toDate(a.created).getTime() + 8 * 3600e3;
  const t1 = Math.max(
    t0,
    Math.min(endOfDay(a.due).getTime(), DEMO_NOW.getTime() - 60e3),
  );
  for (const s of STUDENTS.filter((x) => a.classIds.includes(x.classId))) {
    const p = clamp(a.rate + s.dil + CLASS_BY_ID[s.classId].bias, 0.05, 0.99);
    const submitted = rng() < p;
    const graded =
      submitted && (a.grading === "auto" || rng() < (a.gradedShare ?? 0.8));
    SUBMISSIONS.push({
      assignmentId: a.id,
      studentId: s.id,
      submitted,
      graded,
      score: graded
        ? clamp(
            Math.round(a.mean + s.ability[a.subject] + gauss() * 1.1),
            2,
            10,
          )
        : null,
      at: submitted ? Math.round(t0 + rng() * (t1 - t0)) : null,
    });
  }
}
{
  // một bài tự luận vừa được nộp cách đây 10 phút (cho mục hoạt động gần đây)
  const hit = SUBMISSIONS.find((x) => x.assignmentId === "a14" && x.submitted);
  if (hit) {
    hit.at = DEMO_NOW.getTime() - 10 * 60e3;
    hit.graded = false;
    hit.score = null;
    SUBMISSIONS.forEach((x) => {
      if (x !== hit && x.at && x.at > hit.at - 30 * 60e3) x.at -= 3 * 3600e3;
    });
  }
}
{
  /* Thêm bài có câu tự luận / điền ngắn cần giáo viên chấm. Các lượt nộp bị bỏ trạng thái
     "đã chấm" theo hàm băm cố định (không dùng rng) nên dữ liệu cũ không đổi và lần nào
     tải trang cũng cho cùng kết quả. keep = tỷ lệ lượt nộp vẫn ở trạng thái đã chấm. */
  const EXTRA_MANUAL = { a04: 0.8, a12: 0.7, a13: 0.75, a16: 0.35, a17: 0.4 };
  const stable = (text) => {
    let h = 2166136261;
    for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return (h >>> 0) / 4294967296;
  };
  for (const [id, keep] of Object.entries(EXTRA_MANUAL)) {
    const a = ASSIGNMENT_BY_ID[id];
    if (!a) continue;
    a.grading = "manual";
    a.gradedShare = keep;
    for (const x of SUBMISSIONS)
      if (
        x.assignmentId === id &&
        x.submitted &&
        x.graded &&
        stable(`${id}:${x.studentId}`) >= keep
      ) {
        x.graded = false;
        x.score = null;
      }
  }
}
export const JOINED = SUBMISSIONS.map((x) => ({
  ...x,
  a: ASSIGNMENT_BY_ID[x.assignmentId],
  s: STUDENT_BY_ID[x.studentId],
}));

/* ---------- 7. Hàm thống kê dùng chung ---------- */
export const PERIODS = [
  { id: "7", label: "7 ngày gần nhất", days: 7 },
  { id: "30", label: "30 ngày gần nhất", days: 30 },
  { id: "term", label: "Học kỳ I (từ 05/09/2026)", days: null },
];
export const periodFrom = (id) => {
  const p = PERIODS.find((x) => x.id === id);
  return p?.days
    ? toISO(new Date(DEMO_NOW.getTime() - p.days * 86400e3))
    : SCHOOL_YEAR_START;
};
export function query({ classId, studentId, subject, kind, from, to } = {}) {
  return JOINED.filter(
    (r) =>
      (!classId || r.s.classId === classId) &&
      (!studentId || r.studentId === studentId) &&
      (!subject || r.a.subject === subject) &&
      (!kind || r.a.kind === kind) &&
      (!from || r.a.due >= from) &&
      (!to || r.a.due <= to),
  );
}
export function summarize(rows) {
  const total = rows.length,
    submitted = rows.filter((r) => r.submitted).length;
  const scored = rows.filter((r) => r.score != null);
  const mean = (rs) =>
    rs.length ? rs.reduce((t, r) => t + r.score, 0) / rs.length : null;
  const bySubject = {};
  SUBJECTS.forEach((sub) => {
    const rs = scored.filter((r) => r.a.subject === sub.id);
    bySubject[sub.id] = { avg: mean(rs), count: rs.length };
  });
  const dueRows = rows.filter((r) => endOfDay(r.a.due) <= DEMO_NOW);
  const dueSubmitted = dueRows.filter((r) => r.submitted).length;
  return {
    total,
    submitted,
    dueTotal: dueRows.length,
    dueSubmitted,
    openTotal: total - dueRows.length,
    rate: dueRows.length ? dueSubmitted / dueRows.length : null,
    avg: mean(scored),
    scoredCount: scored.length,
    bySubject,
    missing: rows.filter((r) => !r.submitted && endOfDay(r.a.due) < DEMO_NOW)
      .length,
    pending: rows.filter((r) => r.submitted && !r.graded).length,
  };
}
// Quy tắc mặc định; main.js thay bằng quy tắc theo trang Cài đặt. Chưa có điểm thì không tính là điểm thấp.
let watchRule = (avg, overdue) => avg < 5 || overdue >= 2;
export const setWatchRule = (rule) => {
  watchRule = rule;
};
export const isWatch = (sum) => watchRule(sum.avg ?? Infinity, sum.missing);
export function studentSummary(studentId, f = {}) {
  const sum = summarize(query({ studentId, ...f }));
  return { student: STUDENT_BY_ID[studentId], ...sum, level: levelOf(sum.avg) };
}
export function watchList({ classId = "", from } = {}) {
  return STUDENTS.filter((s) => !classId || s.classId === classId)
    .map((s) => studentSummary(s.id, { from }))
    .filter(isWatch)
    .sort((a, b) => (a.avg ?? 11) - (b.avg ?? 11));
}
export function assignmentStats(a) {
  const rows = JOINED.filter((r) => r.assignmentId === a.id),
    sum = summarize(rows);
  const expected = STUDENTS.filter((s) =>
    a.classIds.includes(s.classId),
  ).length;
  return {
    expected,
    submitted: sum.submitted,
    rate: expected ? sum.submitted / expected : 0,
    avg: sum.avg,
    pending: sum.pending,
  };
}
/* Nhận xét tự động gửi phụ huynh */
export function buildComment(sum) {
  const first = sum.student.name.split(" ").slice(-1)[0];
  const subs = SUBJECTS.filter((s) => sum.bySubject[s.id].avg != null).sort(
    (a, b) => sum.bySubject[b.id].avg - sum.bySubject[a.id].avg,
  );
  if (!subs.length) return `Kỳ này ${first} chưa có bài được chấm điểm.`;
  const best = subs[0],
    worst = subs[subs.length - 1];
  let t = `${first} học tốt môn ${best.name} (${fmtScore(sum.bySubject[best.id].avg)}).`;
  if (worst !== best && sum.bySubject[worst.id].avg < 7)
    t += ` Cần luyện tập thêm môn ${worst.name} (${fmtScore(sum.bySubject[worst.id].avg)}).`;
  if (sum.missing > 0)
    t += ` Còn ${sum.missing} bài chưa nộp, phụ huynh nhắc con hoàn thành giúp cô.`;
  return t;
}
export const REPORT_CONTENT = [
  { id: "scores", label: "Điểm từng môn" },
  { id: "level", label: "Mức đánh giá" },
  { id: "comment", label: "Nhận xét của giáo viên" },
  { id: "missing", label: "Bài chưa nộp" },
];
export const REPORT_CHANNELS = [
  { id: "app", label: "Thông báo trong ứng dụng" },
  { id: "email", label: "Email" },
];
export const REPORT_LOG_SEED = [
  {
    at: new Date(2026, 10, 14, 17, 5).getTime(),
    scope: "Lớp 2B",
    count: 27,
    skipped: 6,
    content: ["Điểm từng môn", "Nhận xét của giáo viên"],
    channels: ["Email"],
  },
  {
    at: new Date(2026, 9, 31, 16, 30).getTime(),
    scope: "Lớp 5A",
    count: 29,
    skipped: 6,
    content: ["Điểm từng môn", "Mức đánh giá"],
    channels: ["Thông báo trong ứng dụng", "Email"],
  },
];
// Lịch sử mẫu có mã người nhận để lọc chính xác từng học sinh.
for (const c of CLASS_DEFS) {
  const recipients = studentsOf(c.id)
    .filter((s) => s.link === "linked")
    .map((s) => s.id);
  REPORT_LOG_SEED.push({
    at: new Date(2026, 10, 20, 16, 30).getTime(),
    scope: `Lớp ${c.id}`,
    recipients,
    count: recipients.length,
    skipped: c.size - recipients.length,
    content: ["Điểm từng môn", "Tỷ lệ nộp bài"],
    channels: ["Thông báo trong ứng dụng"],
    status: "Dữ liệu mẫu",
  });
}

/* Vườn lớp học: % nộp bài của các bài hạn nộp trong 3 tuần gần nhất hoặc đang mở */
export const HEALTHY_THRESHOLD = 75,
  BLOOM_THRESHOLD = 85;
export function classSubmitRate(classId) {
  const from = toISO(new Date(DEMO_NOW.getTime() - 21 * 86400e3));
  const rows = query({ classId, from });
  return rows.length ? rows.filter((r) => r.submitted).length / rows.length : 0;
}
export const activeClasses = () =>
  CLASSES.filter((c) => c.status === CLASS_STATUSES[0]);
export const getGarden = () =>
  activeClasses().map((c) => ({
    id: c.id,
    name: c.name,
    pct: Math.round(classSubmitRate(c.id) * 100),
  }));
// Giữ export mà các thành phần dùng chung đang dùng; cập nhật cùng dữ liệu lớp.
export let GARDEN = getGarden();

/* Tỷ lệ nộp bài theo tuần (tính theo hạn nộp) */
export const WEEKS = [
  { label: "Tuần 1", from: "2026-11-02", to: "2026-11-08" },
  { label: "Tuần 2", from: "2026-11-09", to: "2026-11-15" },
  { label: "Tuần 3", from: "2026-11-16", to: "2026-11-22" },
  { label: "Tuần 4", from: "2026-11-23", to: "2026-11-29" },
];
export const weekIndexOf = (iso) =>
  WEEKS.findIndex((w) => iso >= w.from && iso <= w.to);
export function weeklyRates() {
  return WEEKS.map((w, i) => {
    const s = summarize(query({ from: w.from, to: w.to }));
    return {
      label: i === WEEKS.length - 1 ? `${w.label} (nay)` : w.label,
      pct: Math.round((s.rate ?? 0) * 100),
    };
  });
}
export function weeklyNote(weeks) {
  let worst = null;
  for (let i = 1; i < weeks.length; i++) {
    const d = weeks[i - 1].pct - weeks[i].pct;
    if (d >= 5 && (!worst || d > worst.d)) worst = { d, i };
  }
  if (worst)
    return `${weeks[worst.i].label.replace(" (nay)", "")} giảm ${worst.d} điểm % so với ${weeks[worst.i - 1].label.toLowerCase()}.`;
  const last = weeks.at(-1),
    prev = weeks.at(-2);
  return last.pct >= prev.pct
    ? `Tuần này tăng ${last.pct - prev.pct} điểm % so với tuần trước.`
    : "Tỷ lệ nộp bài tương đối ổn định.";
}

/* Việc cần xử lý / hoạt động / thông báo (Tổng quan + chuông thông báo) */
export function pendingGradingList() {
  return ASSIGNMENTS.filter((a) => a.grading === "manual")
    .map((a) => ({ a, count: assignmentStats(a).pending }))
    .filter((x) => x.count > 0)
    .sort((x, y) => y.count - x.count);
}
export const totalPendingGrading = () =>
  pendingGradingList().reduce((t, x) => t + x.count, 0);
export function dueSoonList(excludeIds = []) {
  return ASSIGNMENTS.filter(
    (a) => phaseOf(a) === "Đang giao" && !excludeIds.includes(a.id),
  )
    .map((a) => ({
      a,
      missing: (() => {
        const st = assignmentStats(a);
        return st.expected - st.submitted;
      })(),
    }))
    .filter((x) => x.missing > 0)
    .sort((x, y) => x.a.due.localeCompare(y.a.due));
}
export function dueBadge(a) {
  const days = Math.round((toDate(a.due) - toDate(toISO(DEMO_NOW))) / 86400e3);
  return days <= 0
    ? "Hết hạn hôm nay"
    : days === 1
      ? "Hết hạn ngày mai"
      : `Hạn ${fmtDate(a.due).slice(0, 5)}`;
}
export const latestSubmission = () =>
  JOINED.filter((r) => r.submitted).sort((x, y) => y.at - x.at)[0];
export function notifications() {
  const out = [],
    now = DEMO_NOW.getTime();
  const last = latestSubmission(),
    pend = pendingGradingList()[0],
    due = dueSoonList()[0];
  const open = (assignmentId, mode, studentId) => ({
    route: "#/assignments",
    assignment: { assignmentId, studentId, open: mode },
  });
  const name = (a) =>
    `<b>${escapeHTML(a.title)}</b> (${escapeHTML(classLabel(a))})`;
  if (last)
    out.push({
      id: `submitted-${last.assignmentId}-${last.studentId}`,
      type: "submitted",
      at: last.at,
      html: `<b>${escapeHTML(last.s.name)}</b> vừa nộp bài ${escapeHTML(last.a.title)}`,
      ...open(last.assignmentId, "submission", last.studentId),
    });
  if (pend) {
    // Mốc của việc chờ chấm = lượt nộp mới nhất chưa chấm.
    const at = Math.max(
      ...JOINED.filter(
        (r) => r.assignmentId === pend.a.id && r.submitted && !r.graded,
      ).map((r) => r.at || 0),
    );
    out.push({
      id: `grading-${pend.a.id}-${pend.count}`,
      type: "submitted",
      at,
      html: `Bài ${name(pend.a)} còn ${pend.count} bài chờ chấm`,
      ...open(pend.a.id, "grade"),
    });
  }
  if (due) {
    // Lời nhắc phát sinh 3 ngày trước hạn (không sớm hơn ngày giao, không muộn hơn hiện tại).
    const at = Math.min(
      now,
      Math.max(
        toDate(due.a.created).getTime(),
        toDate(due.a.due).getTime() - 3 * 86400e3,
      ),
    );
    out.push({
      id: `due-${due.a.id}`,
      type: "dueSoon",
      at,
      html: `Bài ${name(due.a)} ${dueBadge(due.a).toLowerCase()}, còn ${due.missing} học sinh chưa nộp`,
      ...open(due.a.id, "detail"),
    });
  }
  const late = ASSIGNMENTS.filter(
    (a) =>
      endOfDay(a.due) < DEMO_NOW &&
      JOINED.some((r) => r.assignmentId === a.id && !r.submitted),
  ).sort((x, y) => y.due.localeCompare(x.due))[0];
  if (late) {
    const missing = JOINED.filter(
      (r) => r.assignmentId === late.id && !r.submitted,
    ).length;
    out.push({
      id: `overdue-${late.id}`,
      type: "overdue",
      at: endOfDay(late.due).getTime(),
      html: `Bài ${name(late)} đã quá hạn, ${missing} học sinh chưa nộp`,
      ...open(late.id, "detail"),
    });
  }
  const watch = watchList({ from: periodFrom("30") });
  if (watch.length)
    out.push({
      id: `attention-${watch.length}`,
      type: "attention",
      at: toDate(toISO(DEMO_NOW)).getTime(),
      html: `${watch.length} học sinh cần quan tâm trong 30 ngày gần đây`,
      route: "#/analytics",
      analytics: { focus: "watch" },
    });
  return out;
}

/* ---------- 8. Ngân hàng câu hỏi ---------- */
const Q = (subject, grade, topic, level, type, q, extra) => ({
  subject,
  grade,
  topic,
  level,
  type,
  q,
  ...extra,
});
const MC = "Trắc nghiệm 1 đáp án",
  TF = "Đúng / Sai",
  FILL = "Điền đáp án",
  ESSAY = "Tự luận";
export const QUESTIONS = [
  Q("toan", 1, "Số và phép tính", "Nhận biết", MC, "5 + 3 = ?", {
    options: ["6", "7", "8", "9"],
    correct: 2,
  }),
  Q("toan", 1, "Số và phép tính", "Nhận biết", MC, "Số liền sau của 19 là:", {
    options: ["18", "20", "21", "29"],
    correct: 1,
  }),
  Q(
    "toan",
    1,
    "Số và phép tính",
    "Thông hiểu",
    FILL,
    "Số nào lớn hơn: 14 hay 41?",
    { answer: "41" },
  ),
  Q("toan", 2, "Số và phép tính", "Nhận biết", MC, "2 × 5 = ?", {
    options: ["7", "10", "12", "25"],
    correct: 1,
  }),
  Q(
    "toan",
    2,
    "Số và phép tính",
    "Thông hiểu",
    MC,
    "Có 3 hộp, mỗi hộp có 4 cái kẹo. Tất cả có bao nhiêu cái kẹo?",
    { options: ["7", "12", "34", "1"], correct: 1 },
  ),
  Q("toan", 2, "Số và phép tính", "Thông hiểu", TF, "35 − 17 = 18.", {
    answer: "Đúng",
  }),
  Q("toan", 3, "Hình học và đo lường", "Nhận biết", MC, "1 km = ... m", {
    options: ["10", "100", "1000", "10 000"],
    correct: 2,
  }),
  Q(
    "toan",
    3,
    "Hình học và đo lường",
    "Thông hiểu",
    MC,
    "Chu vi hình vuông có cạnh 6 cm là:",
    { options: ["12 cm", "24 cm", "36 cm", "18 cm"], correct: 1 },
  ),
  Q("toan", 4, "Phân số", "Thông hiểu", MC, "Rút gọn phân số 6/8 được:", {
    options: ["2/3", "3/4", "1/2", "4/6"],
    correct: 1,
  }),
  Q(
    "toan",
    4,
    "Hình học và đo lường",
    "Vận dụng",
    MC,
    "Hình chữ nhật có chiều dài 12 m, chiều rộng 5 m. Diện tích là:",
    { options: ["17 m²", "34 m²", "60 m²", "60 m"], correct: 2 },
  ),
  Q("toan", 5, "Số thập phân", "Thông hiểu", MC, "0,5 bằng phân số nào?", {
    options: ["1/5", "1/2", "2/5", "5/100"],
    correct: 1,
  }),
  Q(
    "toan",
    5,
    "Chuyển động đều",
    "Vận dụng",
    MC,
    "Một xe đi 60 km trong 1,5 giờ. Vận tốc của xe là:",
    {
      options: ["30 km/giờ", "40 km/giờ", "45 km/giờ", "90 km/giờ"],
      correct: 1,
    },
  ),

  Q(
    "van",
    1,
    "Chữ cái và vần",
    "Nhận biết",
    MC,
    "Chữ cái còn thiếu: a, b, c, __ , e",
    { options: ["d", "g", "h", "k"], correct: 0 },
  ),
  Q("van", 1, "Chữ cái và vần", "Nhận biết", MC, "Tiếng nào có vần “an”?", {
    options: ["bàn", "bút", "bóng", "bò"],
    correct: 0,
  }),
  Q("van", 2, "Luyện từ và câu", "Thông hiểu", MC, "Từ nào chỉ sự vật?", {
    options: ["chạy", "cái bàn", "đẹp", "nhanh"],
    correct: 1,
  }),
  Q(
    "van",
    2,
    "Luyện từ và câu",
    "Thông hiểu",
    TF,
    "Từ “chăm chỉ” là từ chỉ đặc điểm.",
    { answer: "Đúng" },
  ),
  Q(
    "van",
    3,
    "Luyện từ và câu",
    "Nhận biết",
    MC,
    "Từ nào là từ chỉ hoạt động?",
    { options: ["học bài", "cái bút", "xanh biếc", "thước kẻ"], correct: 0 },
  ),
  Q(
    "van",
    3,
    "Luyện từ và câu",
    "Thông hiểu",
    MC,
    "Câu “Mẹ em là cô giáo.” thuộc kiểu câu nào?",
    {
      options: ["Ai làm gì?", "Ai thế nào?", "Ai là gì?", "Khi nào?"],
      correct: 2,
    },
  ),
  Q(
    "van",
    3,
    "Luyện từ và câu",
    "Vận dụng",
    FILL,
    "Điền dấu câu: “Em thích ăn táo ___”",
    { answer: "Dấu chấm (.)" },
  ),
  Q("van", 4, "Luyện từ và câu", "Thông hiểu", MC, "Từ nào là từ láy?", {
    options: ["long lanh", "ngôi nhà", "học sinh", "cánh đồng"],
    correct: 0,
  }),
  Q(
    "van",
    4,
    "Luyện từ và câu",
    "Thông hiểu",
    MC,
    "Trong câu “Bạn Lan đang đọc sách.”, chủ ngữ là:",
    { options: ["đang đọc", "sách", "Bạn Lan", "đọc sách"], correct: 2 },
  ),
  Q(
    "van",
    5,
    "Luyện từ và câu",
    "Thông hiểu",
    MC,
    "Từ trái nghĩa với “siêng năng” là:",
    { options: ["chăm chỉ", "lười biếng", "cần cù", "chịu khó"], correct: 1 },
  ),
  Q(
    "van",
    5,
    "Biện pháp tu từ",
    "Nhận biết",
    MC,
    "Biện pháp tu từ trong “Mặt trời như quả bóng đỏ” là:",
    { options: ["Nhân hóa", "So sánh", "Điệp từ", "Ẩn dụ"], correct: 1 },
  ),
  Q(
    "van",
    5,
    "Tập làm văn",
    "Vận dụng",
    ESSAY,
    "Viết đoạn văn 5–7 câu tả một người thân của em.",
    { answer: "Chấm theo tiêu chí: đủ ý, dùng từ gợi tả, câu văn mạch lạc." },
  ),

  Q("anh", 1, "Vocabulary", "Nhận biết", MC, "Từ tiếng Anh của “con mèo” là:", {
    options: ["dog", "cat", "bird", "fish"],
    correct: 1,
  }),
  Q("anh", 1, "Vocabulary", "Nhận biết", MC, "Số “five” là số mấy?", {
    options: ["4", "5", "6", "7"],
    correct: 1,
  }),
  Q("anh", 2, "Vocabulary", "Nhận biết", MC, "Màu “red” nghĩa là màu gì?", {
    options: ["xanh lá", "vàng", "đỏ", "đen"],
    correct: 2,
  }),
  Q("anh", 2, "Vocabulary", "Thông hiểu", TF, "“Apple” is a fruit.", {
    answer: "Đúng",
  }),
  Q(
    "anh",
    3,
    "Grammar",
    "Nhận biết",
    MC,
    "How ___ you? – I’m fine, thank you.",
    { options: ["is", "am", "are", "be"], correct: 2 },
  ),
  Q("anh", 3, "Vocabulary", "Nhận biết", MC, "“Monday” nghĩa là:", {
    options: ["Thứ Hai", "Thứ Ba", "Chủ nhật", "Thứ Sáu"],
    correct: 0,
  }),
  Q("anh", 3, "Grammar", "Thông hiểu", MC, "She ___ a student.", {
    options: ["am", "is", "are", "be"],
    correct: 1,
  }),
  Q("anh", 4, "Grammar", "Thông hiểu", MC, "7:30 đọc là:", {
    options: ["seven thirty", "three seven", "thirty seven", "half three"],
    correct: 0,
  }),
  Q("anh", 4, "Writing", "Vận dụng", FILL, "Sắp xếp: is / name / My / Nam", {
    answer: "My name is Nam.",
  }),
  Q("anh", 5, "Grammar", "Thông hiểu", MC, "I usually ___ up at 6 o’clock.", {
    options: ["gets", "get", "getting", "got"],
    correct: 1,
  }),
  Q("anh", 5, "Grammar", "Thông hiểu", MC, "He ___ football every Sunday.", {
    options: ["play", "playing", "plays", "played"],
    correct: 2,
  }),
  Q(
    "anh",
    5,
    "Writing",
    "Vận dụng",
    ESSAY,
    "Write 3 sentences about your daily routine.",
    { answer: "Chấm theo tiêu chí: đúng ngữ pháp, đủ 3 câu, từ vựng phù hợp." },
  ),
  /* Bổ sung: đủ dạng Đúng / Sai, Điền đáp án ngắn, Tự luận cho 3 môn × 5 khối */
  Q("toan", 1, "Số và phép tính", "Nhận biết", TF, "7 + 2 = 9.", {
    answer: "Đúng",
  }),
  Q("toan", 1, "Số và phép tính", "Nhận biết", TF, "10 − 4 = 5.", {
    answer: "Sai",
  }),
  Q("toan", 1, "Số và phép tính", "Nhận biết", FILL, "3 + 6 = ?", {
    answer: "9",
  }),
  Q(
    "toan",
    1,
    "Số và phép tính",
    "Thông hiểu",
    FILL,
    "Số liền trước của 10 là:",
    { answer: "9" },
  ),
  Q("toan", 2, "Số và phép tính", "Nhận biết", TF, "5 × 3 = 15.", {
    answer: "Đúng",
  }),
  Q(
    "toan",
    2,
    "Hình học và đo lường",
    "Nhận biết",
    TF,
    "Hình vuông có 3 cạnh.",
    { answer: "Sai" },
  ),
  Q("toan", 2, "Số và phép tính", "Thông hiểu", FILL, "24 : 4 = ?", {
    answer: "6",
  }),
  Q("toan", 2, "Hình học và đo lường", "Thông hiểu", FILL, "1 giờ = ... phút", {
    answer: "60",
  }),
  Q("toan", 3, "Hình học và đo lường", "Nhận biết", TF, "1 km = 1000 m.", {
    answer: "Đúng",
  }),
  Q(
    "toan",
    3,
    "Số và phép tính",
    "Thông hiểu",
    TF,
    "Số 305 đọc là ba mươi lăm.",
    { answer: "Sai" },
  ),
  Q("toan", 3, "Số và phép tính", "Thông hiểu", FILL, "6 × 7 = ?", {
    answer: "42",
  }),
  Q(
    "toan",
    3,
    "Hình học và đo lường",
    "Vận dụng",
    FILL,
    "Chu vi hình vuông có cạnh 5 cm là ... cm.",
    { answer: "20" },
  ),
  Q(
    "toan",
    4,
    "Số và phép tính",
    "Thông hiểu",
    TF,
    "Phân số 1/2 bằng phân số 2/4.",
    { answer: "Đúng" },
  ),
  Q(
    "toan",
    4,
    "Số và phép tính",
    "Thông hiểu",
    TF,
    "Số 1 000 000 có 5 chữ số 0.",
    { answer: "Sai" },
  ),
  Q("toan", 4, "Số và phép tính", "Thông hiểu", FILL, "125 × 8 = ?", {
    answer: "1000",
  }),
  Q(
    "toan",
    4,
    "Hình học và đo lường",
    "Vận dụng",
    FILL,
    "Diện tích hình chữ nhật dài 9 cm, rộng 4 cm là ... cm².",
    { answer: "36" },
  ),
  Q("toan", 5, "Số và phép tính", "Thông hiểu", TF, "25% của 80 là 20.", {
    answer: "Đúng",
  }),
  Q(
    "toan",
    5,
    "Hình học và đo lường",
    "Thông hiểu",
    TF,
    "Hình tròn có bán kính 3 cm thì đường kính là 9 cm.",
    { answer: "Sai" },
  ),
  Q("toan", 5, "Số và phép tính", "Thông hiểu", FILL, "0,5 + 0,25 = ?", {
    answer: "0,75",
  }),
  Q(
    "toan",
    5,
    "Hình học và đo lường",
    "Vận dụng",
    FILL,
    "Thể tích hình lập phương cạnh 3 cm là ... cm³.",
    { answer: "27" },
  ),
  Q(
    "toan",
    3,
    "Số và phép tính",
    "Vận dụng",
    ESSAY,
    "Một cửa hàng có 120 kg gạo, buổi sáng bán được 1/4 số gạo đó. Hỏi còn lại bao nhiêu ki-lô-gam gạo? Trình bày lời giải.",
    {
      answer:
        "Chấm theo tiêu chí: đúng phép tính, đúng kết quả (90 kg), có lời giải và đáp số.",
    },
  ),
  Q(
    "toan",
    5,
    "Số và phép tính",
    "Vận dụng",
    ESSAY,
    "Một xe máy đi 90 km hết 2 giờ 30 phút. Tính vận tốc của xe máy. Trình bày lời giải.",
    {
      answer:
        "Chấm theo tiêu chí: đổi đúng 2 giờ 30 phút = 2,5 giờ, tính đúng 36 km/giờ, có đáp số.",
    },
  ),
  Q("van", 1, "Chính tả", "Nhận biết", TF, "Tiếng “bàn” có vần “an”.", {
    answer: "Đúng",
  }),
  Q("van", 1, "Chính tả", "Nhận biết", TF, "Từ “mèo” có 3 tiếng.", {
    answer: "Sai",
  }),
  Q("van", 1, "Chính tả", "Nhận biết", FILL, "Điền c hoặc k: ___on mèo", {
    answer: "c",
  }),
  Q("van", 1, "Chính tả", "Thông hiểu", FILL, "Điền g hoặc gh: ___ế gỗ", {
    answer: "gh",
  }),
  Q(
    "van",
    2,
    "Luyện từ và câu",
    "Nhận biết",
    TF,
    "“Học sinh” là từ chỉ sự vật.",
    { answer: "Đúng" },
  ),
  Q(
    "van",
    2,
    "Luyện từ và câu",
    "Thông hiểu",
    TF,
    "“Chạy” là từ chỉ đặc điểm.",
    { answer: "Sai" },
  ),
  Q(
    "van",
    2,
    "Luyện từ và câu",
    "Thông hiểu",
    FILL,
    "Điền từ trái nghĩa: cao – ___",
    { answer: "thấp" },
  ),
  Q(
    "van",
    2,
    "Luyện từ và câu",
    "Thông hiểu",
    FILL,
    "Câu “Ai là học sinh giỏi?” kết thúc bằng dấu gì?",
    { answer: "Dấu chấm hỏi" },
  ),
  Q(
    "van",
    3,
    "Luyện từ và câu",
    "Nhận biết",
    TF,
    "“Xanh biếc” là từ chỉ màu sắc.",
    { answer: "Đúng" },
  ),
  Q(
    "van",
    3,
    "Luyện từ và câu",
    "Thông hiểu",
    TF,
    "Câu “Mưa rơi lả tả.” có dùng biện pháp so sánh.",
    { answer: "Sai" },
  ),
  Q(
    "van",
    3,
    "Luyện từ và câu",
    "Thông hiểu",
    FILL,
    "Điền từ so sánh: Trăng tròn ___ cái đĩa.",
    { answer: "như" },
  ),
  Q(
    "van",
    3,
    "Luyện từ và câu",
    "Thông hiểu",
    FILL,
    "Từ đồng nghĩa với “siêng năng” là ___",
    { answer: "chăm chỉ" },
  ),
  Q(
    "van",
    4,
    "Luyện từ và câu",
    "Thông hiểu",
    TF,
    "Trong câu “Bạn Lan học giỏi.”, “Bạn Lan” là chủ ngữ.",
    { answer: "Đúng" },
  ),
  Q("van", 4, "Luyện từ và câu", "Thông hiểu", TF, "“Nhanh nhẹn” là danh từ.", {
    answer: "Sai",
  }),
  Q(
    "van",
    4,
    "Luyện từ và câu",
    "Vận dụng",
    FILL,
    "Vị ngữ của câu “Chim hót líu lo.” là ___",
    { answer: "hót líu lo" },
  ),
  Q(
    "van",
    4,
    "Luyện từ và câu",
    "Thông hiểu",
    FILL,
    "Danh từ chỉ người trong câu “Cô giáo đang giảng bài.” là ___",
    { answer: "cô giáo" },
  ),
  Q("van", 5, "Luyện từ và câu", "Thông hiểu", TF, "“Hòa bình” là từ ghép.", {
    answer: "Đúng",
  }),
  Q(
    "van",
    5,
    "Luyện từ và câu",
    "Thông hiểu",
    TF,
    "Dấu hai chấm dùng để kết thúc câu.",
    { answer: "Sai" },
  ),
  Q(
    "van",
    5,
    "Luyện từ và câu",
    "Thông hiểu",
    FILL,
    "Từ trái nghĩa với “hòa bình” là ___",
    { answer: "chiến tranh" },
  ),
  Q(
    "van",
    5,
    "Luyện từ và câu",
    "Nhận biết",
    FILL,
    "Từ nối trong câu “Em thích mèo và chó.” là ___",
    { answer: "và" },
  ),
  Q(
    "van",
    2,
    "Tập làm văn",
    "Vận dụng",
    ESSAY,
    "Viết 3–4 câu giới thiệu về cô giáo của em.",
    {
      answer:
        "Chấm theo tiêu chí: đủ 3–4 câu, đúng ngữ pháp, nêu được đặc điểm nổi bật của cô giáo.",
    },
  ),
  Q(
    "van",
    4,
    "Tập làm văn",
    "Vận dụng",
    ESSAY,
    "Viết đoạn văn 6–8 câu tả một cây mà em yêu thích.",
    {
      answer:
        "Chấm theo tiêu chí: đủ ý (thân, lá, hoa/quả), dùng từ gợi tả, câu văn mạch lạc, đúng chính tả.",
    },
  ),
  Q("anh", 1, "Vocabulary", "Nhận biết", TF, "“Cat” nghĩa là con chó.", {
    answer: "Sai",
  }),
  Q("anh", 1, "Vocabulary", "Nhận biết", TF, "“Red” là một màu sắc.", {
    answer: "Đúng",
  }),
  Q("anh", 1, "Vocabulary", "Nhận biết", FILL, "“Dog” nghĩa là con ___", {
    answer: "chó",
  }),
  Q(
    "anh",
    1,
    "Vocabulary",
    "Nhận biết",
    FILL,
    "Số “hai” trong tiếng Anh là ___",
    { answer: "two" },
  ),
  Q("anh", 2, "Vocabulary", "Nhận biết", TF, "“Mother” nghĩa là mẹ.", {
    answer: "Đúng",
  }),
  Q("anh", 2, "Vocabulary", "Nhận biết", TF, "“Book” là tên một con vật.", {
    answer: "Sai",
  }),
  Q(
    "anh",
    2,
    "Grammar",
    "Thông hiểu",
    FILL,
    "Complete: This is ___ apple. (a / an)",
    { answer: "an" },
  ),
  Q("anh", 2, "Vocabulary", "Thông hiểu", FILL, "What colour is a banana?", {
    answer: "yellow",
  }),
  Q(
    "anh",
    3,
    "Grammar",
    "Thông hiểu",
    TF,
    "“I am eight years old.” là câu đúng.",
    { answer: "Đúng" },
  ),
  Q(
    "anh",
    3,
    "Grammar",
    "Thông hiểu",
    TF,
    "“She are my sister.” là câu đúng.",
    { answer: "Sai" },
  ),
  Q(
    "anh",
    3,
    "Grammar",
    "Thông hiểu",
    FILL,
    "Complete: He ___ a student. (is / am / are)",
    { answer: "is" },
  ),
  Q("anh", 3, "Grammar", "Thông hiểu", FILL, "Plural of “box” is ___", {
    answer: "boxes",
  }),
  Q(
    "anh",
    4,
    "Grammar",
    "Thông hiểu",
    TF,
    "“Yesterday” là từ chỉ thời gian ở quá khứ.",
    { answer: "Đúng" },
  ),
  Q("anh", 4, "Grammar", "Thông hiểu", TF, "“I goes to school.” là câu đúng.", {
    answer: "Sai",
  }),
  Q("anh", 4, "Grammar", "Vận dụng", FILL, "Past tense of “go” is ___", {
    answer: "went",
  }),
  Q("anh", 4, "Vocabulary", "Thông hiểu", FILL, "Opposite of “hot” is ___", {
    answer: "cold",
  }),
  Q(
    "anh",
    5,
    "Grammar",
    "Vận dụng",
    TF,
    "“She has lived here since 2020.” dùng thì hiện tại hoàn thành.",
    { answer: "Đúng" },
  ),
  Q(
    "anh",
    5,
    "Grammar",
    "Thông hiểu",
    TF,
    "“Their” và “there” có cùng nghĩa.",
    { answer: "Sai" },
  ),
  Q("anh", 5, "Grammar", "Thông hiểu", FILL, "Comparative of “good” is ___", {
    answer: "better",
  }),
  Q(
    "anh",
    5,
    "Grammar",
    "Vận dụng",
    FILL,
    "Complete: If it rains, we ___ stay at home. (will / would)",
    { answer: "will" },
  ),
  Q(
    "anh",
    3,
    "Writing",
    "Vận dụng",
    ESSAY,
    "Write 3 sentences about your family.",
    { answer: "Chấm theo tiêu chí: đúng ngữ pháp, đủ 3 câu, từ vựng phù hợp." },
  ),
  Q(
    "anh",
    4,
    "Writing",
    "Vận dụng",
    ESSAY,
    "Write 4 sentences about your favourite animal.",
    { answer: "Chấm theo tiêu chí: đúng ngữ pháp, đủ 4 câu, từ vựng phù hợp." },
  ),
].map((q, i) => ({ id: `q${pad(i + 1, 3)}`, ...q }));

/* Lưu sau khi sinh dữ liệu demo để việc tải lại không làm đổi kết quả học tập. */
const CLASSES_KEY = "learnova.classes.v1";
const notifyDataChange = () =>
  globalThis.document?.dispatchEvent(new Event("learnova:data"));
const DELETED_STUDENT_IDS = new Set();
const studentNumber = (id) =>
  new RegExp(`^HS${DEMO_NOW.getFullYear()}(\\d+)$`).exec(id)?.[1] ?? 0;
let demoDatasetVersion = 2;
let lastStudentSequence = Math.max(
  0,
  ...STUDENTS.map((s) => Number(studentNumber(s.id))),
);
function persistClasses(
  classes,
  studentClasses = Object.fromEntries(STUDENTS.map((s) => [s.id, s.classId])),
  students = STUDENTS,
  entity = "lớp",
  deletedStudentIds = DELETED_STUDENT_IDS,
) {
  const studentSequence = Math.max(
    lastStudentSequence,
    ...students.map((s) => Number(studentNumber(s.id))),
  );
  try {
    localStorage.setItem(
      CLASSES_KEY,
      JSON.stringify({
        classes,
        studentClasses,
        students,
        studentSnapshotVersion: 2,
        demoDatasetVersion,
        deletedStudentIds: [...deletedStudentIds],
        studentSequence,
      }),
    );
  } catch {
    throw new Error(
      `Không lưu được ${entity}. Kiểm tra dung lượng hoặc quyền lưu trữ của trình duyệt rồi thử lại.`,
    );
  }
  lastStudentSequence = studentSequence;
}
function classFields(input, excludeId) {
  const name = String(input.name ?? "").trim(),
    code = String(input.code ?? "").trim();
  if (!name) throw new Error("Vui lòng nhập tên lớp.");
  if (!code) throw new Error("Vui lòng nhập mã lớp.");
  if (
    CLASSES.some(
      (c) => c.id !== excludeId && c.code.toLowerCase() === code.toLowerCase(),
    )
  )
    throw new Error("Mã lớp đã được sử dụng.");
  const grade = Number(input.grade);
  if (!Number.isInteger(grade) || grade < 1 || grade > 5)
    throw new Error("Vui lòng chọn khối từ 1 đến 5.");
  const subjects = [...new Set(input.subjects ?? [])];
  if (
    !subjects.length ||
    subjects.some((id) => !SUBJECTS.some((s) => s.id === id))
  )
    throw new Error("Vui lòng chọn môn phụ trách.");
  const year = String(input.year ?? "").trim(),
    match = /^(\d{4})-(\d{4})$/.exec(year);
  if (!match || Number(match[2]) !== Number(match[1]) + 1)
    throw new Error("Năm học cần có dạng 2026-2027 và gồm hai năm liên tiếp.");
  const color = input.color ?? "green";
  if (!Object.hasOwn(CLASS_COLORS, color))
    throw new Error("Vui lòng chọn màu đại diện hợp lệ.");
  return { name, code, grade, subjects, year, color };
}
export function copyClassFields(id) {
  const c = CLASS_BY_ID[id];
  if (!c) throw new Error("Lớp không còn tồn tại.");
  let sequence = 1,
    code;
  do {
    code = `${c.code.slice(0, 28)}-COPY${sequence === 1 ? "" : sequence}`;
    sequence++;
  } while (
    CLASSES.some((item) => item.code.toLowerCase() === code.toLowerCase())
  );
  return {
    name: `${c.name.slice(0, 90)} (bản sao)`,
    code,
    grade: c.grade,
    subjects: [...c.subjects],
    year: c.year,
    color: c.color,
  };
}
export function createClass(input) {
  const fields = classFields(input);
  const c = {
    ...fields,
    id: `cl-${crypto.randomUUID()}`,
    size: 0,
    bias: 0,
    status: CLASS_STATUSES[0],
  };
  persistClasses([...CLASSES, c]);
  CLASSES.push(c);
  CLASS_BY_ID[c.id] = c;
  GARDEN = getGarden();
  notifyDataChange();
  return c;
}
export function updateClass(id, input) {
  const c = CLASS_BY_ID[id];
  if (!c) throw new Error("Lớp không còn tồn tại.");
  const fields = classFields(input, id);
  persistClasses(
    CLASSES.map((item) => (item.id === id ? { ...item, ...fields } : item)),
  );
  Object.assign(c, fields);
  GARDEN = getGarden();
  notifyDataChange();
  return c;
}
export function deleteClass(id, destinationId = "") {
  if (!CLASS_BY_ID[id]) throw new Error("Lớp không còn tồn tại.");
  const students = studentsOf(id);
  if (
    students.length &&
    (destinationId === id ||
      !CLASS_BY_ID[destinationId] ||
      (CLASS_BY_ID[destinationId].status &&
        CLASS_BY_ID[destinationId].status !== "Đang hoạt động"))
  ) {
    throw new Error(
      "Cần chọn lớp đang hoạt động khác để chuyển học sinh trước khi xóa.",
    );
  }
  const remaining = CLASSES.filter((c) => c.id !== id);
  const placements = Object.fromEntries(
    STUDENTS.map((s) => [s.id, s.classId === id ? destinationId : s.classId]),
  );
  persistClasses(remaining, placements);
  students.forEach((s) => {
    s.classId = destinationId;
  });
  CLASSES.splice(0, CLASSES.length, ...remaining);
  delete CLASS_BY_ID[id];
  GARDEN = getGarden();
  notifyDataChange();
}
export function setClassStatus(id, status) {
  const c = CLASS_BY_ID[id];
  if (!c) throw new Error("Lớp không còn tồn tại.");
  if (!CLASS_STATUSES.includes(status))
    throw new Error("Trạng thái lớp không hợp lệ.");
  persistClasses(
    CLASSES.map((item) => (item.id === id ? { ...item, status } : item)),
  );
  c.status = status;
  GARDEN = getGarden();
  notifyDataChange();
  return c;
}
export function nextStudentCode() {
  const prefix = `HS${DEMO_NOW.getFullYear()}`;
  let sequence = lastStudentSequence + 1;
  while (STUDENT_BY_ID[`${prefix}${pad(sequence, 3)}`]) sequence++;
  return `${prefix}${pad(sequence, 3)}`;
}
function studentFields(input, { restoring = false, excludeId } = {}) {
  const name = String(input.name ?? "").trim(),
    id = String(input.id ?? "")
      .trim()
      .toUpperCase();
  if (!name || name.length > 100)
    throw new Error("Vui lòng nhập họ và tên học sinh, tối đa 100 ký tự.");
  if (!/^[A-Z0-9_-]{3,40}$/.test(id))
    throw new Error(
      "Mã học sinh cần có 3–40 ký tự, chỉ gồm chữ, số, dấu gạch ngang hoặc gạch dưới.",
    );
  if (STUDENTS.some((s) => s.id !== excludeId && s.id.toUpperCase() === id))
    throw new Error("Mã học sinh đã được sử dụng.");
  const c = CLASS_BY_ID[input.classId];
  if (
    !c ||
    (!restoring &&
      c.status !== CLASS_STATUSES[0] &&
      c.id !== STUDENT_BY_ID[excludeId]?.classId)
  )
    throw new Error("Vui lòng chọn lớp đang hoạt động.");
  const dob = String(input.dob ?? ""),
    date = toDate(dob);
  if (
    !(restoring && input.enrollmentId && !dob) && (
      !/^\d{4}-\d{2}-\d{2}$/.test(dob) ||
      Number.isNaN(date.getTime()) ||
      toISO(date) !== dob ||
      dob > toISO(DEMO_NOW) ||
      dob < "1900-01-01"
    )
  )
    throw new Error("Ngày sinh không hợp lệ hoặc nằm trong tương lai.");
  if (!["Nam", "Nữ"].includes(input.gender) && !(restoring && input.enrollmentId && !input.gender))
    throw new Error("Vui lòng chọn giới tính học sinh.");
  let parent = null;
  if (input.parent) {
    const p = input.parent;
    parent = {
      name: String(p.name ?? "").trim(),
      relation: p.relation,
      phone: String(p.phone ?? "").trim(),
      email: String(p.email ?? "").trim(),
    };
    if (!parent.name || parent.name.length > 100)
      throw new Error("Vui lòng nhập họ và tên phụ huynh, tối đa 100 ký tự.");
    if (!RELATIONS.includes(parent.relation))
      throw new Error("Vui lòng chọn quan hệ với học sinh.");
    if (!/^(?:0|\+84)\d{9,10}$/.test(parent.phone.replace(/[\s.-]/g, "")))
      throw new Error("Số điện thoại phụ huynh không hợp lệ.");
    if (parent.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parent.email))
      throw new Error("Email phụ huynh không hợp lệ.");
  }
  return {
    id,
    name,
    classId: c.id,
    dob,
    gender: input.gender,
    parent,
    link: parent ? "pending" : "none",
    status: "Hoạt động",
    joined: toISO(DEMO_NOW),
    ...(input.enrollmentId ? { enrollmentId:input.enrollmentId, email:input.email } : {}),
    ability: { toan: 0, van: 0, anh: 0 },
    dil: 0,
  };
}
export function createStudent(input) {
  const s = studentFields({ ...input, id: nextStudentCode() });
  const all = [...STUDENTS, s];
  persistClasses(
    CLASSES,
    Object.fromEntries(all.map((item) => [item.id, item.classId])),
    all,
    "học sinh",
  );
  STUDENTS.push(s);
  STUDENT_BY_ID[s.id] = s;
  GARDEN = getGarden();
  notifyDataChange();
  return s;
}
export function validateStudentInput(input) {
  return studentFields({ ...input, id: nextStudentCode() });
}

// Kiểm tra và lưu cả lô một lần: lỗi bất kỳ dòng nào thì không thêm một phần.
export function createStudents(inputs) {
  if (!inputs.length || inputs.length > 1000)
    throw new Error("Mỗi lần nhập từ 1 đến 1.000 học sinh.");
  const prefix = `HS${DEMO_NOW.getFullYear()}`;
  const added = inputs.map((input, index) =>
    studentFields({
      ...input,
      id: `${prefix}${pad(lastStudentSequence + index + 1, 3)}`,
    }),
  );
  const keys = new Set(
    STUDENTS.map(
      (s) => `${s.classId}|${s.dob}|${s.name.toLocaleLowerCase("vi")}`,
    ),
  );
  for (const s of added) {
    const key = `${s.classId}|${s.dob}|${s.name.toLocaleLowerCase("vi")}`;
    if (keys.has(key))
      throw new Error(
        `Học sinh ${s.name} trùng họ tên, ngày sinh và lớp. Vui lòng kiểm tra lại.`,
      );
    keys.add(key);
  }
  const all = [...STUDENTS, ...added];
  persistClasses(
    CLASSES,
    Object.fromEntries(all.map((s) => [s.id, s.classId])),
    all,
    "danh sách học sinh",
  );
  STUDENTS.push(...added);
  added.forEach((s) => {
    STUDENT_BY_ID[s.id] = s;
  });
  GARDEN = getGarden();
  notifyDataChange();
  return added;
}

export function moveStudent(id, destinationId) {
  const s = STUDENT_BY_ID[id],
    destination = CLASS_BY_ID[destinationId];
  if (!s) throw new Error("Học sinh không còn tồn tại.");
  if (
    !destination ||
    destination.status !== CLASS_STATUSES[0] ||
    destinationId === s.classId
  )
    throw new Error("Vui lòng chọn lớp đang hoạt động khác lớp hiện tại.");
  const all = STUDENTS.map((item) =>
    item.id === id ? { ...s, classId: destinationId } : item,
  );
  persistClasses(
    CLASSES,
    Object.fromEntries(all.map((item) => [item.id, item.classId])),
    all,
    "thông tin chuyển lớp",
  );
  s.classId = destinationId;
  GARDEN = getGarden();
  notifyDataChange();
  return s;
}

export function deleteStudents(ids) {
  const unique = [...new Set(ids)];
  if (!unique.length || unique.some((id) => !STUDENT_BY_ID[id]))
    throw new Error("Vui lòng chọn học sinh còn tồn tại.");
  const removed = new Set([...DELETED_STUDENT_IDS, ...unique]);
  const all = STUDENTS.filter((s) => !removed.has(s.id));
  persistClasses(
    CLASSES,
    Object.fromEntries(all.map((s) => [s.id, s.classId])),
    all,
    "danh sách học sinh",
    removed,
  );
  unique.forEach((id) => {
    DELETED_STUDENT_IDS.add(id);
    removeStudentFromMemory(id);
  });
  GARDEN = getGarden();
  notifyDataChange();
  return unique.length;
}
export function updateStudent(id, input) {
  const s = STUDENT_BY_ID[id];
  if (!s) throw new Error("Học sinh không còn tồn tại.");
  const fields = studentFields({ ...input, id }, { excludeId: id });
  const sameContact =
    s.parent &&
    fields.parent &&
    s.parent.phone.replace(/[\s.-]/g, "") ===
      fields.parent.phone.replace(/[\s.-]/g, "") &&
    String(s.parent.email ?? "").toLowerCase() ===
      fields.parent.email.toLowerCase();
  const next = {
    ...s,
    name: fields.name,
    dob: fields.dob,
    gender: fields.gender,
    classId: fields.classId,
    parent: fields.parent,
    link: fields.parent
      ? s.link === "linked" && sameContact
        ? "linked"
        : "pending"
      : "none",
  };
  const all = STUDENTS.map((item) => (item.id === id ? next : item));
  persistClasses(
    CLASSES,
    Object.fromEntries(all.map((item) => [item.id, item.classId])),
    all,
    "học sinh",
  );
  Object.assign(s, next);
  GARDEN = getGarden();
  notifyDataChange();
  return s;
}
export function copyStudentFields(id) {
  const s = STUDENT_BY_ID[id];
  if (!s) throw new Error("Học sinh không còn tồn tại.");
  return {
    name: `${s.name.slice(0, 90)} (bản sao)`,
    classId: s.classId,
    dob: s.dob,
    gender: s.gender,
    parent: s.parent ? { ...s.parent } : null,
  };
}
function removeStudentFromMemory(id) {
  const index = STUDENTS.findIndex((s) => s.id === id);
  if (index !== -1) STUDENTS.splice(index, 1);
  delete STUDENT_BY_ID[id];
  for (const rows of [SUBMISSIONS, JOINED]) {
    for (let i = rows.length - 1; i >= 0; i--)
      if (rows[i].studentId === id) rows.splice(i, 1);
  }
}
export function deleteStudent(id) {
  if (!STUDENT_BY_ID[id]) throw new Error("Học sinh không còn tồn tại.");
  const all = STUDENTS.filter((s) => s.id !== id),
    removed = new Set([...DELETED_STUDENT_IDS, id]);
  persistClasses(
    CLASSES,
    Object.fromEntries(all.map((s) => [s.id, s.classId])),
    all,
    "học sinh",
    removed,
  );
  DELETED_STUDENT_IDS.add(id);
  removeStudentFromMemory(id);
  GARDEN = getGarden();
  notifyDataChange();
}
try {
  const saved = JSON.parse(localStorage.getItem(CLASSES_KEY) || "null");
  if (
    Array.isArray(saved?.classes) &&
    saved.classes.every(
      (c) =>
        c &&
        typeof c.id === "string" &&
        c.id &&
        typeof c.name === "string" &&
        typeof c.code === "string" &&
        c.grade >= 1 &&
        c.grade <= 5,
    )
  ) {
    demoDatasetVersion = saved.demoDatasetVersion === 2 ? 2 : 1;
    CLASSES.splice(0, CLASSES.length, ...saved.classes);
    Object.keys(CLASS_BY_ID).forEach((id) => delete CLASS_BY_ID[id]);
    CLASSES.forEach((c) => {
      if (!CLASS_STATUSES.includes(c.status)) c.status = CLASS_STATUSES[0];
      if (!Object.hasOwn(CLASS_COLORS, c.color)) c.color = "green";
      CLASS_BY_ID[c.id] = c;
    });
    // Snapshot đã lưu là dữ liệu người dùng: không chèn lớp/học sinh mẫu mới
    // và không để mã học sinh mẫu mới chiếm mã từng cấp cho người dùng.
    for (const s of [...STUDENTS]) {
      if (
        !CLASS_BY_ID[saved.studentClasses?.[s.id] ?? s.classId] ||
        (demoDatasetVersion !== 2 && Number(studentNumber(s.id)) > 165)
      )
        removeStudentFromMemory(s.id);
    }
    if (demoDatasetVersion !== 2) lastStudentSequence = 165;
    if (
      Number.isSafeInteger(saved.studentSequence) &&
      saved.studentSequence >= 0
    )
      lastStudentSequence = Math.max(
        lastStudentSequence,
        saved.studentSequence,
      );
    for (const id of Array.isArray(saved.deletedStudentIds)
      ? saved.deletedStudentIds
      : []) {
      if (typeof id === "string") {
        DELETED_STUDENT_IDS.add(id);
        removeStudentFromMemory(id);
      }
    }
    const edits = readEdits();
    for (const savedStudent of Array.isArray(saved.students)
      ? saved.students
      : []) {
      try {
        if (DELETED_STUDENT_IDS.has(savedStudent.id)) continue;
        const existing = STUDENT_BY_ID[savedStudent.id];
        const fields = studentFields(
          {
            ...savedStudent,
            classId:
              saved.studentClasses?.[savedStudent.id] ?? savedStudent.classId,
          },
          { restoring: true, excludeId: existing?.id },
        );
        const s = existing ?? fields;
        Object.assign(s, {
          name: fields.name,
          dob: fields.dob,
          gender: fields.gender,
          classId: fields.classId,
          parent: fields.parent,
          link:
            fields.parent && Object.hasOwn(LINK_LABEL, savedStudent.link)
              ? savedStudent.link
              : fields.link,
        });
        if (saved.studentSnapshotVersion !== 2 && edits[s.id]) {
          s.parent = edits[s.id].parent;
          s.link = edits[s.id].link;
        }
        if (!existing) {
          STUDENTS.push(s);
          STUDENT_BY_ID[s.id] = s;
        }
      } catch {
        /* Bỏ qua bản ghi học sinh không hợp lệ, vẫn nạp các học sinh còn lại. */
      }
    }
    STUDENTS.forEach((s) => {
      if (CLASS_BY_ID[saved.studentClasses?.[s.id]])
        s.classId = saved.studentClasses[s.id];
    });
  }
} catch {
  /* Dữ liệu lưu hỏng: tiếp tục dùng các lớp minh họa. */
}
for (const report of REPORT_LOG_SEED) {
  if (!report.recipients) continue;
  report.recipients = report.recipients.filter(
    (id) =>
      STUDENT_BY_ID[id] &&
      (demoDatasetVersion === 2 || Number(studentNumber(id)) <= 165),
  );
  report.count = report.recipients.length;
}
GARDEN = getGarden();
// Danh sách lớp chỉ nhận học sinh sau khi chính tài khoản đó chấp nhận.
export function syncEnrollments() {
  try {
    const data = JSON.parse(localStorage.getItem("learnova.enrollment.v1") || '{"invitations":[]}');
    for (const item of data.invitations || []) {
      const id = item.studentId || `EN_${String(item.id).replace(/-/g, "").toUpperCase()}`;
      if (item.status !== "accepted" || !CLASS_BY_ID[item.classId] || STUDENT_BY_ID[id] || DELETED_STUDENT_IDS.has(id)) continue;
      const enrolled = {id, name:item.name, email:item.email, classId:item.classId, dob:"", gender:"", parent:null, link:"none", status:"Hoạt động", joined:item.respondedAt?.slice(0,10) || toISO(DEMO_NOW), ability:{toan:0,van:0,anh:0}, dil:0, enrollmentId:item.id};
      STUDENTS.push(enrolled); STUDENT_BY_ID[id] = enrolled;
    }
    GARDEN = getGarden();
  } catch { /* Không thay đổi danh sách nếu kho lời mời không đọc được. */ }
}
syncEnrollments();
if (typeof window !== "undefined") window.addEventListener("storage", event => {
  if (event.key === "learnova.enrollment.v1") { syncEnrollments(); notifyDataChange(); }
});
