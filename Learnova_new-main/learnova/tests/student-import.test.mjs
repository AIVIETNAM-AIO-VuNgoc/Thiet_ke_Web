import test from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "../assets/vendor/xlsx.mjs";
import { HEADERS, templateWorkbook, readStudentWorkbook, validateImportRows } from "../teacher/students/student-import.js";

const row = (overrides = {}) => Object.assign(["Nguyễn Nhập Excel", "TH-1A", "12/03/2020", "Nam", "Nguyễn Phụ Huynh", "Mẹ", "0901234567", "parent@example.com"], overrides);
function file(rows, modify = () => {}) {
  const book = templateWorkbook();
  book.Sheets["Hoc sinh"] = XLSX.utils.aoa_to_sheet(rows);
  modify(book);
  return XLSX.write(book, { type: "array", bookType: "xlsx" });
}
test("File mẫu là XLSX thật, giữ đủ tiêu đề, có hướng dẫn và từ chối mẫu chưa điền", () => {
  const book = templateWorkbook(), bytes = XLSX.write(book, { type: "array", bookType: "xlsx" });
  assert.deepEqual(book.SheetNames, ["Hoc sinh", "Huong dan"]);
  const result = readStudentWorkbook(bytes, "mau.xlsx");
  assert.equal(result.students.length, 0);
  assert.match(result.errors[0], /chưa có học sinh/);
});
test("Nhập XLSX đọc ngày, mã lớp và giữ số 0 đầu của điện thoại; bỏ dòng trống", () => {
  const result = readStudentWorkbook(file([HEADERS, [], row()]), "hocsinh.xlsx");
  assert.deepEqual(result.errors, []);
  assert.equal(result.students[0].dob, "2020-03-12");
  assert.equal(result.students[0].classId, "1A");
  assert.equal(result.students[0].parent.phone, "0901234567");
  const serial = XLSX.SSF.parse_date_code(43902);
  const numeric = validateImportRows([HEADERS, row({ 2: 43902 })]);
  assert.equal(numeric.students[0].dob, `${serial.y}-${String(serial.m).padStart(2, "0")}-${String(serial.d).padStart(2, "0")}`);
});
test("Báo rõ dòng sai ngày, giới tính, lớp, email, điện thoại và thông tin bắt buộc", () => {
  const invalid = [{ 0: "" }, { 1: "SAI" }, { 2: "30/02/2020" }, { 3: "Khác" }, { 6: "123" }, { 7: "sai" }, { 5: "" }];
  for (const changes of invalid) {
    const result = readStudentWorkbook(file([HEADERS, row(changes)]), "loi.xlsx");
    assert.equal(result.errors.length, 1);
    assert.match(result.errors[0], /Dòng 2:/);
  }
});
test("Chặn sai tiêu đề, trùng dòng, file giả Excel, file hỏng và công thức", () => {
  assert.match(validateImportRows([["Sai cột"], row()]).errors[0], /tiêu đề/);
  assert.match(validateImportRows([HEADERS, row(), row()]).errors[0], /Dòng 3.*Trùng/);
  assert.throws(() => readStudentWorkbook(new TextEncoder().encode("name,class"), "gia.xlsx"), /đúng định dạng/);
  assert.throws(() => readStudentWorkbook(new Uint8Array([0x50, 0x4b, 0, 0]), "hong.xlsx"));
  const formula = file([HEADERS, row()], (b) => { b.Sheets["Hoc sinh"].A2 = { t: "s", v: "Tên", f: '"Tên"' }; });
  assert.throws(() => readStudentWorkbook(formula, "formula.xlsx"), /công thức/);
});
