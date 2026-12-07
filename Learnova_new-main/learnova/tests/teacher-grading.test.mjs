import test from "node:test";
import assert from "node:assert/strict";

const values = new Map();
globalThis.localStorage = {
  getItem: (key) => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, String(value)),
};
globalThis.sessionStorage = { getItem: () => null };
globalThis.document = { dispatchEvent() {} };
globalThis.CustomEvent = class {};

const data = await import("../assets/js/data.js");
const results = await import("../assets/js/results-data.js");
const sample = await import("../assets/js/results-sample.js");
const mc = {
  id: "teacher-test-mc",
  q: "2 + 3 = ?",
  type: "Trắc nghiệm",
  options: ["4", "5"],
  correct: 1,
};
const essay = {
  id: "teacher-test-essay",
  q: "Viết một đoạn văn.",
  type: "Tự luận",
};

test("Phân loại đề theo câu hỏi thực tế, kể cả đề cũ lưu nhầm chấm tay", () => {
  assert.equal(
    results.assignmentGrading({ grading: "manual", questions: [mc] }),
    "auto",
  );
  assert.equal(
    results.assignmentGrading({ grading: "auto", questions: [mc, essay] }),
    "manual",
  );
  assert.equal(results.assignmentGrading({ grading: "manual" }), "manual");
  assert.equal(
    results.assignmentGrading({
      questionIds: [data.QUESTIONS.find((q) => q.options?.length).id],
    }),
    "auto",
  );
});

test("Tự chấm lượt đã nộp, giữ bài tự luận và lượt chưa nộp, không ghi đè điểm giáo viên", () => {
  const auto = {
    id: "teacher-test-auto",
    title: "Đề trắc nghiệm",
    subject: "toan",
    grading: "manual",
    questions: [mc],
    classIds: ["3A"],
  };
  const manual = { ...auto, id: "teacher-test-manual", questions: [mc, essay] };
  const rows = [
    {
      assignmentId: auto.id,
      studentId: "teacher-test-1",
      submitted: true,
      graded: false,
      score: null,
    },
    {
      assignmentId: auto.id,
      studentId: "teacher-test-2",
      submitted: false,
      graded: false,
      score: null,
    },
    {
      assignmentId: manual.id,
      studentId: "teacher-test-3",
      submitted: true,
      graded: false,
      score: null,
    },
  ];
  data.ASSIGNMENTS.push(auto, manual);
  data.ASSIGNMENT_BY_ID[auto.id] = auto;
  data.ASSIGNMENT_BY_ID[manual.id] = manual;
  data.SUBMISSIONS.push(...rows.map((r) => ({ ...r })));
  data.JOINED.push(...rows);
  // Bài làm có sẵn: học sinh 1 chọn đúng đáp án B (vị trí 1) của câu trắc nghiệm.
  sample.ANSWERS[auto.id] = { "teacher-test-1": { [mc.id]: { selected: 1 } } };
  try {
    const expected = results.getSubmissionDetail(rows[0]).total;
    assert.equal(expected, 10);
    results.synchronizeAutomaticGrades();
    assert.equal(auto.grading, "auto");
    assert.equal(rows[0].graded, true);
    assert.equal(rows[0].autoGraded, true);
    assert.equal(rows[0].score, expected);
    assert.equal(rows[1].graded, false);
    assert.equal(rows[2].graded, false);
    assert.equal(
      data.SUBMISSIONS.find((r) => r.studentId === rows[0].studentId).score,
      expected,
    );
    const scores = Object.fromEntries(
      results
        .getSubmissionDetail(rows[0])
        .items.map((it) => [it.question.id, 2.5]),
    );
    assert.equal(
      results.saveSubmissionGrade(rows[0], {
        scores,
        comment: "Giáo viên điều chỉnh",
      }).ok,
      true,
    );
    const persisted = values.get("learnova.grades");
    results.synchronizeAutomaticGrades();
    assert.equal(rows[0].score, 2.5);
    assert.equal(rows[0].autoGraded, false);
    assert.equal(rows[0].comment, "Giáo viên điều chỉnh");
    assert.equal(values.get("learnova.grades"), persisted);
    assert.equal(results.getSubmissionDetail(rows[0]).total, 2.5);
  } finally {
    for (const list of [data.ASSIGNMENTS, data.SUBMISSIONS, data.JOINED]) {
      for (let i = list.length - 1; i >= 0; i--) {
        if ([auto.id, manual.id].includes(list[i].id || list[i].assignmentId))
          list.splice(i, 1);
      }
    }
    delete sample.ANSWERS[auto.id];
    delete data.ASSIGNMENT_BY_ID[auto.id];
    delete data.ASSIGNMENT_BY_ID[manual.id];
  }
});
