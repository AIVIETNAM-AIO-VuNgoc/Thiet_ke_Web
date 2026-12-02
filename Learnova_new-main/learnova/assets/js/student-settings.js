import { getStudentSession } from "./auth.js";
export const STUDENT_FONT_SIZES=[{value:"sm",label:"Nhỏ",base:13.5},{value:"md",label:"Vừa",base:14.5},{value:"lg",label:"Lớn",base:16.5},{value:"xl",label:"Rất lớn",base:18}];
export const STUDENT_NOTIFICATIONS=[{key:"assignment",label:"Bài tập mới",desc:"Bài tập và bài kiểm tra giáo viên vừa giao."},{key:"deadline",label:"Nhắc hạn nộp",desc:"Bài sắp đến hạn hoặc đang làm dở."},{key:"result",label:"Điểm và nhận xét",desc:"Kết quả chấm bài và nhận xét của giáo viên."},{key:"invitation",label:"Lời mời và thông tin lớp",desc:"Lời mời tham gia lớp và thông báo của giáo viên."}];
export const defaultStudentSettings=()=>({fontSize:"md",reduceMotion:false,notifications:Object.fromEntries(STUDENT_NOTIFICATIONS.map(n=>[n.key,true]))});
function key(){const me=getStudentSession();if(!me)throw new Error("Vui lòng đăng nhập tài khoản học sinh.");return `learnova.student.settings:${me.email}`;}
function normalize(input){const d=defaultStudentSettings();if(STUDENT_FONT_SIZES.some(f=>f.value===input?.fontSize))d.fontSize=input.fontSize;d.reduceMotion=input?.reduceMotion===true;STUDENT_NOTIFICATIONS.forEach(n=>{d.notifications[n.key]=input?.notifications?.[n.key]!==false;});return d;}
export function getStudentSettings(){try{return normalize(JSON.parse(localStorage.getItem(key())||"null"));}catch{return defaultStudentSettings();}}
export function applyStudentSettings(settings=getStudentSettings()){
  const d=normalize(settings),root=document.documentElement,size=STUDENT_FONT_SIZES.find(f=>f.value===d.fontSize);
  if(d.fontSize==="md")delete root.dataset.font;else root.dataset.font=d.fontSize;
  root.dataset.reduceMotion=String(d.reduceMotion);document.body.style.fontSize=`${size.base}px`;
}
export function saveStudentSettings(input){const next=normalize(input);try{localStorage.setItem(key(),JSON.stringify(next));}catch{throw new Error("Không lưu được cài đặt. Vui lòng thử lại.");}applyStudentSettings(next);window.dispatchEvent(new Event("learnova:student-settings"));return next;}
export function isStudentNoticeEnabled(type){const map={"Bài tập mới":"assignment","Sắp đến hạn":"deadline","Chấm bài":"result","Nhận xét":"result","Cột mốc cây":"result","Lớp học":"invitation","Lời mời vào lớp":"invitation"};return getStudentSettings().notifications[map[type]]!==false;}
