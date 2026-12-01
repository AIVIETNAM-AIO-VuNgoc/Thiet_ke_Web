/* Xuất dữ liệu minh họa trong assets/js/data.js (+ bài làm từng câu từ results-data.js)
   thành database/seed.sql. Chạy lại bất cứ khi nào đổi dữ liệu mẫu:

     node database/export-seed.mjs            (từ thư mục learnova)

   Dữ liệu mẫu là số ngẫu nhiên cố định nên mỗi lần xuất ra cùng một kết quả. */
process.env.TZ = "Asia/Ho_Chi_Minh";
import { writeFileSync } from "node:fs";
import { pbkdf2Sync } from "node:crypto";

// data.js / learning.js cần localStorage; trong Node dùng bộ nhớ tạm rỗng.
const memory = () => {
  const m = new Map();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
};
globalThis.localStorage = memory();
globalThis.sessionStorage = memory();
globalThis.document = { dispatchEvent() {} };
globalThis.CustomEvent = class {};

const root = new URL("../", import.meta.url);
const data = await import(new URL("assets/js/data.js", root));
const results = await import(new URL("assets/js/results-data.js", root));
const auth = await import(new URL("assets/js/auth.js", root));
const {
  ACCOUNT,
  PLANS,
  TRANSACTIONS,
  DEVICES,
  SUBJECTS,
  CLASSES,
  STUDENTS,
  QUESTIONS,
  ASSIGNMENTS,
  JOINED,
  REPORT_LOG_SEED,
  DEMO_NOW,
} = data;

/* ---------- tiện ích SQL ---------- */
const q = (v) => {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "boolean") return v ? "1" : "0";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "NULL";
  return `'${String(v).replace(/'/g, "''")}'`;
};
const pad = (n) => String(n).padStart(2, "0");
const ts = (ms) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};
const out = [];
const insert = (table, cols, rows) => {
  for (const r of rows)
    out.push(
      `INSERT INTO ${table} (${cols.join(", ")}) VALUES (${r.map(q).join(", ")});`,
    );
  out.push("");
};
const section = (t) => out.push(`-- ${t}`);

out.push(
  "-- =====================================================================",
  "--  LEARNOVA – DỮ LIỆU MẪU (tạo tự động bởi database/export-seed.mjs, đừng sửa tay)",
  "--  Nạp sau schema.sql:  sqlite3 learnova.db < database/schema.sql",
  "--                       sqlite3 learnova.db < database/seed.sql",
  "-- =====================================================================",
  "PRAGMA foreign_keys = ON;",
  "BEGIN TRANSACTION;",
  "",
);

/* 1. Trường, tài khoản, gói */
section("Trường & tài khoản giáo viên (mật khẩu mẫu: Learnova123!)");
insert("schools", ["id", "name"], [[1, ACCOUNT.school]]);
const salt = "6c6561726e6f76612d64656d6f2d3031";
const hash = pbkdf2Sync(
  auth.DEMO_TEACHER.password,
  Buffer.from(salt, "hex"),
  120000,
  32,
  "sha256",
).toString("hex");
insert(
  "users",
  [
    "id",
    "role",
    "email",
    "username",
    "full_name",
    "phone",
    "password_hash",
    "password_salt",
    "hash_iterations",
    "status",
    "created_at",
  ],
  [
    [
      1,
      "teacher",
      ACCOUNT.email,
      auth.DEMO_TEACHER.username,
      ACCOUNT.name,
      ACCOUNT.phone,
      hash,
      salt,
      120000,
      "active",
      "2026-09-01 08:00:00",
    ],
  ],
);
section("Gói dịch vụ");
insert(
  "plans",
  [
    "id",
    "name",
    "tagline",
    "badge",
    "price_month",
    "price_year",
    "max_classes",
    "max_students",
  ],
  PLANS.map((p) => [
    p.id,
    p.name,
    p.tagline,
    p.badge ?? null,
    p.priceMonth,
    p.priceYear,
    p.id === "free" ? 2 : 5,
    p.id === "free" ? 99 : 199,
  ]),
);
insert(
  "plan_features",
  ["plan_id", "position", "label", "included"],
  PLANS.flatMap((p) =>
    p.features.map(([label, included], i) => [p.id, i + 1, label, included]),
  ),
);
insert(
  "teacher_profiles",
  ["user_id", "school_id", "job_title", "plan_id", "plan_renewal"],
  [[1, 1, ACCOUNT.role, ACCOUNT.plan, ACCOUNT.planRenewal]],
);
section("Thanh toán & thiết bị đăng nhập");
insert(
  "transactions",
  ["user_id", "plan_id", "description", "amount", "status", "paid_at"],
  TRANSACTIONS.map((t) => [
    1,
    "pro",
    t.desc,
    t.amount,
    t.status,
    `${t.date} 00:00:00`,
  ]),
);
insert(
  "devices",
  ["user_id", "name", "place", "last_active_at", "is_active"],
  DEVICES.map((d, i) => [
    1,
    d.name,
    d.place,
    i === 0 ? ts(DEMO_NOW.getTime() - 15 * 60e3) : "2026-11-26 19:42:00",
    d.active,
  ]),
);

/* 2. Môn, lớp, học sinh, phụ huynh */
section("Môn học");
insert(
  "subjects",
  ["id", "name"],
  SUBJECTS.map((s) => [s.id, s.name]),
);
section("Lớp học");
insert(
  "classes",
  [
    "id",
    "code",
    "name",
    "grade",
    "school_year",
    "status",
    "color",
    "teacher_id",
  ],
  CLASSES.map((c) => [
    c.id,
    c.code,
    c.name,
    c.grade,
    c.year,
    c.status,
    c.color,
    1,
  ]),
);
insert(
  "class_subjects",
  ["class_id", "subject_id"],
  CLASSES.flatMap((c) => c.subjects.map((s) => [c.id, s])),
);
section("Học sinh");
insert(
  "students",
  ["id", "full_name", "gender", "dob", "class_id", "status", "joined_at"],
  STUDENTS.map((s) => [
    s.id,
    s.name,
    s.gender,
    s.dob,
    s.classId,
    s.status,
    s.joined,
  ]),
);
section("Phụ huynh / người giám hộ");
insert(
  "guardians",
  ["student_id", "full_name", "relation", "phone", "email", "link_status"],
  STUDENTS.filter((s) => s.parent).map((s) => [
    s.id,
    s.parent.name,
    s.parent.relation,
    s.parent.phone,
    s.parent.email,
    s.link,
  ]),
);

/* 3. Ngân hàng câu hỏi (+ câu tự luận riêng của từng bài chấm tay) */
const papers = new Map(ASSIGNMENTS.map((a) => [a.id, results.buildPaper(a)]));
const bankIds = new Set(QUESTIONS.map((x) => x.id));
const gradeOf = (a) =>
  a.grade ?? data.CLASS_BY_ID[a.classIds?.[0]]?.grade ?? null;
const extra = [];
for (const a of ASSIGNMENTS)
  for (const x of papers.get(a.id).questions)
    if (!bankIds.has(x.id) && !extra.some((e) => e.id === x.id))
      extra.push({ ...x, subject: a.subject, grade: gradeOf(a) });
const qRows = [
  ...QUESTIONS.map((x) => ({
    id: x.id,
    subject: x.subject,
    grade: x.grade,
    topic: x.topic,
    level: x.level,
    kind: results.kindOf(x),
    content: x.q,
    key: results.kindOf(x) === "mc" ? null : x.answer,
    source: "bank",
    options: x.options,
    correct: x.correct,
  })),
  ...extra.map((x) => ({
    id: x.id,
    subject: x.subject,
    grade: x.grade,
    topic: x.topic,
    level: x.level,
    kind: x.kind,
    content: x.q,
    key: x.answer,
    source: "assignment",
  })),
];
section("Ngân hàng câu hỏi");
insert(
  "questions",
  [
    "id",
    "subject_id",
    "grade",
    "topic",
    "level",
    "kind",
    "content",
    "answer_key",
    "source",
    "created_by",
  ],
  qRows.map((x) => [
    x.id,
    x.subject,
    x.grade,
    x.topic,
    x.level,
    x.kind,
    x.content,
    x.key ?? null,
    x.source,
    1,
  ]),
);
insert(
  "question_options",
  ["question_id", "position", "content", "is_correct"],
  qRows
    .filter((x) => x.options)
    .flatMap((x) => x.options.map((c, i) => [x.id, i, c, i === x.correct])),
);

/* 4. Bài giao */
section("Bài giao");
insert(
  "assignments",
  [
    "id",
    "title",
    "subject_id",
    "kind",
    "grading_mode",
    "status",
    "grade",
    "due_date",
    "max_score",
    "created_by",
    "created_at",
  ],
  ASSIGNMENTS.map((a) => [
    a.id,
    a.title,
    a.subject,
    a.kind,
    a.grading,
    a.status,
    gradeOf(a),
    a.due,
    10,
    1,
    a.created,
  ]),
);
insert(
  "assignment_classes",
  ["assignment_id", "class_id"],
  ASSIGNMENTS.flatMap((a) => a.classIds.map((c) => [a.id, c])),
);
insert(
  "assignment_questions",
  ["assignment_id", "question_id", "position", "points"],
  ASSIGNMENTS.flatMap((a) =>
    papers.get(a.id).questions.map((x) => [a.id, x.id, x.no, x.points]),
  ),
);

/* 5. Lượt làm bài */
section("Lượt làm bài (mỗi học sinh một dòng cho mỗi bài được giao)");
const subId = new Map();
let nextSub = 1;
const submissions = JOINED.map((r) => {
  const id = nextSub++;
  subId.set(`${r.assignmentId}:${r.studentId}`, id);
  const status = !r.submitted ? "Chưa nộp" : r.graded ? "Đã chấm" : "Đã nộp";
  const gradedAt = r.graded
    ? ts(Math.min(DEMO_NOW.getTime(), r.at + 86400e3))
    : null;
  return [
    id,
    r.assignmentId,
    r.studentId,
    1,
    status,
    r.submitted ? ts(r.at) : null,
    gradedAt,
    r.graded ? 1 : null,
    r.graded ? r.score : null,
    r.comment ?? null,
  ];
});
insert(
  "submissions",
  [
    "id",
    "assignment_id",
    "student_id",
    "attempt_no",
    "status",
    "submitted_at",
    "graded_at",
    "graded_by",
    "score",
    "teacher_comment",
  ],
  submissions,
);

/* 6. Bài làm từng câu */
section("Bài làm từng câu + điểm từng câu");
const answerRows = results.exportAnswerRows(JOINED);
insert(
  "submission_answers",
  [
    "submission_id",
    "question_id",
    "selected_option",
    "answer_text",
    "is_correct",
    "score",
    "teacher_note",
  ],
  answerRows.map((x) => [
    subId.get(`${x.assignmentId}:${x.studentId}`),
    x.questionId,
    x.selected,
    x.response,
    x.isCorrect,
    x.score,
    x.note || null,
  ]),
);

/* 7. Báo cáo phụ huynh */
section("Lịch sử gửi báo cáo cho phụ huynh");
insert(
  "report_logs",
  ["id", "teacher_id", "sent_at", "scope", "sent_count", "skipped_count"],
  REPORT_LOG_SEED.map((l, i) => [
    i + 1,
    1,
    ts(l.at),
    l.scope,
    l.count,
    l.skipped,
  ]),
);
insert(
  "report_log_items",
  ["log_id", "kind", "value"],
  REPORT_LOG_SEED.flatMap((l, i) => [
    ...l.content.map((v) => [i + 1, "content", v]),
    ...l.channels.map((v) => [i + 1, "channel", v]),
  ]),
);

out.push("COMMIT;", "");
const file = new URL("database/seed.sql", root);
writeFileSync(file, out.join("\n"), "utf8");
console.log(`Đã ghi ${out.length} dòng vào database/seed.sql`);
console.log({
  students: STUDENTS.length,
  assignments: ASSIGNMENTS.length,
  submissions: submissions.length,
  answers: answerRows.length,
  questions: qRows.length,
});
