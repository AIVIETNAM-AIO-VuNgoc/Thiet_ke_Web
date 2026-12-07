export const QUESTION_TYPES = ["Trắc nghiệm 1 đáp án", "Đúng / Sai", "Điền đáp án", "Tự luận"];

export function downloadSampleWordFile() {
  const link = document.createElement("a");
  link.href = new URL("../templates/mau_cau_hoi_learnova.docx", import.meta.url).href;
  link.download = "mau_cau_hoi_learnova.docx";
  link.click();
}

// Đọc thư mục ZIP trung tâm để hỗ trợ cả DOCX có data descriptor.
export async function extractTextFromWordFile(file) {
  if (file.size > 10 * 1024 * 1024) throw new Error("File tối đa 10 MB.");
  if (/\.docx$/i.test(file.name)) {
    const buffer = await file.arrayBuffer(), view = new DataView(buffer), bytes = new Uint8Array(buffer);
    let end = bytes.length - 22;
    while (end >= Math.max(0, bytes.length - 65557) && view.getUint32(end, true) !== 0x06054b50) end--;
    if (end < 0 || view.getUint32(end, true) !== 0x06054b50) throw new Error("File DOCX không hợp lệ.");
    let offset = view.getUint32(end + 16, true);
    for (let i = 0; i < view.getUint16(end + 10, true); i++) {
      if (view.getUint32(offset, true) !== 0x02014b50) break;
      const method = view.getUint16(offset + 10, true), size = view.getUint32(offset + 20, true);
      const nameLength = view.getUint16(offset + 28, true), extra = view.getUint16(offset + 30, true), comment = view.getUint16(offset + 32, true);
      const name = new TextDecoder().decode(bytes.slice(offset + 46, offset + 46 + nameLength));
      if (name === "word/document.xml") {
        if (view.getUint32(offset + 24, true) > 20 * 1024 * 1024) throw new Error("Nội dung file quá lớn.");
        const local = view.getUint32(offset + 42, true);
        const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
        let content = bytes.slice(start, start + size);
        if (method === 8) content = new Uint8Array(await new Response(new Blob([content]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
        else if (method !== 0) throw new Error("Kiểu nén DOCX chưa được hỗ trợ.");
        const doc = new DOMParser().parseFromString(new TextDecoder().decode(content), "text/xml");
        if (doc.querySelector("parsererror")) throw new Error("Nội dung DOCX bị lỗi.");
        return [...doc.getElementsByTagNameNS("*", "p")].map(p => [...p.getElementsByTagNameNS("*", "t")].map(t => t.textContent).join("")).join("\n");
      }
      offset += 46 + nameLength + extra + comment;
    }
    throw new Error("Không tìm thấy nội dung trong DOCX.");
  }
  if (!/\.(doc|txt)$/i.test(file.name)) throw new Error("Vui lòng chọn file .docx, .doc hoặc .txt theo mẫu.");
  const text = await file.text();
  if (/<(?:html|p|body)\b/i.test(text)) {
    const doc = new DOMParser().parseFromString(text, "text/html");
    return [...doc.querySelectorAll("p, h1, h2, h3, li")].map(p => p.textContent).join("\n");
  }
  if (text.includes("\u0000")) throw new Error("Hãy lưu file Word cũ thành .docx rồi nhập lại.");
  return text;
}

export function parseQuestionsFromText(text) {
  const blocks = String(text).normalize("NFC").split(/(?=^Câu\s+\d+\s*[:.)-])/gim).filter(b => /^Câu\s+\d+/i.test(b.trim()));
  if (!blocks.length) throw new Error("Không tìm thấy câu hỏi. Mỗi câu cần bắt đầu bằng Câu 1:, Câu 2:… như file mẫu.");
  return blocks.map((block, index) => {
    const fail = message => { throw new Error(`Câu ${index + 1}: ${message}`); };
    const q = { q: "", type: "", options: [], answer: "", explanation: "", correct: 0 };
    const lines = block.trim().split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    let section = "q", answer = "";
    for (const original of lines) {
      const line = original.replace(/^Câu\s+\d+\s*[:.)-]\s*/i, "");
      const type = line.match(/^(?:Dạng|Loại)\s*:\s*(.+)$/i);
      if (type) {
        const value = type[1].toLocaleLowerCase("vi");
        q.type = /trắc nghiệm/.test(value) ? QUESTION_TYPES[0] : /đúng.*sai/.test(value) ? QUESTION_TYPES[1] : /điền/.test(value) ? QUESTION_TYPES[2] : /tự luận/.test(value) ? QUESTION_TYPES[3] : "";
        if (!q.type) fail("Dạng câu hỏi không hợp lệ.");
        continue;
      }
      const option = line.match(/^([A-D])[.):\-]\s*(.+)$/i);
      if (option) { q.options[option[1].toUpperCase().charCodeAt(0) - 65] = option[2]; continue; }
      const field = line.match(/^(Đáp án|Lời giải|Hướng dẫn)\s*:\s*(.*)$/i);
      if (field) { section = /^Đáp án$/i.test(field[1]) ? "answer" : "explanation"; }
      const value = field ? field[2] : line;
      if (section === "answer") answer += (answer ? "\n" : "") + value;
      else q[section] += (q[section] ? "\n" : "") + value;
    }
    if (!q.q) fail("Thiếu nội dung câu hỏi.");
    q.type ||= q.options.length ? QUESTION_TYPES[0] : QUESTION_TYPES[2];
    q.answer = answer.trim();
    if (q.type === QUESTION_TYPES[0]) {
      if (Array.from({length:4}, (_, i) => q.options[i]).some(v => !v)) fail("Cần đủ bốn phương án A/B/C/D.");
      if (!/^[A-D]$/i.test(q.answer)) fail("Đáp án trắc nghiệm phải là A, B, C hoặc D.");
      q.correct = q.answer.toUpperCase().charCodeAt(0) - 65;
    } else if (q.type === QUESTION_TYPES[1]) {
      if (!/^(Đúng|Sai)$/i.test(q.answer)) fail("Đáp án phải là Đúng hoặc Sai.");
      q.answer = /^đúng$/i.test(q.answer) ? "Đúng" : "Sai";
      q.correct = q.answer === "Đúng" ? 0 : 1;
      q.options = ["Đúng", "Sai"];
    } else {
      q.options = [];
      if (!q.answer) fail("Thiếu đáp án hoặc hướng dẫn chấm tự luận.");
    }
    return q;
  });
}
