import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { DEMO_TEACHER, DEMO_STUDENT, signIn, signOut, registerAccount, findStudentByEmail } from "../assets/js/auth.js";
import { CLASSES, STUDENTS, setClassStatus } from "../assets/js/data.js";
import { sendInvitations, respondToInvitation, studentInvitations, classShareLink, joinSharedClass, prepareInvitation, ENROLLMENT_KEY } from "../assets/js/enrollment.js";
import { templateWorkbook, readStudentWorkbook } from "../teacher/students/invitation-import.js";
import * as XLSX from "../assets/vendor/xlsx.mjs";

const storage=()=>{const map=new Map();return{getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k),clear:()=>map.clear()};};
beforeEach(async()=>{globalThis.localStorage=storage();globalThis.sessionStorage=storage();globalThis.window=new EventTarget();await signIn({username:DEMO_TEACHER.email,password:DEMO_TEACHER.password,role:"teacher"});});
const active=()=>CLASSES.filter(c=>c.status==="Đang hoạt động");
const studentLogin=async()=>{signOut();await signIn({username:DEMO_STUDENT.email,password:DEMO_STUDENT.password,role:"student"});};

test("Tra cứu không lộ mật khẩu; gửi lời mời chưa thêm học sinh, chỉ chính học sinh chấp nhận mới vào lớp",async()=>{
  assert.deepEqual(Object.keys(findStudentByEmail(' HOCSINH@LEARNOVA.VN ')).sort(),['email','name']);
  const before=STUDENTS.length,c=active()[0];
  const [invite]=sendInvitations([{email:DEMO_STUDENT.email,classId:c.id}]);
  assert.equal(STUDENTS.length,before);
  assert.throws(()=>prepareInvitation(DEMO_STUDENT.email,c.id),/đang chờ/);
  assert.throws(()=>respondToInvitation(invite.id,true),/học sinh/);
  await studentLogin();assert.equal(studentInvitations().length,1);
  respondToInvitation(invite.id,true);assert.equal(STUDENTS.length,before+1);
  assert.equal(STUDENTS.at(-1).email,DEMO_STUDENT.email);
  assert.equal(STUDENTS.at(-1).dob,'');
  assert.match(STUDENTS.at(-1).id,/^HS\d+$/);
  setClassStatus(c.id,c.status);
  const restored=await import(`../assets/js/data.js?enrollment-restore=${Date.now()}`);
  assert.equal(restored.STUDENTS.filter(s=>s.enrollmentId===invite.id).length,1);
  assert.equal(restored.STUDENTS.find(s=>s.enrollmentId===invite.id).email,DEMO_STUDENT.email);
  assert.throws(()=>respondToInvitation(invite.id,true),/đã được xử lý/);
});

test("Tài khoản khác không nhận/chấp nhận lời mời, từ chối không thêm vào lớp",async()=>{
  const [invite]=sendInvitations([{email:DEMO_STUDENT.email,classId:active()[0].id}]);
  await registerAccount({name:'Student Two',email:'two@example.com',password:'Student123!',confirmPassword:'Student123!',role:'student'});
  signOut();await signIn({username:'two@example.com',password:'Student123!',role:'student'});
  assert.equal(studentInvitations().length,0);assert.throws(()=>respondToInvitation(invite.id,true));
  const before=STUDENTS.length;await studentLogin();respondToInvitation(invite.id,false);assert.equal(STUDENTS.length,before);
});

test("Link ổn định và nhiều lớp: chỉ tham gia khi xác nhận, dùng lại không tạo thành viên trùng",async()=>{
  const [c1,c2]=active();const url=classShareLink(c1.id);assert.equal(classShareLink(c1.id),url);
  const other=classShareLink(c2.id),before=STUDENTS.length;
  await studentLogin();assert.throws(()=>joinSharedClass('invalid'));
  const token=new URL(url).searchParams.get('token');joinSharedClass(token);joinSharedClass(token);joinSharedClass(new URL(other).searchParams.get('token'));
  assert.equal(STUDENTS.length,before+2);assert.equal(studentInvitations().filter(i=>i.status==='accepted').length,2);
});

test("Nhập Excel theo email: mẫu đúng hai cột, chặn email lạ/trùng, không gửi một phần",()=>{
  const c=active()[0],book=templateWorkbook();
  assert.deepEqual(XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]],{header:1})[0],['Email học sinh','Mã lớp']);
  const buffer=rows=>{const b=XLSX.utils.book_new();XLSX.utils.book_append_sheet(b,XLSX.utils.aoa_to_sheet([['Email học sinh','Mã lớp'],...rows]),'Loi moi');return XLSX.write(b,{type:'array',bookType:'xlsx'});};
  const valid=readStudentWorkbook(buffer([[DEMO_STUDENT.email,c.code]]),'test.xlsx');assert.equal(valid.students.length,1);
  const bad=readStudentWorkbook(buffer([[DEMO_STUDENT.email,c.code],['unknown@example.com',c.code]]),'test.xlsx');assert.equal(bad.students.length,0);assert.equal(bad.errors.length,1);
  assert.throws(()=>sendInvitations([{email:DEMO_STUDENT.email,classId:c.id},{email:'unknown@example.com',classId:c.id}]));
  assert.equal(localStorage.getItem(ENROLLMENT_KEY),null);
  assert.throws(()=>sendInvitations([valid.students[0],valid.students[0]]));
});

test("Lỗi lưu trữ không báo thành công hoặc thay đổi danh sách học sinh",()=>{
  const before=STUDENTS.length;localStorage.setItem=()=>{throw new Error('quota');};
  assert.throws(()=>sendInvitations([{email:DEMO_STUDENT.email,classId:active()[0].id}]),/Không lưu/);
  assert.equal(STUDENTS.length,before);
});
