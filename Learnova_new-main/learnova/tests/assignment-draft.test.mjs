import test from "node:test";
import assert from "node:assert/strict";

const saved = new Map();
globalThis.localStorage = {
  getItem: key => saved.get(key) ?? null,
  setItem: (key, value) => saved.set(key, String(value)),
};
globalThis.document = { dispatchEvent() {} };
globalThis.CustomEvent = class {};

const data = await import("../assets/js/data.js");
const { createAssignment } = await import("../assets/js/learning.js");
const { persistAssignmentExt, hydrateAssignmentsExt, getAssignmentPhase } = await import("../teacher/assignments/flows.js");

test("Lưu đề chưa giao không tạo lượt giao; giao sau và tải lại khôi phục đủ học sinh, không trùng lượt", () => {
  const assignment = createAssignment({
    title: "Đề lưu để giao sau", subject: "toan", kind: "Bài kiểm tra",
    classIds: ["3A"], draft: true, due: "",
  });
  Object.assign(assignment, {
    questions: [data.QUESTIONS[0]], questionIds: [data.QUESTIONS[0].id],
    duration: null, start: "", resultPolicy: "", allowRetry: null,
  });
  persistAssignmentExt(assignment);
  const rows = list => list.filter(row => row.assignmentId === assignment.id);
  assert.equal(getAssignmentPhase(assignment), "Bản nháp");
  assert.equal(rows(data.SUBMISSIONS).length, 0);
  assert.equal(rows(data.JOINED).length, 0);
  let stored = JSON.parse(saved.get("learnova.asg.ext"))[assignment.id];
  assert.equal(stored.duration, null);
  assert.equal(stored.start, "");
  assert.equal(stored.questions[0].id, data.QUESTIONS[0].id);
  hydrateAssignmentsExt();
  assert.equal(rows(data.JOINED).length, 0);

  Object.assign(assignment, { draft: false, start: "2026-11-28T00:00", due: "2026-12-07T23:59" });
  persistAssignmentExt(assignment);
  assert.equal(assignment.status, "Đã giao");
  assert.equal(getAssignmentPhase(assignment), "Đang giao");
  const count = data.STUDENTS.filter(student => student.classId === "3A").length;
  assert.ok(count > 0);
  assert.equal(rows(data.SUBMISSIONS).length, count);
  assert.equal(rows(data.JOINED).length, count);
  persistAssignmentExt(assignment);
  hydrateAssignmentsExt();
  assert.equal(rows(data.JOINED).length, count);

  // Mô phỏng nạp lại trang: bản mở rộng phải dựng lại các lượt giao đã công bố.
  for (const list of [data.SUBMISSIONS, data.JOINED]) {
    for (let i = list.length - 1; i >= 0; i--) if (list[i].assignmentId === assignment.id) list.splice(i, 1);
  }
  hydrateAssignmentsExt();
  assert.equal(rows(data.SUBMISSIONS).length, count);
  assert.equal(rows(data.JOINED).length, count);
  stored = JSON.parse(saved.get("learnova.asg.ext"))[assignment.id];
  assert.equal(stored.draft, false);
  assert.equal(stored.questions.length, 1);
});
