import { getTeacherSession, getStudentSession, findStudentByEmail } from "./auth.js";
import { CLASS_BY_ID, syncEnrollments, nextStudentCode } from "./data.js";

export const ENROLLMENT_KEY = "learnova.enrollment.v1";
const emailKey = value => String(value ?? "").trim().toLowerCase();
function read() {
  const raw = localStorage.getItem(ENROLLMENT_KEY);
  const value = raw === null ? { invitations: [], links: [] } : JSON.parse(raw);
  if (!Array.isArray(value?.invitations) || !Array.isArray(value?.links)) throw new Error("Dữ liệu lời mời bị lỗi. Vui lòng liên hệ hỗ trợ.");
  return value;
}
function write(value) {
  try { localStorage.setItem(ENROLLMENT_KEY, JSON.stringify(value)); }
  catch { throw new Error("Không lưu được lời mời. Kiểm tra quyền lưu trữ và thử lại."); }
  syncEnrollments();
  window.dispatchEvent(new Event("learnova:enrollment"));
}
function activeClass(id) {
  const c = CLASS_BY_ID[id];
  if (!c || c.status !== "Đang hoạt động") throw new Error("Lớp không tồn tại hoặc đã ngừng hoạt động.");
  return c;
}
function teacher() {
  const session = getTeacherSession();
  if (!session) throw new Error("Vui lòng đăng nhập tài khoản giáo viên.");
  return session;
}
function student() {
  const session = getStudentSession();
  if (!session) throw new Error("Vui lòng đăng nhập tài khoản học sinh.");
  return session;
}
export function lookupStudent(email) {
  const address = emailKey(email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) throw new Error("Email học sinh không hợp lệ.");
  const found = findStudentByEmail(address);
  if (!found) throw new Error("Không tìm thấy tài khoản học sinh có email này. Học sinh cần đăng ký trước.");
  return found;
}
export function prepareInvitation(email, classId) {
  activeClass(classId);
  const account = lookupStudent(email);
  const existing = read().invitations.find(i => i.email === account.email && i.classId === classId && ["pending", "accepted"].includes(i.status));
  if (existing) throw new Error(existing.status === "accepted" ? "Học sinh đã tham gia lớp này." : "Học sinh đã có lời mời đang chờ chấp nhận.");
  return { ...account, classId };
}
export function sendInvitations(rows) {
  const sender = teacher();
  if (!rows.length || rows.length > 1000) throw new Error("Mỗi lần gửi từ 1 đến 1.000 lời mời.");
  const seen = new Set();
  const prepared = rows.map(row => {
    const next = prepareInvitation(row.email, row.classId), key = `${next.email}|${next.classId}`;
    if (seen.has(key)) throw new Error("Trùng email và lớp trong danh sách lời mời.");
    seen.add(key); return next;
  });
  const data = read(), now = new Date().toISOString();
  const added = prepared.map(row => ({...row, id:crypto.randomUUID(), teacherEmail:sender.email, teacherName:sender.name || "Giáo viên", status:"pending", createdAt:now}));
  data.invitations.push(...added); write(data); return added;
}
export function teacherInvitations() {
  const sender = teacher();
  return read().invitations.filter(i => i.teacherEmail === sender.email && CLASS_BY_ID[i.classId]).map(withClass);
}
function withClass(invitation) {
  return { ...invitation, className:CLASS_BY_ID[invitation.classId]?.name || "Lớp đã xóa" };
}
export function studentInvitations() {
  const me = student();
  return read().invitations.filter(i => i.email === emailKey(me.email)).map(withClass);
}
export function respondToInvitation(id, accept) {
  const me = student(), data = read();
  const invitation = data.invitations.find(i => i.id === id && i.email === emailKey(me.email));
  if (!invitation) throw new Error("Không tìm thấy lời mời của tài khoản này.");
  if (invitation.status !== "pending") throw new Error("Lời mời này đã được xử lý.");
  if (accept) activeClass(invitation.classId);
  invitation.status = accept ? "accepted" : "declined";
  if (accept) invitation.studentId ||= nextStudentCode();
  invitation.respondedAt = new Date().toISOString();
  write(data); return withClass(invitation);
}
export function classShareLink(classId) {
  const sender = teacher(); activeClass(classId);
  const data = read();
  let link = data.links.find(l => l.classId === classId && l.teacherEmail === sender.email);
  if (!link) { link = {classId, teacherEmail:sender.email, teacherName:sender.name || "Giáo viên", token:crypto.randomUUID()}; data.links.push(link); write(data); }
  const url = new URL("../../student/join/join.html", import.meta.url);
  url.searchParams.set("token", link.token); return url.href;
}
export function sharedClass(token) {
  const link = read().links.find(l => l.token === token);
  if (!link) throw new Error("Liên kết vào lớp không hợp lệ hoặc không còn tồn tại.");
  return { ...link, ...activeClass(link.classId) };
}
export function joinSharedClass(token) {
  const me = student(), info = sharedClass(token), data = read();
  let invitation = data.invitations.find(i => i.email === emailKey(me.email) && i.classId === info.classId && ["pending","accepted"].includes(i.status));
  if (invitation?.status === "accepted") return withClass(invitation);
  if (!invitation) {
    invitation = {id:crypto.randomUUID(), name:me.name, email:emailKey(me.email), classId:info.classId, teacherEmail:info.teacherEmail, teacherName:info.teacherName, createdAt:new Date().toISOString()};
    data.invitations.push(invitation);
  }
  invitation.status = "accepted"; invitation.studentId ||= nextStudentCode(); invitation.respondedAt = new Date().toISOString();
  write(data); return withClass(invitation);
}
export function joinedClasses() {
  return studentInvitations().filter(i => i.status === "accepted" && CLASS_BY_ID[i.classId]).map(i => ({...CLASS_BY_ID[i.classId], teacher:i.teacherName, membershipId:i.id}));
}
