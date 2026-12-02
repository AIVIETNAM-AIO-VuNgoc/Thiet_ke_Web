import * as XLSX from "../../assets/vendor/xlsx.mjs";
import { CLASSES, STUDENTS, validateStudentInput } from "../../assets/js/data.js";

export const HEADERS = ["Họ và tên học sinh", "Mã lớp", "Ngày sinh", "Giới tính", "Họ và tên phụ huynh", "Quan hệ", "Số điện thoại", "Email"];
const text = (value) => String(value ?? "").trim();
const key = (s) => `${s.classId}|${s.dob}|${s.name.toLocaleLowerCase("vi")}`;

export function templateWorkbook() {
  const book = XLSX.utils.book_new();
  const sheet = XLSX.utils.aoa_to_sheet([HEADERS]);
  sheet["!cols"] = [30, 16, 18, 16, 30, 18, 20, 32].map((wch) => ({ wch }));
  // Điện thoại và ngày nhập dưới dạng chữ để giữ nguyên số 0 đầu.
  for (let r = 1; r <= 100; r++) for (const col of [2, 6]) sheet[XLSX.utils.encode_cell({ r, c: col })] = { t: "s", v: "", z: "@" };
  sheet["!ref"] = "A1:H101";
  XLSX.utils.book_append_sheet(book, sheet, "Hoc sinh");
  const guide = XLSX.utils.aoa_to_sheet([
    ["Hướng dẫn nhập học sinh"],
    ["Điền ở trang Hoc sinh từ dòng 2; giữ nguyên 8 tiêu đề. Tối đa 1.000 học sinh/lần."],
    ["Bắt buộc: họ tên học sinh, mã lớp, ngày sinh, giới tính (Nam hoặc Nữ)."],
    ["Ngày sinh: dd/mm/yyyy hoặc yyyy-mm-dd, hoặc ô ngày Excel. Không nhập ngày tương lai."],
    ["Nếu nhập phụ huynh: bắt buộc họ tên, quan hệ (Mẹ/Bố/Ông/Bà/Người giám hộ), số điện thoại."],
    ["Email không bắt buộc; nếu nhập phải đúng định dạng. Điện thoại nhập kiểu Text để giữ số 0 đầu."],
    ["Mỗi học sinh được tự sinh mã. Không nhập công thức. Các dòng trống được bỏ qua."],
    ["Không trùng họ tên, ngày sinh và lớp với dòng khác hoặc học sinh đang có."],
    ["File sai bất kỳ dòng nào sẽ không được thêm. Sửa lỗi và tải lại file."],
    ["Mã lớp", "Tên lớp", "Trạng thái"],
    ...CLASSES.map((c) => [c.code, c.name, c.status]),
  ]);
  guide["!cols"] = [{ wch: 110 }, { wch: 28 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(book, guide, "Huong dan");
  return book;
}

export function downloadStudentTemplate() {
  XLSX.writeFile(templateWorkbook(), "Learnova_mau_hoc_sinh.xlsx");
}

function parseDob(value, date1904) {
  if (typeof value === "number") {
    const date = XLSX.SSF.parse_date_code(value, { date1904 });
    if (!date) return "";
    return `${date.y}-${String(date.m).padStart(2, "0")}-${String(date.d).padStart(2, "0")}`;
  }
  const v = text(value), match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : v;
}

export function validateImportRows(rows, { date1904 = false } = {}) {
  if (!rows.length || HEADERS.some((header, i) => text(rows[0]?.[i]) !== header) || rows[0].slice(8).some((v) => text(v)))
    return { students: [], errors: ["Dòng 1: thiếu hoặc sai tiêu đề cột. Vui lòng dùng file mẫu."] };
  const students = [], errors = [], seen = new Set(STUDENTS.map(key));
  if (rows.length > 10001) return { students, errors: ["File vượt quá giới hạn số dòng."] };
  rows.slice(1).forEach((row, index) => {
    if (!row.some((v) => text(v))) return;
    try {
      if (row.slice(8).some((v) => text(v))) throw new Error("Dữ liệu vượt quá 8 cột của mẫu.");
      const [name, code, dob, gender, parentName, relation, phone, email] = row;
      const c = CLASSES.find((c) => [c.id.toUpperCase(), c.code.toUpperCase()].includes(text(code).toUpperCase()));
      const input = {
        name: text(name), classId: c?.id, dob: parseDob(dob, date1904), gender: text(gender),
        parent: [parentName, relation, phone, email].some((v) => text(v)) ? { name: text(parentName), relation: text(relation), phone: text(phone), email: text(email) } : null,
      };
      const s = validateStudentInput(input);
      if (seen.has(key(s))) throw new Error("Trùng họ tên, ngày sinh và lớp với dòng khác hoặc học sinh đang có.");
      seen.add(key(s)); students.push(input);
    } catch (err) { errors.push(`Dòng ${index + 2}: ${err.message}`); }
  });
  if (students.length > 1000) errors.push("Mỗi lần chỉ nhập tối đa 1.000 học sinh.");
  if (!students.length && !errors.length) errors.push("File chưa có học sinh. Điền thông tin từ dòng 2.");
  return { students, errors };
}

export function readStudentWorkbook(buffer, filename) {
  const bytes = new Uint8Array(buffer);
  const xlsx = /\.xlsx$/i.test(filename), xls = /\.xls$/i.test(filename);
  if (bytes.length > 5 * 1024 * 1024) throw new Error("File không được lớn hơn 5 MB.");
  if (!(xlsx && bytes[0] === 0x50 && bytes[1] === 0x4b) && !(xls && bytes[0] === 0xd0 && bytes[1] === 0xcf))
    throw new Error("Vui lòng chọn file Excel .xlsx hoặc .xls đúng định dạng, không đổi tên từ CSV hay file khác.");
  let book;
  try { book = XLSX.read(bytes, { type: "array", cellFormula: true, sheetRows: 10002 }); }
  catch { throw new Error("Không đọc được file Excel. File có thể bị hỏng hoặc có mật khẩu."); }
  const sheet = book.Sheets[book.SheetNames[0]];
  if (!sheet) throw new Error("File Excel không có trang dữ liệu.");
  if (Object.values(sheet).some((cell) => cell && typeof cell === "object" && (cell.f || cell.t === "e")))
    throw new Error("Trang dữ liệu chứa công thức hoặc ô lỗi. Hãy thay bằng giá trị trước khi nhập.");
  return validateImportRows(XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "", blankrows: true, raw: true }), { date1904: !!book.Workbook?.WBProps?.date1904 });
}
