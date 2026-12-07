import { classShareLink } from "../../assets/js/enrollment.js";
import { CLASS_BY_ID, escapeHTML as esc } from "../../assets/js/data.js";
import { qrcode } from "../../assets/vendor/qrcode.mjs";

export function showClassShare(classId) {
  try {
    const url = classShareLink(classId), c = CLASS_BY_ID[classId];
    const qr = qrcode(0, "M");
    qr.addData(url, "Byte"); qr.make();
    const dialog = document.createElement("dialog");
    dialog.className = "dialog";
    dialog.innerHTML = `<div class="dialog-head"><h2>Chia sẻ ${esc(c.name)}</h2><button class="dialog-x" type="button" data-close aria-label="Đóng">×</button></div><div class="dialog-body"><p>Học sinh quét mã QR hoặc mở liên kết, đăng nhập và xác nhận tham gia lớp.</p><figure style="margin:20px auto;text-align:center"><div id="class-share-qr" role="img" aria-label="Mã QR tham gia lớp ${esc(c.name)}" style="width:min(100%,260px);margin:auto">${qr.createSvgTag({cellSize:5,margin:20,scalable:true})}</div><figcaption>Quét mã để tham gia ${esc(c.name)}</figcaption></figure><label for="class-share-url">Liên kết vào lớp</label><input class="input" id="class-share-url" value="${esc(url)}" readonly><p role="status" id="class-share-status"></p></div><div class="dialog-foot"><button class="btn" type="button" id="class-share-download">Tải mã QR</button><button class="btn btn-primary" type="button" id="class-share-copy">Sao chép liên kết</button><button class="btn" type="button" data-close>Đóng</button></div>`;
    document.body.append(dialog);
    dialog.querySelectorAll("[data-close]").forEach(b => b.onclick = () => dialog.close());
    dialog.addEventListener("close", () => dialog.remove(), {once:true});
    dialog.querySelector("#class-share-copy").onclick = async () => {
      try { await navigator.clipboard.writeText(url); dialog.querySelector("#class-share-status").textContent = "Đã sao chép liên kết."; }
      catch { dialog.querySelector("input").select(); dialog.querySelector("#class-share-status").textContent = "Nhấn Ctrl+C để sao chép liên kết đã chọn."; }
    };
    dialog.querySelector("#class-share-download").onclick = () => {
      const count=qr.getModuleCount(), scale=10, canvas=document.createElement("canvas");
      canvas.width=canvas.height=(count+8)*scale;
      const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#000";
      for(let r=0;r<count;r++)for(let col=0;col<count;col++)if(qr.isDark(r,col))ctx.fillRect((col+4)*scale,(r+4)*scale,scale,scale);
      const link=document.createElement("a");link.download=`QR-${c.code.replace(/[^a-z0-9_-]/gi,"_")}.png`;link.href=canvas.toDataURL("image/png");link.click();
    };
    dialog.showModal();
  } catch(error) { window.Learnova.toast(error.message); }
}
