/* ============================================================
   LEARNOVA – DỮ LIỆU CHI TIẾT KẾT QUẢ (đề, bài làm từng câu, điểm từng câu)
   data.js chỉ lưu trạng thái nộp và điểm tổng của mỗi lượt nộp. Module này
   bổ sung phần còn thiếu để giáo viên chấm theo từng câu:
   - buildPaper(a): dựng đề của một bài (từ ngân hàng câu hỏi hoặc từ đề đã soạn).
   - getSubmissionDetail(row): bài làm từng câu của một học sinh. Bài làm mẫu
     được sinh bằng bộ số ngẫu nhiên riêng (không đụng tới bộ số của data.js)
     và luôn khớp với điểm tổng đã có, nên lần nào mở cũng giống nhau.
   - saveSubmissionGrade(row, ...): lưu điểm từng câu + nhận xét, đồng thời cập
     nhật điểm tổng qua saveGrade() để mọi trang khác thấy cùng một con số.
   Cấu trúc bảng tương ứng nằm trong database/schema.sql.
   ============================================================ */
import { ASSIGNMENTS, ASSIGNMENT_BY_ID, JOINED, QUESTIONS, CLASS_BY_ID } from "./data.js";
import { readStore, writeStore, saveGrade } from "./learning.js";

export const DETAIL_KEY = "learnova.results.detail";
export const MAX_SCORE = 10;
const PAPER_SIZE = 5;
const ESSAY_POINTS = 4;
const MIX_PATTERNS = [
  ["mc", "tf", "fill", "mc", "tf"],
  ["mc", "mc", "fill", "tf", "fill"],
  ["tf", "mc", "fill", "mc", "mc"],
  ["mc", "tf", "tf", "fill", "mc"],
];
const LEVEL_ORDER = { "Nhận biết": 0, "Thông hiểu": 1, "Vận dụng": 2 };

/* Đề tự luận cho các bài giáo viên chấm tay (ngân hàng câu hỏi chưa có đúng đề này). */
const ESSAY_PROMPTS = {
  a08: "Viết đoạn văn 5–7 câu tả một người thân của em.",
  a11: "Viết đoạn văn 3–4 câu giới thiệu về gia đình em.",
  a14: "Viết đoạn văn 5–6 câu kể lại một câu chuyện em đã được nghe hoặc đọc.",
  a04: "Một lớp có 24 học sinh xếp thành 4 hàng đều nhau. Hỏi mỗi hàng có bao nhiêu học sinh? Trình bày lời giải.",
  a12: "Một mảnh vườn hình chữ nhật dài 12 m, rộng 8 m. Tính chu vi và diện tích mảnh vườn. Trình bày lời giải.",
  a13: "Write 2 sentences about your school bag.",
  a16: "Write 2 sentences about your pet.",
  a17: "Write 3 sentences about your best friend.",
};
const ESSAY_RUBRIC = {
  van: "Chấm theo tiêu chí: đủ ý, dùng từ gợi tả, câu văn mạch lạc, đúng chính tả.",
  anh: "Chấm theo tiêu chí: đúng ngữ pháp, đủ số câu, từ vựng phù hợp.",
  toan: "Chấm theo tiêu chí: đúng cách giải, đúng kết quả, trình bày rõ ràng.",
};
/* Câu văn mẫu để sinh bài tự luận của học sinh. */
const ESSAY_SENTENCES = {
  a08: [
    "Người em yêu quý nhất trong gia đình là mẹ em.",
    "Mẹ em năm nay đã ngoài ba mươi tuổi.",
    "Mái tóc mẹ đen dài và mượt như dòng suối nhỏ.",
    "Đôi mắt mẹ hiền hậu, lúc nào cũng nhìn em âu yếm.",
    "Mẹ làm việc rất chăm chỉ, tối nào cũng nấu cơm cho cả nhà.",
    "Em rất yêu mẹ và hứa sẽ học thật giỏi để mẹ vui lòng.",
    "Mỗi khi em ốm, mẹ thức suốt đêm chăm sóc em.",
  ],
  a11: [
    "Gia đình em có bốn người: bố, mẹ, em và em gái.",
    "Bố em là kỹ sư, mẹ em là cô giáo.",
    "Cuối tuần cả nhà thường đi công viên chơi.",
    "Em rất yêu quý mọi người trong gia đình.",
  ],
  a14: [
    "Hôm trước em được nghe bà kể chuyện Thạch Sanh.",
    "Thạch Sanh là chàng trai nghèo nhưng rất dũng cảm.",
    "Chàng đã giết chằn tinh và đại bàng để cứu công chúa.",
    "Vua nhường ngôi cho Thạch Sanh vì chàng tốt bụng.",
    "Em rất thích nhân vật Thạch Sanh.",
    "Câu chuyện dạy em phải sống thật thà, dũng cảm.",
  ],
  anh: [
    "I get up at six o’clock.",
    "I brush my teeth and have breakfast.",
    "I go to school at seven.",
    "I study English every day.",
    "I go to bed at nine.",
  ],
  a04: [
    "Bài giải",
    "Số học sinh ở mỗi hàng là:",
    "24 : 4 = 6 (học sinh)",
    "Đáp số: 6 học sinh.",
  ],
  a12: [
    "Bài giải",
    "Chu vi mảnh vườn là: (12 + 8) × 2 = 40 (m)",
    "Diện tích mảnh vườn là: 12 × 8 = 96 (m²)",
    "Đáp số: chu vi 40 m; diện tích 96 m².",
  ],
  a13: ["My school bag is blue.", "It is big.", "I have books and pens in it."],
  a16: ["I have a dog.", "Its name is Lucky."],
  a17: [
    "My best friend is Nam.",
    "He is nine years old.",
    "He likes football.",
  ],
  default: [
    "Em đã đọc kỹ đề bài và làm theo yêu cầu.",
    "Theo em, đây là một bài tập khá thú vị.",
    "Em cố gắng trình bày thật sạch đẹp.",
    "Em sẽ tiếp tục luyện tập để làm bài tốt hơn.",
  ],
};

const round2 = (x) => Math.round(x * 100) / 100;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/* Số ngẫu nhiên cố định theo chuỗi khóa (không dùng chung bộ số của data.js). */
export function hash01(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/* ---------- 1. Dạng câu hỏi & chấm tự động ---------- */
export function kindOf(q) {
  const t = String(q?.type || "");
  if (/tự luận/i.test(t)) return "essay";
  if (/đúng/i.test(t)) return "tf";
  if (/điền/i.test(t)) return "fill";
  if (Array.isArray(q?.options) && q.options.length) return "mc";
  return "fill";
}
export const KIND_LABEL = {
  mc: "Trắc nghiệm",
  tf: "Đúng / Sai",
  fill: "Điền đáp án",
  essay: "Tự luận",
};
const normText = (s) =>
  String(s ?? "")
    .toLowerCase()
    .replace(/[\s]+/g, " ")
    .replace(/[.!?。]+$/u, "")
    .trim();

/* true/false nếu máy chấm được, null nếu cần giáo viên chấm (tự luận hoặc bỏ trống). */
export function isCorrect(q, answer) {
  if (q.kind === "essay") return null;
  if (answer == null || answer.response === "" || answer.response == null)
    return false;
  if (q.kind === "mc") return Number(answer.selected) === Number(q.correct);
  return normText(answer.response) === normText(q.answer);
}
export const correctAnswerText = (q) =>
  q.kind === "mc"
    ? `${String.fromCharCode(65 + q.correct)}. ${q.options[q.correct]}`
    : String(q.answer ?? "");

/* ---------- 2. Dựng đề ---------- */
function normalizeQuestion(q) {
  const kind = kindOf(q);
  return {
    id: q.id,
    q: q.q,
    type: q.type,
    kind,
    topic: q.topic || "",
    level: q.level || "Thông hiểu",
    options: kind === "mc" ? [...(q.options || [])] : undefined,
    correct: kind === "mc" ? Number(q.correct ?? 0) : undefined,
    answer: q.answer,
  };
}
function essayQuestion(a) {
  return normalizeQuestion({
    id: `essay-${a.id}`,
    q: ESSAY_PROMPTS[a.id] ?? `Hoàn thành bài: ${a.title}.`,
    type: "Tự luận",
    topic: a.title,
    level: "Vận dụng",
    answer: ESSAY_RUBRIC[a.subject] ?? ESSAY_RUBRIC.van,
  });
}
function authoredQuestions(a) {
  if (Array.isArray(a.questions) && a.questions.length)
    return a.questions.map(normalizeQuestion);
  if (Array.isArray(a.questionIds) && a.questionIds.length)
    return a.questionIds
      .map((id) => QUESTIONS.find((q) => q.id === id))
      .filter(Boolean)
      .map(normalizeQuestion);
  return [];
}
export function assignmentGrading(a) {
  const questions = authoredQuestions(a);
  return questions.length
    ? questions.some((q) => q.kind === "essay") ? "manual" : "auto"
    : a.grading || "manual";
}

// Giữ nguyên mọi điểm đã lưu, chỉ tự chấm lượt đã nộp có toàn câu khách quan.
export function synchronizeAutomaticGrades() {
  for (const a of ASSIGNMENTS) a.grading = assignmentGrading(a);
  for (const row of JOINED) {
    if (!row.submitted || row.graded) continue;
    const a = ASSIGNMENT_BY_ID[row.assignmentId];
    if (!a || a.grading !== "auto") continue;
    const detail = getSubmissionDetail(row);
    if (!detail.allScored) continue;
    const result = saveSubmissionGrade(row, {
      scores: Object.fromEntries(detail.items.map((it) => [it.question.id, it.score])),
      comment: row.comment || "",
      automatic: true,
    });
    if (!result.ok) break;
  }
}
function pickFromBank(a) {
  const grades = a.grade
    ? [Number(a.grade)]
    : (a.classIds || []).map((id) => CLASS_BY_ID[id]?.grade).filter(Boolean);
  const dist = (q) =>
    grades.length ? Math.min(...grades.map((g) => Math.abs(g - q.grade))) : 0;
  const manual = a.grading === "manual";
  const pool = QUESTIONS.filter(
    (q) => q.subject === a.subject && kindOf(q) !== "essay",
  ).sort(
    (x, y) =>
      dist(x) - dist(y) ||
      hash01(`${a.id}:${x.id}`) - hash01(`${a.id}:${y.id}`),
  );
  // Mỗi đề trộn nhiều dạng câu (trắc nghiệm, đúng/sai, điền đáp án) theo một mẫu cố định theo mã bài.
  const pattern = MIX_PATTERNS[
    Math.floor(hash01(`${a.id}:mix`) * MIX_PATTERNS.length)
  ].slice(0, manual ? PAPER_SIZE - 1 : PAPER_SIZE);
  const used = new Set();
  const list = [];
  for (const kind of pattern) {
    const q =
      pool.find((x) => !used.has(x.id) && kindOf(x) === kind) ??
      pool.find((x) => !used.has(x.id));
    if (!q) continue;
    used.add(q.id);
    list.push(normalizeQuestion(q));
  }
  if (manual || !list.length) list.push(essayQuestion(a));
  return list;
}
/* Câu dễ ít điểm, câu vận dụng nhiều điểm; tổng luôn 10 và đạt được mọi điểm nguyên 0–10. */
function assignPoints(list) {
  const n = list.length;
  const sorted = list
    .map((q, i) => ({ q, i }))
    .sort(
      (x, y) =>
        (x.q.kind === "essay") - (y.q.kind === "essay") ||
        (LEVEL_ORDER[x.q.level] ?? 1) - (LEVEL_ORDER[y.q.level] ?? 1) ||
        x.i - y.i,
    )
    .map((x) => x.q);
  const essays = sorted.filter((q) => q.kind === "essay").length;
  let weights;
  if (n === PAPER_SIZE && essays === 0) weights = [1, 1, 2, 3, 3];
  else if (n === PAPER_SIZE && essays === 1)
    weights = [1, 1, 2, 2, ESSAY_POINTS];
  else if (n === 1) weights = [MAX_SCORE];
  else {
    const base = Math.floor((MAX_SCORE / n) * 100) / 100;
    weights = Array(n).fill(base);
    weights[n - 1] = round2(MAX_SCORE - base * (n - 1));
  }
  return sorted.map((q, i) => ({ ...q, no: i + 1, points: weights[i] }));
}
export function buildPaper(a) {
  const authored = authoredQuestions(a);
  const questions = assignPoints(authored.length ? authored : pickFromBank(a));
  return {
    assignmentId: a.id,
    questions,
    total: MAX_SCORE,
    sig: questions.map((q) => `${q.id}:${q.points}`).join("|"),
  };
}

/* ---------- 3. Sinh bài làm mẫu ---------- */
const FILL_WRONG = ["Không biết", "Em chưa làm được", "—"];
function wrongFill(q, key) {
  const text = String(q.answer ?? "");
  if (/^-?\d+([.,]\d+)?$/.test(text)) {
    const n = Number(text.replace(",", "."));
    return String(
      n +
        (hash01(`${key}:d`) < 0.5 ? -1 : 1) *
          (1 + Math.floor(hash01(`${key}:e`) * 3)),
    );
  }
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length >= 2 && new Set(words).size > 1)
    return [...words.slice(1), words[0]].join(" ");
  return FILL_WRONG[Math.floor(hash01(key) * FILL_WRONG.length)];
}
function essayText(a, key, quality) {
  const pool =
    ESSAY_SENTENCES[a.id] ??
    ESSAY_SENTENCES[a.subject] ??
    ESSAY_SENTENCES.default;
  const n = clamp(Math.round(1 + quality * (pool.length - 1)), 1, pool.length);
  return pool
    .map((s, i) => ({ s, i, r: hash01(`${key}:s${i}`) }))
    .sort((x, y) => x.r - y.r)
    .slice(0, n)
    .sort((x, y) => x.i - y.i)
    .map((x) => x.s)
    .join(" ");
}
/* Chọn tập câu đúng + điểm tự luận sao cho tổng đúng bằng điểm đã có. */
function fitScores(questions, target, key) {
  const autos = questions.filter((q) => q.kind !== "essay");
  const essay = questions.find((q) => q.kind === "essay");
  const eOpts = essay
    ? Array.from({ length: Math.round(essay.points * 2) + 1 }, (_, i) => i / 2)
    : [0];
  const ideal = essay ? (target * essay.points) / MAX_SCORE : 0;
  if (autos.length > 12) {
    // Đề rất dài: chọn tham lam theo thứ tự ngẫu nhiên cố định.
    const picked = new Set();
    let left = target - (essay ? Math.min(essay.points, ideal) : 0);
    [...autos]
      .sort((x, y) => hash01(`${key}:${x.id}`) - hash01(`${key}:${y.id}`))
      .forEach((q) => {
        if (q.points <= left + 1e-9) {
          picked.add(q.id);
          left -= q.points;
        }
      });
    return {
      correct: picked,
      essay: essay ? Math.min(essay.points, ideal) : null,
    };
  }
  let best = null;
  for (let mask = 0; mask < 1 << autos.length; mask++) {
    const base = autos.reduce(
      (s, q, i) => s + ((mask >> i) & 1 ? q.points : 0),
      0,
    );
    for (const e of eOpts) {
      const rank = [
        Math.round(Math.abs(base + e - target) * 1000),
        Math.round(Math.abs(e - ideal) * 1000),
        hash01(`${key}:${mask}:${e}`),
      ];
      const better =
        !best ||
        rank[0] < best.rank[0] ||
        (rank[0] === best.rank[0] &&
          (rank[1] < best.rank[1] ||
            (rank[1] === best.rank[1] && rank[2] < best.rank[2])));
      if (better) best = { mask, e, rank };
    }
  }
  return {
    correct: new Set(
      autos.filter((q, i) => (best.mask >> i) & 1).map((q) => q.id),
    ),
    essay: essay ? best.e : null,
  };
}
function generateAnswers(row, a, paper) {
  const key = `${row.assignmentId}:${row.studentId}`;
  const graded = row.graded && Number.isFinite(row.score);
  let correct, essayScore;
  if (graded) {
    ({ correct, essay: essayScore } = fitScores(
      paper.questions,
      row.score,
      key,
    ));
  } else {
    const p = clamp(
      (a.mean ?? 7) / 10 + (hash01(`${key}:p`) - 0.5) * 0.4,
      0.2,
      0.95,
    );
    correct = new Set(
      paper.questions
        .filter((q) => q.kind !== "essay" && hash01(`${key}:${q.id}`) < p)
        .map((q) => q.id),
    );
    essayScore = null;
  }
  return paper.questions.map((q) => {
    const k = `${key}:${q.id}`;
    let response = "",
      selected = null,
      score = null;
    if (q.kind === "mc") {
      const wrong = q.options.map((_, i) => i).filter((i) => i !== q.correct);
      selected = correct.has(q.id)
        ? q.correct
        : wrong[Math.floor(hash01(k) * wrong.length)];
      response = q.options[selected];
    } else if (q.kind === "tf") {
      response = correct.has(q.id)
        ? q.answer
        : q.answer === "Đúng"
          ? "Sai"
          : "Đúng";
    } else if (q.kind === "fill") {
      response = correct.has(q.id) ? q.answer : wrongFill(q, k);
    } else {
      const quality = graded
        ? (essayScore ?? 0) / q.points
        : 0.35 + hash01(`${k}:q`) * 0.6;
      response = essayText(ASSIGNMENT_BY_ID[row.assignmentId] ?? a, k, quality);
      score = graded ? essayScore : null;
    }
    if (q.kind !== "essay") score = correct.has(q.id) ? q.points : 0;
    return { questionId: q.id, response, selected, score, note: "" };
  });
}

/* ---------- 4. Bài làm chi tiết + điểm đã lưu ---------- */
export const detailKey = (row) => `${row.assignmentId}:${row.studentId}`;
const readSaved = () => readStore(DETAIL_KEY, {});

export function getSubmissionDetail(row) {
  const a = ASSIGNMENT_BY_ID[row.assignmentId] ?? row.a;
  const paper = buildPaper(a);
  const answers = generateAnswers(row, a, paper);
  const saved = readSaved()[detailKey(row)];
  const useSaved =
    saved &&
    row.graded &&
    saved.sig === paper.sig &&
    Math.abs((saved.total ?? -1) - row.score) < 0.01;
  const items = paper.questions.map((q, i) => {
    const ans = answers[i];
    const s = useSaved ? saved.scores?.[q.id] : undefined;
    return {
      question: q,
      response: ans.response,
      selected: ans.selected,
      correct: isCorrect(q, ans),
      score: Number.isFinite(s) ? s : ans.score,
      note: useSaved ? (saved.notes?.[q.id] ?? "") : "",
    };
  });
  const total = round2(items.reduce((t, it) => t + (it.score ?? 0), 0));
  return {
    row,
    assignment: a,
    paper,
    items,
    total,
    allScored: items.every((it) => it.score != null),
    comment: row.comment ?? (useSaved ? (saved.comment ?? "") : ""),
    graded: !!row.graded,
    mismatch:
      row.graded &&
      Number.isFinite(row.score) &&
      Math.abs(total - row.score) > 0.01
        ? row.score
        : null,
  };
}

/* scores: {questionId: số}, notes: {questionId: chữ}. Trả {ok, total} hoặc {ok:false, error}. */
export function saveSubmissionGrade(row, { scores, notes = {}, comment = "", automatic = false }) {
  const a = ASSIGNMENT_BY_ID[row.assignmentId] ?? row.a;
  const paper = buildPaper(a);
  const clean = {};
  for (const q of paper.questions) {
    const v = Number(scores?.[q.id]);
    if (scores?.[q.id] === "" || scores?.[q.id] == null || !Number.isFinite(v))
      return { ok: false, error: `Câu ${q.no} chưa có điểm.` };
    if (v < 0 || v > q.points + 1e-9)
      return {
        ok: false,
        error: `Điểm câu ${q.no} phải từ 0 đến ${q.points}.`,
      };
    clean[q.id] = round2(v);
  }
  const total = round2(Object.values(clean).reduce((t, v) => t + v, 0));
  const all = readSaved();
  all[detailKey(row)] = {
    sig: paper.sig,
    scores: clean,
    notes: Object.fromEntries(
      Object.entries(notes).filter(([, v]) => String(v).trim()),
    ),
    comment: comment.trim(),
    total,
    gradedAt: Date.now(),
  };
  if (!writeStore(DETAIL_KEY, all))
    return { ok: false, error: "Không thể lưu." };
  if (!saveGrade(row, clamp(total, 0, MAX_SCORE), comment.trim(), { automatic }))
    return { ok: false, error: "Không thể lưu điểm tổng." };
  return { ok: true, total };
}

/* Bảng điểm từng câu của cả bài, dùng để xuất CSDL / báo cáo. */
export function exportAnswerRows(rows) {
  const out = [];
  for (const row of rows.filter((r) => r.submitted)) {
    const d = getSubmissionDetail(row);
    for (const it of d.items)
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
