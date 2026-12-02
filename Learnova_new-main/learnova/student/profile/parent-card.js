import { PARENT_RELATIONS, readStudentParent, saveStudentParent, requestStudentParentLink } from "../../assets/js/student-parent.js";
import { escapeHTML as esc } from "../../assets/js/data.js";

export function initParentCard(root){
  const card=document.createElement("section");card.className="card pf-parent-card";root.querySelector(".pf-side").prepend(card);
  function render(message=""){
    const parent=readStudentParent(), status={linked:"Đã liên kết",pending:"Chờ xác nhận",unlinked:"Chưa liên kết"}[parent.status];
    card.innerHTML=`<h2 class="card-title">Phụ huynh liên kết</h2><p class="card-sub">Thông tin liên hệ để nhận báo cáo học tập.</p><span class="badge ${parent.status==="pending"?"badge-warning":parent.status==="unlinked"?"badge-neutral":""}">${status}</span><dl class="parent-info"><div><dt>Họ và tên</dt><dd>${esc(parent.name||"Chưa cập nhật")}</dd></div><div><dt>Quan hệ</dt><dd>${esc(parent.relation)}</dd></div><div><dt>Số điện thoại</dt><dd>${esc(parent.phone||"Chưa cập nhật")}</dd></div><div><dt>Email nhận báo cáo</dt><dd>${esc(parent.email||"Chưa cập nhật")}</dd></div></dl><div class="pf-photo-actions"><button class="btn" type="button" id="parent-edit">Chỉnh sửa</button><button class="btn btn-primary" type="button" id="parent-request" ${parent.status!=="unlinked"?"disabled":""}>${parent.status==="pending"?"Đang chờ xác nhận":parent.status==="linked"?"Đã liên kết":"Gửi yêu cầu liên kết"}</button></div><p role="status" class="card-sub" id="parent-status">${esc(message)}</p>`;
    card.querySelector("#parent-edit").onclick=()=>edit(parent);
    card.querySelector("#parent-request").onclick=()=>{try{requestStudentParentLink();render("Đã gửi yêu cầu liên kết, đang chờ phụ huynh xác nhận.");}catch(e){card.querySelector("#parent-status").textContent=e.message;}};
  }
  function edit(parent){
    const dialog=document.createElement("dialog");dialog.className="dialog pf-dialog";
    dialog.innerHTML=`<form id="parent-form"><div class="dialog-head"><h2>Thông tin phụ huynh</h2><button class="dialog-x" type="button" data-close aria-label="Đóng">×</button></div><div class="dialog-body"><p>Thông tin thay đổi cần được liên kết lại.</p><div class="pf-grid"><label class="field">Họ và tên<input class="input" name="name" required maxlength="100" value="${esc(parent.name)}"></label><label class="field">Quan hệ<select class="select" name="relation">${PARENT_RELATIONS.map(r=>`<option ${r===parent.relation?"selected":""}>${esc(r)}</option>`).join("")}</select></label><label class="field">Số điện thoại<input class="input" name="phone" type="tel" required value="${esc(parent.phone)}"></label><label class="field">Email nhận báo cáo<input class="input" name="email" type="email" required value="${esc(parent.email)}"></label></div><p class="pf-error" id="parent-error" role="alert" hidden></p></div><div class="dialog-foot"><button class="btn" type="button" data-close>Hủy</button><button class="btn btn-primary" type="submit">Lưu thông tin</button></div></form>`;
    root.append(dialog);dialog.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>dialog.close());dialog.addEventListener("close",()=>dialog.remove(),{once:true});
    dialog.querySelector("form").onsubmit=e=>{e.preventDefault();try{saveStudentParent(Object.fromEntries(new FormData(e.target)));dialog.close();render("Đã lưu thông tin phụ huynh.");}catch(error){const el=dialog.querySelector("#parent-error");el.textContent=error.message;el.hidden=false;}};
    dialog.showModal();
  }
  try{render();}catch(error){card.textContent=error.message;}
}
