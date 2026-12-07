import test from "node:test";
import assert from "node:assert/strict";
import { parseQuestionsFromText, QUESTION_TYPES } from "../assets/js/question-word.js";

const sample = `Câu 1: 15 + 27 bằng bao nhiêu?
Dạng: Trắc nghiệm
A. 32
B. 42
C. 52
D. 41
Đáp án: B
Lời giải: 15 + 27 = 42.
Câu 2: 12 là số lẻ.
Dạng: Đúng / Sai
Đáp án: Sai
Lời giải: 12 chia hết cho 2.
Câu 3: 6 × 7 = …
Dạng: Điền đáp án
Đáp án: 42
Câu 4: Trình bày cách chăm sóc cây.
Dạng: Tự luận
Đáp án: Tưới nước và cung cấp ánh sáng.
Lời giải: Chấm theo ý chính.
Chấp nhận cách diễn đạt tương đương.`;

test("Đọc đủ bốn dạng, giữ đáp án đúng/sai và lời giải nhiều dòng", () => {
  const questions = parseQuestionsFromText(sample);
  assert.deepEqual(questions.map(q => q.type), QUESTION_TYPES);
  assert.equal(questions[0].correct, 1);
  assert.equal(questions[1].answer, "Sai");
  assert.equal(questions[1].correct, 1);
  assert.equal(questions[2].answer, "42");
  assert.equal(questions[3].options.length, 0);
  assert.match(questions[3].explanation, /Chấp nhận/);
});

test("Chặn toàn bộ file khi thiếu câu hỏi, phương án, đáp án hoặc sai dạng", () => {
  for (const text of ["", "Không phải câu hỏi", sample.replace("D. 41", ""), sample.replace("Đáp án: B", "Đáp án: E"), sample.replace("Đáp án: Sai", "Đáp án: Có"), sample.replace("Đáp án: 42", "Đáp án:"), sample.replace("Dạng: Tự luận", "Dạng: Không rõ")]) {
    assert.throws(() => parseQuestionsFromText(text));
  }
});

test("Giữ tương thích câu trắc nghiệm cũ không có nhãn Dạng và Unicode tổ hợp", () => {
  const questions = parseQuestionsFromText(sample.replace("Dạng: Trắc nghiệm\n", "").normalize("NFD"));
  assert.equal(questions[0].type, QUESTION_TYPES[0]);
  assert.equal(questions.length, 4);
});
