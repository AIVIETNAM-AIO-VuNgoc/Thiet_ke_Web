import * as XLSX from "../../assets/vendor/xlsx.mjs";
import { CLASSES } from "../../assets/js/data.js";
import { prepareInvitation } from "../../assets/js/enrollment.js";

export const HEADERS = ["Email học sinh", "Mã lớp"];
export function templateWorkbook() {
  const book = XLSX.utils.book_new();
  const sheet = XLSX.utils.aoa_to_sheet([HEADERS]);
  sheet["!cols"] = [{wch:40},{wch:24}];
  XLSX.utils.book_append_sheet(book, sheet, "Loi moi");
  const guide = XLSX.utils.aoa_to_sheet([
    ["Hướng dẫn mời học sinh bằng email"],
    ["Điền Email học sinh và Mã lớp ở trang Loi moi từ dòng 2. Giữ nguyên hai tiêu đề."],
    ["Email bắt buộc thuộc tài khoản học sinh đã đăng ký. Tối đa 1.000 lời mời/lần."],
    ["Tài khoản dùng thử: hocsinh@learnova.vn. Một học sinh có thể nhận lời mời ở nhiều lớp."],
    ["Hệ thống chỉ gửi lời mời khi toàn bộ file hợp lệ. Học sinh chấp nhận trong Thông báo rồi mới vào danh sách lớp."],
    [],["Mã lớp", "Tên lớp"], ...CLASSES.filter(c=>c.status === "Đang hoạt động").map(c=>[c.code,c.name])
  ]);
  guide["!cols"] = [{wch:110},{wch:30}];
  XLSX.utils.book_append_sheet(book, guide, "Huong dan");
  return book;
}
export function downloadStudentTemplate() {
  XLSX.writeFile(templateWorkbook(), "mau_moi_hoc_sinh.xlsx");
}
export function readStudentWorkbook(buffer, name) {
  if (!/\.(xlsx|xls|csv)$/i.test(name)) throw new Error("Chọn file Excel hoặc CSV theo mẫu.");
  const book = XLSX.read(buffer, {type:"array"});
  const rows = XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]], {header:1, defval:"", raw:false});
  if (HEADERS.some((h,i)=>String(rows[0]?.[i] || "").trim() !== h)) return {students:[],errors:["File phải có hai cột: Email học sinh, Mã lớp. Hãy tải mẫu mới."]};
  const students=[],errors=[],seen=new Set();
  if (rows.length > 1001) return {students:[],errors:["Mỗi lần nhập tối đa 1.000 lời mời."]};
  rows.slice(1).forEach((row,i)=>{
    if (row.every(v=>!String(v).trim())) return;
    try {
      const code=String(row[1]).trim().toLowerCase(), c=CLASSES.find(c=>c.code.toLowerCase() === code || c.id.toLowerCase() === code);
      if (!c) throw new Error("Mã lớp không tồn tại.");
      const next=prepareInvitation(row[0],c.id), key=`${next.email}|${c.id}`;
      if (seen.has(key)) throw new Error("Trùng email và lớp trong file.");
      seen.add(key); students.push(next);
    } catch(error) {errors.push(`Dòng ${i+2}: ${error.message}`);}
  });
  if (!students.length && !errors.length) errors.push("File chưa có lời mời nào.");
  return {students:errors.length ? [] : students,errors};
}
