import { CLASSES, escapeHTML as esc } from "../../assets/js/data.js";
import { lookupStudent, sendInvitations, teacherInvitations } from "../../assets/js/enrollment.js";

export function initInvitations(root) {
  const dialog=document.createElement("dialog"); dialog.className="dialog"; dialog.id="student-invite-dialog";
  dialog.innerHTML=`<form id="student-invite-form"><div class="dialog-head"><h2>Mời học sinh vào lớp</h2><button type="button" class="dialog-x" data-close aria-label="Đóng">×</button></div><div class="dialog-body"><p>Nhập email tài khoản học sinh, kiểm tra danh tính rồi gửi lời mời. Học sinh chấp nhận trong Thông báo trước khi tham gia lớp.</p><label for="invite-class">Lớp</label><select class="select" id="invite-class" required></select><label for="invite-email">Email học sinh</label><input class="input" type="email" id="invite-email" placeholder="hocsinh@learnova.vn" autocomplete="off" required><div id="invite-match" role="status" style="margin-top:16px"></div><p id="invite-error" class="st-error" role="alert" hidden></p><button type="button" class="btn" id="invite-import">Nhập lời mời từ Excel</button></div><div class="dialog-foot"><button type="submit" class="btn btn-primary" id="invite-submit" disabled>Gửi lời mời</button><button class="btn" type="button" data-close>Đóng</button></div></form>`;
  root.append(dialog);
  const panel=document.createElement("section"); panel.className="card"; panel.id="student-pending-invites";
  (root.querySelector("#st-body")?.closest(".card") || root.firstElementChild).before(panel);
  const email=dialog.querySelector("#invite-email"), match=dialog.querySelector("#invite-match"), submit=dialog.querySelector("#invite-submit"), error=dialog.querySelector("#invite-error");
  function render(){
    try {
      const invitations=teacherInvitations().filter(i=>i.status === "pending"); panel.hidden=!invitations.length;
      panel.innerHTML=`<h2 class="card-title">Lời mời đang chờ chấp nhận (${invitations.length})</h2><div class="table-wrap"><table class="table"><thead><tr><th>Học sinh</th><th>Email</th><th>Lớp</th><th>Trạng thái</th></tr></thead><tbody>${invitations.map(i=>`<tr><td>${esc(i.name)}</td><td>${esc(i.email)}</td><td>${esc(i.className)}</td><td>Chờ học sinh chấp nhận</td></tr>`).join("")}</tbody></table></div>`;
    } catch(e){panel.hidden=false;panel.textContent=e.message;}
  }
  let selected=null;
  email.addEventListener("input",()=>{
    selected=null;submit.disabled=true;error.hidden=true;match.replaceChildren();
    if (!email.value.trim() || !email.validity.valid) return;
    try {
      selected=lookupStudent(email.value);
      match.innerHTML=`<div class="card"><strong>${esc(selected.name)}</strong><p>${esc(selected.email)}</p><small>Đã tìm thấy tài khoản học sinh.</small></div>`;
      submit.disabled=false;
    } catch(e) { match.textContent=e.message; }
  });
  dialog.querySelector("form").addEventListener("submit",event=>{
    event.preventDefault();error.hidden=true;
    if (!selected || selected.email !== email.value.trim().toLowerCase()) return;
    try {sendInvitations([{email:selected.email,classId:dialog.querySelector("#invite-class").value}]);dialog.close();render();window.Learnova.toast("Đã gửi lời mời. Học sinh cần chấp nhận để vào lớp.");}
    catch(e){error.textContent=e.message;error.hidden=false;}
  });
  dialog.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>dialog.close());
  dialog.querySelector("#invite-import").onclick=()=>{dialog.close();root.querySelector("#st-import-open").click();};
  window.addEventListener("learnova:enrollment",render); window.addEventListener("storage",render); render();
  return {
    open(){dialog.querySelector("form").reset();selected=null;submit.disabled=true;error.hidden=true;match.replaceChildren();dialog.querySelector("#invite-class").innerHTML=CLASSES.filter(c=>c.status==="Đang hoạt động").map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("");const current=root.querySelector("#st-class").value;if(current)dialog.querySelector("#invite-class").value=current;dialog.showModal();},
    destroy(){window.removeEventListener("learnova:enrollment",render);window.removeEventListener("storage",render);if(dialog.open)dialog.close();dialog.remove();panel.remove();}
  };
}
