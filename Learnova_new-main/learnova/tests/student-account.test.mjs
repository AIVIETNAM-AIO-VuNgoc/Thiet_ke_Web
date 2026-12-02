import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { signIn, signOut, registerAccount, DEMO_STUDENT, DEMO_TEACHER } from "../assets/js/auth.js";
import { readStudentParent, saveStudentParent, requestStudentParentLink } from "../assets/js/student-parent.js";
import { getStudentSettings, saveStudentSettings, isStudentNoticeEnabled } from "../assets/js/student-settings.js";

const memory=()=>{const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};};
const login=async(role="student")=>{const a=role==="student"?DEMO_STUDENT:DEMO_TEACHER;await signIn({username:a.email,password:a.password,role});};
beforeEach(async()=>{globalThis.localStorage=memory();globalThis.sessionStorage=memory();globalThis.window=new EventTarget();globalThis.document={documentElement:{dataset:{}},body:{style:{}}};await login();});

test("Đổi phụ huynh mất liên kết cũ, yêu cầu lưu chờ xác nhận và không gửi trùng",()=>{
  const original=readStudentParent();assert.equal(original.status,"linked");
  assert.equal(saveStudentParent({...original}).status,"linked");
  assert.equal(saveStudentParent({...original,email:"newparent@example.com"}).status,"unlinked");
  requestStudentParentLink();assert.equal(readStudentParent().status,"pending");
  assert.throws(()=>requestStudentParentLink(),/đang chờ/);
});

test("Chặn liên hệ không hợp lệ, lỗi lưu trữ không làm mất liên kết hiện có",()=>{
  const original=readStudentParent();
  for(const patch of [{phone:"123"},{email:"bad"},{name:""},{relation:"Bạn"}])assert.throws(()=>saveStudentParent({...original,...patch}));
  localStorage.setItem=()=>{throw new Error("quota");};
  assert.throws(()=>saveStudentParent({...original,email:"new@example.com"}),/Không lưu/);
  assert.equal(readStudentParent().status,"linked");
});

test("Cài đặt thực sự áp dụng font/chuyển động và lọc thông báo trên chuông",()=>{
  saveStudentSettings({fontSize:"lg",reduceMotion:true,notifications:{assignment:false,invitation:false}});
  assert.equal(document.documentElement.dataset.font,"lg");assert.equal(document.documentElement.dataset.reduceMotion,"true");
  assert.equal(isStudentNoticeEnabled("Bài tập mới"),false);assert.equal(isStudentNoticeEnabled("Lời mời vào lớp"),false);assert.equal(isStudentNoticeEnabled("Chấm bài"),true);
  assert.equal(getStudentSettings().fontSize,"lg");
});

test("Phụ huynh và cài đặt tách giữa hai học sinh và giáo viên",async()=>{
  saveStudentSettings({fontSize:"xl"});saveStudentParent({...readStudentParent(),email:"private@example.com"});
  const account={name:"Other Student",email:"other@example.com",password:"Student123!",confirmPassword:"Student123!",role:"student"};await registerAccount(account);
  signOut();await signIn({username:account.email,password:account.password,role:"student"});
  assert.equal(readStudentParent().email,"");assert.equal(readStudentParent().status,"unlinked");assert.equal(getStudentSettings().fontSize,"md");
  signOut();await login("teacher");assert.throws(()=>saveStudentParent({}),/học sinh/);assert.throws(()=>saveStudentSettings({}),/Không lưu/);
});
