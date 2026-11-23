import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { STUDENTS, CLASSES, ASSIGNMENTS, ACCOUNT } from "../assets/js/data.js";
import { studentReportHistory } from "../assets/js/reports.js";
import { recordStudentReports, reportTargets } from "../teacher/students/student-reports.js";
const memory = new Map();
beforeEach(() => {
  memory.clear();
  globalThis.localStorage = { getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) };
});
test("Dữ liệu mẫu đủ 10 lớp, 265 học sinh, trạng thái và bài tập cho mọi lớp", () => {
  assert.equal(CLASSES.length, 10); assert.equal(STUDENTS.length, 265);
  assert.equal(new Set(CLASSES.map((c) => c.status)).size, 3);
  for (const c of CLASSES) {
    assert.ok(STUDENTS.filter((s) => s.classId === c.id).length >= 20);
    assert.ok(ASSIGNMENTS.some((a) => a.classIds.includes(c.id)));
  }
  assert.equal(new Set(STUDENTS.map((s) => s.link)).size, 3);
  assert.equal(new Set(STUDENTS.map((s) => s.status)).size, 2);
});
test("Lịch sử mẫu và ghi nhận mới được lọc đúng người nhận; không mất lịch sử quá 20 lần", () => {
  const [a, b] = reportTargets(STUDENTS.map((s) => s.id));
  assert.ok(studentReportHistory(a.id).length);
  const before = studentReportHistory(b.id).length;
  for (let i = 0; i < 22; i++) recordStudentReports([a.id]);
  assert.equal(studentReportHistory(a.id).filter((r) => r.status !== "Dữ liệu mẫu").length, 22);
  assert.equal(studentReportHistory(b.id).length, before);
});
test("Chặn phụ huynh chưa liên kết, gói Free và lỗi lưu lịch sử", () => {
  const a = STUDENTS.find((s) => s.link === "linked"), b = STUDENTS.find((s) => s.link !== "linked");
  assert.throws(() => recordStudentReports([a.id, b.id]), /đã liên kết/);
  const plan = ACCOUNT.plan; ACCOUNT.plan = "free";
  try { assert.throws(() => recordStudentReports([a.id]), /Pro/); } finally { ACCOUNT.plan = plan; }
  localStorage.setItem = () => { throw Error("quota"); };
  assert.throws(() => recordStudentReports([a.id]), /Không lưu được/);
});
