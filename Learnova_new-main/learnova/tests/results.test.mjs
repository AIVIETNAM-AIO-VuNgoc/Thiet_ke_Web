import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const storage = () => {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
};
globalThis.localStorage = storage();
globalThis.sessionStorage = storage();
globalThis.document = { dispatchEvent() {} };
globalThis.CustomEvent = class {};

const root = new URL("../", import.meta.url);
const data = await import("../assets/js/data.js");
const results = await import("../assets/js/results-data.js");
const { JOINED, ASSIGNMENTS } = data;
// Số liệu gốc, trước khi các kiểm thử bên dưới chấm thêm bài.
const BASE_GRADED = JOINED.filter((r) => r.graded).length;

test("Đề của mọi bài có tổng đúng 10 điểm và mỗi điểm số nguyên 0–10 đều chấm được", () => {
  for (const a of ASSIGNMENTS) {
    const paper = results.buildPaper(a);
    assert.ok(paper.questions.length > 0, a.id);
    const total = paper.questions.reduce((t, q) => t + q.points, 0);
    assert.equal(Math.round(total * 100) / 100, 10, a.id);
    assert.equal(
      paper.questions.some((q) => q.kind === "essay"),
      a.grading === "manual",
      `${a.id}: bài chấm tay có câu tự luận`,
    );
  }
});

test("Bài làm từng câu của mọi bài đã chấm cộng lại đúng điểm tổng hiện có", () => {
  let checked = 0;
  for (const row of JOINED.filter((r) => r.submitted && r.graded)) {
    const detail = results.getSubmissionDetail(row);
    assert.equal(detail.mismatch, null);
    assert.ok(
      Math.abs(detail.total - row.score) < 0.01,
      `${row.assignmentId}/${row.studentId}`,
    );
    checked++;
  }
  assert.ok(checked > 300);
});

test("Bài chưa chấm: máy chấm sẵn câu khách quan, câu tự luận chờ giáo viên", () => {
  const row = JOINED.find(
    (r) => r.assignmentId === "a14" && r.submitted && !r.graded,
  );
  const detail = results.getSubmissionDetail(row);
  assert.equal(detail.allScored, false);
  for (const item of detail.items) {
    if (item.question.kind === "essay") assert.equal(item.score, null);
    else assert.ok(item.score != null);
  }
});

test("Sinh bài làm mẫu lặp lại luôn cho cùng kết quả", () => {
  const row = JOINED.find((r) => r.submitted);
  assert.deepEqual(
    results.getSubmissionDetail(row).items,
    results.getSubmissionDetail(row).items,
  );
});

test("Lưu điểm từng câu cập nhật điểm tổng, trạng thái và nhớ lại điểm đã lưu", () => {
  const row = JOINED.find(
    (r) => r.assignmentId === "a14" && r.submitted && !r.graded,
  );
  const detail = results.getSubmissionDetail(row);
  const scores = Object.fromEntries(
    detail.items.map((i) => [i.question.id, i.score ?? 3]),
  );
  const expected = Object.values(scores).reduce((t, v) => t + v, 0);
  const res = results.saveSubmissionGrade(row, {
    scores,
    notes: {},
    comment: "Bài viết tốt",
  });
  assert.equal(res.ok, true);
  assert.equal(row.graded, true);
  assert.equal(row.score, expected);
  const again = results.getSubmissionDetail(row);
  assert.equal(again.total, expected);
  assert.equal(again.comment, "Bài viết tốt");
});

test("Từ chối điểm vượt mức, âm hoặc bỏ trống câu nào đó", () => {
  const row = JOINED.find(
    (r) => r.assignmentId === "a14" && r.submitted && !r.graded,
  );
  const detail = results.getSubmissionDetail(row);
  const scores = Object.fromEntries(
    detail.items.map((i) => [i.question.id, i.score ?? 1]),
  );
  const essay = detail.items.find((i) => i.question.kind === "essay").question;
  assert.equal(
    results.saveSubmissionGrade(row, {
      scores: { ...scores, [essay.id]: essay.points + 1 },
    }).ok,
    false,
  );
  assert.equal(
    results.saveSubmissionGrade(row, { scores: { ...scores, [essay.id]: -1 } })
      .ok,
    false,
  );
  assert.equal(
    results.saveSubmissionGrade(row, { scores: { ...scores, [essay.id]: "" } })
      .ok,
    false,
  );
  assert.equal(row.graded, false);
});

test("Trang Chi tiết kết quả: đã đăng ký route, có trên sidebar, không còn nút Giao bài / Tạo bài mới", async () => {
  const main = await readFile(new URL("assets/js/main.js", root), "utf8");
  assert.match(main, /results:\s*{\s*title:\s*"Chi tiết kết quả"/);
  const sidebar = await readFile(
    new URL("partials/sidebar/sidebar.html", root),
    "utf8",
  );
  assert.match(sidebar, /data-route="results"/);
  const html = await readFile(
    new URL("teacher/results/results.html", root),
    "utf8",
  );
  assert.doesNotMatch(html, /<button[^>]*>\s*(\+ )?(Giao bài|Tạo bài mới)/);
  assert.doesNotMatch(html, /id="asg-(add|assign)"/);
  const js = await readFile(
    new URL("teacher/results/results.js", root),
    "utf8",
  );
  assert.doesNotMatch(
    js,
    /data-edit-asg|data-clone-asg|data-del-asg|data-assign-id/,
  );
  assert.match(js, /Chấm bài/);
});

test("Database: schema và seed nạp được, khớp dữ liệu giao diện", async (t) => {
  let sqlite;
  try {
    sqlite = await import("node:sqlite");
  } catch {
    return t.skip("Phiên bản Node này chưa có node:sqlite");
  }
  const db = new sqlite.DatabaseSync(":memory:");
  db.exec(await readFile(new URL("assets/database/schema.sql", root), "utf8"));
  db.exec(await readFile(new URL("assets/database/seed.sql", root), "utf8"));
  const one = (sql) => Object.values(db.prepare(sql).get())[0];
  assert.equal(one("SELECT COUNT(*) FROM students"), data.STUDENTS.length);
  assert.equal(one("SELECT COUNT(*) FROM assignments"), ASSIGNMENTS.length);
  assert.equal(one("SELECT COUNT(*) FROM submissions"), JOINED.length);
  assert.equal(
    one("SELECT COUNT(*) FROM submissions WHERE status = 'Đã chấm'"),
    BASE_GRADED,
  );
  assert.equal(db.prepare("PRAGMA foreign_key_check").all().length, 0);
  assert.equal(
    one(`SELECT COUNT(*) FROM (SELECT s.id FROM submissions s
         JOIN submission_answers a ON a.submission_id = s.id
         WHERE s.status = 'Đã chấm' GROUP BY s.id
         HAVING ABS(s.score - SUM(a.score)) > 0.001)`),
    0,
  );
});
