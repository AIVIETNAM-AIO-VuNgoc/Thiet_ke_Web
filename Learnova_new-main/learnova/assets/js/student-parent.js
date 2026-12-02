import { getStudentSession } from "./auth.js";

export const PARENT_RELATIONS = ["Mẹ", "Bố", "Ông", "Bà", "Người giám hộ"];
function session() { const me=getStudentSession(); if(!me)throw new Error("Vui lòng đăng nhập tài khoản học sinh.");return me; }
const key=()=>`learnova.student.parentLink:${session().email}`;
const empty=()=>({name:"",relation:"Mẹ",phone:"",email:"",status:"unlinked"});
export function readStudentParent() {
  const me=session(), raw=localStorage.getItem(key());
  if(raw){const value=JSON.parse(raw);return {...empty(),...value,status:["linked","pending","unlinked"].includes(value.status)?value.status:"unlinked"};}
  return me.isDemo ? {name:"Nguyễn Thị Mai",relation:"Mẹ",phone:"0901234567",email:"nguyenthimai@example.com",status:"linked"} : empty();
}
function fields(input) {
  const next={name:String(input.name||"").trim(),relation:input.relation,phone:String(input.phone||"").trim().replace(/[\s.-]/g,""),email:String(input.email||"").trim().toLowerCase()};
  if(next.name.length<2 || next.name.length>100)throw new Error("Nhập họ tên phụ huynh từ 2 đến 100 ký tự.");
  if(!PARENT_RELATIONS.includes(next.relation))throw new Error("Chọn quan hệ với học sinh.");
  if(!/^(?:0\d{9}|\+84\d{9})$/.test(next.phone))throw new Error("Số điện thoại phụ huynh không hợp lệ.");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next.email))throw new Error("Email phụ huynh không hợp lệ.");
  return next;
}
function write(value){try{localStorage.setItem(key(),JSON.stringify(value));}catch{throw new Error("Không lưu được thông tin phụ huynh. Vui lòng thử lại.");}return value;}
export function saveStudentParent(input) {
  const before=readStudentParent(), next=fields(input);
  const changed=Object.keys(next).some(k=>next[k]!==before[k]);
  return write({...next,status:changed?"unlinked":before.status});
}
export function requestStudentParentLink(){
  const parent=readStudentParent();fields(parent);
  if(parent.status!=="unlinked")throw new Error(parent.status==="pending"?"Yêu cầu đang chờ xác nhận.":"Phụ huynh đã được liên kết.");
  return write({...parent,status:"pending",requestedAt:new Date().toISOString()});
}
