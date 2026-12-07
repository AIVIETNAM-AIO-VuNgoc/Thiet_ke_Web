/* ============================================================
   1. Dữ liệu có sẵn nằm trong results-sample.js:
        PAPERS  = đề của từng bài (câu hỏi + điểm)
        ANSWERS = bài làm của từng học sinh
   2. Đọc dữ liệu và ghép lại 
   3. Điểm giáo viên chấm được lưu trong trình duyệt (DETAIL_KEY) và luôn
      được ưu tiên hơn điểm máy chấm.
   Điểm tổng của lượt nộp vẫn do data.js / learning.js 
   ============================================================ */
import { ASSIGNMENTS, ASSIGNMENT_BY_ID, JOINED, QUESTIONS } from "./data.js";
import { readStore, writeStore, saveGrade } from "./learning.js";
import { PAPERS, ANSWERS } from "./results-sample.js";

export const MAX_SCORE = 10; // mỗi bài tối đa 10 điểm
const DETAIL_KEY = "learnova.results.detail"; // điểm từng câu + nhận xét giáo viên đã lưu

export const KIND_LABEL = {
  mc: "Trắc nghiệm",
  tf: "Đúng / Sai",
  fill: "Điền đáp án",
  essay: "Tự luận",
};

const round2 = (x) => Math.round(x * 100) / 100;
const keyOf = (row) => `${row.assignmentId}:${row.studentId}`;
const readSaved = () => readStore(DETAIL_KEY, {});

/* ---------- 1. Câu hỏi & chấm tự động ---------- */

/* Dạng câu hỏi: "mc" | "tf" | "fill" | "essay" (suy ra từ chữ ghi ở mục "Dạng"). */
export function kindOf(q) {
  const type = String(q?.type || "");
  if (/tự luận/i.test(type)) return "essay";
  if (/đúng/i.test(type)) return "tf";
  if (/điền/i.test(type)) return "fill";
  if (q?.options?.length) return "mc";
  return "fill";
}

/* Chuẩn hóa chữ để so đáp án: bỏ khác biệt hoa/thường, khoảng trắng, dấu chấm cuối. */
const normText = (s) =>
  String(s ?? "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.!?。]+$/u, "")
    .trim();

/* true/false nếu máy chấm được; null nếu cần giáo viên chấm (tự luận). */
export function isCorrect(q, answer) {
  if (q.kind === "essay") return null;
  if (!answer?.response) return false; // bỏ trống
  if (q.kind === "mc") return Number(answer.selected) === Number(q.correct);
  return normText(answer.response) === normText(q.answer);
}

export const correctAnswerText = (q) =>
  q.kind === "mc"
    ? `${String.fromCharCode(65 + q.correct)}. ${q.options[q.correct]}`
    : String(q.answer ?? "");

/* ---------- 2. Đề ---------- */

/* Câu hỏi do giáo viên tự soạn cho bài (rỗng nếu bài dùng đề có sẵn). */
function authoredQuestions(a) {
  if (a.questions?.length) return a.questions;
  if (a.questionIds?.length)
    return a.questionIds
      .map((id) => QUESTIONS.find((q) => q.id === id))
      .filter(Boolean);
  return [];
}

/* Bài có câu tự luận thì giáo viên chấm tay, còn lại máy tự chấm. */
export function assignmentGrading(a) {
  const authored = authoredQuestions(a);
  if (!authored.length) return a.grading || "manual";
  return authored.some((q) => kindOf(q) === "essay") ? "manual" : "auto";
}

/* Chia đều 10 điểm cho n câu (câu cuối nhận phần dư để tổng luôn đúng 10). */
function splitPoints(n) {
  const each = Math.floor((MAX_SCORE / n) * 100) / 100;
  const points = Array(n).fill(each);
  points[n - 1] = round2(MAX_SCORE - each * (n - 1));
  return points;
}

/* Câu hỏi tự soạn → cùng dạng với câu trong PAPERS. */
const toPaperQuestion = (q, points) => {
  const kind = kindOf(q);
  return {
    id: q.id,
    kind,
    topic: q.topic || "",
    level: q.level || "Thông hiểu",
    q: q.q,
    options: kind === "mc" ? q.options : undefined,
    correct: kind === "mc" ? Number(q.correct ?? 0) : undefined,
    answer: q.answer,
    points,
  };
};

/* Đề của một bài: { assignmentId, total, questions: [{ no, points, ... }] }. */
export function buildPaper(a) {
  const authored = authoredQuestions(a);
  let questions;
  if (authored.length) {
    // Giáo viên tự soạn đề: chia đều điểm.
    const points = splitPoints(authored.length);
    questions = authored.map((q, i) => toPaperQuestion(q, points[i]));
  } else if (PAPERS[a.id]) {
    // Bài có đề sẵn trong results-sample.js.
    questions = PAPERS[a.id];
  } else {
    // Bài chưa có đề: một câu tự luận 10 điểm để giáo viên tự chấm.
    questions = [
      {
        id: `essay-${a.id}`,
        kind: "essay",
        topic: a.title,
        level: "Vận dụng",
        q: `Hoàn thành bài: ${a.title}.`,
        answer: "Giáo viên chấm theo yêu cầu của bài.",
        points: MAX_SCORE,
      },
    ];
  }
  return {
    assignmentId: a.id,
    total: MAX_SCORE,
    questions: questions.map((q, i) => ({ ...q, no: i + 1 })),
  };
}

/* ---------- 3. Bài làm chi tiết của một học sinh ---------- */

/* Trả về từng câu: đề + bài làm + đúng/sai + điểm, cùng tổng điểm của lượt nộp. */
export function getSubmissionDetail(row) {
  const a = ASSIGNMENT_BY_ID[row.assignmentId] ?? row.a;
  const paper = buildPaper(a);
  const given = ANSWERS[row.assignmentId]?.[row.studentId] ?? {}; // bài làm có sẵn
  const saved = row.graded ? readSaved()[keyOf(row)] : undefined; // điểm giáo viên đã lưu

  const items = paper.questions.map((q) => {
    const raw = given[q.id] ?? {};
    const selected = raw.selected ?? null;
    const response =
      q.kind === "mc" ? (q.options[selected] ?? "") : (raw.text ?? "");
    const correct = isCorrect(q, { response, selected });
    // Điểm máy chấm: câu khách quan đúng = đủ điểm, sai = 0; tự luận lấy điểm có sẵn (nếu đã chấm).
    const auto =
      correct === null ? (raw.score ?? null) : correct ? q.points : 0;
    const teacher = saved?.scores?.[q.id];
    return {
      question: q,
      response,
      selected,
      correct,
      score: Number.isFinite(teacher) ? teacher : auto,
      note: saved?.notes?.[q.id] ?? "",
    };
  });

  const total = round2(items.reduce((sum, it) => sum + (it.score ?? 0), 0));
  return {
    row,
    assignment: a,
    paper,
    items,
    total,
    allScored: items.every((it) => it.score != null),
    comment: row.comment ?? saved?.comment ?? "",
    graded: !!row.graded,
    // Điểm tổng đã lưu khác tổng điểm từng câu → màn hình chấm sẽ nhắc giáo viên rà lại.
    mismatch:
      row.graded &&
      Number.isFinite(row.score) &&
      Math.abs(total - row.score) > 0.01
        ? row.score
        : null,
  };
}

/* ---------- 4. Lưu điểm ---------- */

/* scores: {mã câu: điểm}, notes: {mã câu: chữ}. Trả { ok, total } hoặc { ok: false, error }. */
export function saveSubmissionGrade(
  row,
  { scores, notes = {}, comment = "", automatic = false },
) {
  const paper = buildPaper(ASSIGNMENT_BY_ID[row.assignmentId] ?? row.a);

  // Kiểm tra điểm từng câu: phải có và nằm trong 0 → điểm tối đa của câu.
  const clean = {};
  for (const q of paper.questions) {
    const raw = scores?.[q.id];
    const value = Number(raw);
    if (raw === "" || raw == null || !Number.isFinite(value))
      return { ok: false, error: `Câu ${q.no} chưa có điểm.` };
    if (value < 0 || value > q.points + 1e-9)
      return {
        ok: false,
        error: `Điểm câu ${q.no} phải từ 0 đến ${q.points}.`,
      };
    clean[q.id] = round2(value);
  }

  // Lưu điểm từng câu + nhận xét, rồi cập nhật điểm tổng để mọi trang thấy cùng một số.
  const total = round2(Object.values(clean).reduce((sum, v) => sum + v, 0));
  const all = readSaved();
  all[keyOf(row)] = {
    scores: clean,
    notes: Object.fromEntries(
      Object.entries(notes).filter(([, v]) => String(v).trim()),
    ),
    comment: comment.trim(),
    total,
  };
  if (!writeStore(DETAIL_KEY, all))
    return { ok: false, error: "Không thể lưu." };
  if (!saveGrade(row, total, comment.trim(), { automatic }))
    return { ok: false, error: "Không thể lưu điểm tổng." };
  return { ok: true, total };
}

/* Chấm tự động các lượt đã nộp của bài toàn câu khách quan. Không đụng tới điểm đã có. */
export function synchronizeAutomaticGrades() {
  for (const a of ASSIGNMENTS) a.grading = assignmentGrading(a);
  for (const row of JOINED) {
    if (!row.submitted || row.graded) continue;
    if (ASSIGNMENT_BY_ID[row.assignmentId]?.grading !== "auto") continue;
    const detail = getSubmissionDetail(row);
    if (!detail.allScored) continue;
    const scores = Object.fromEntries(
      detail.items.map((it) => [it.question.id, it.score]),
    );
    const result = saveSubmissionGrade(row, {
      scores,
      comment: row.comment || "",
      automatic: true,
    });
    if (!result.ok) break;
  }
}

/* ---------- 5. Xuất CSDL ---------- */

/* Bảng điểm từng câu của cả bài, dùng để xuất CSDL / báo cáo (assets/database/export-seed.mjs). */
export function exportAnswerRows(rows) {
  const out = [];
  for (const row of rows.filter((r) => r.submitted)) {
    for (const it of getSubmissionDetail(row).items)
      out.push({
        assignmentId: row.assignmentId,
        studentId: row.studentId,
        questionId: it.question.id,
        no: it.question.no,
        points: it.question.points,
        response: it.response,
        selected: it.selected,
        isCorrect: it.correct,
        score: it.score,
        note: it.note,
      });
  }
  return out;
}
