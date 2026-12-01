import { ACCOUNT, fmtScore, pct } from '../../assets/js/data.js';
import { esc, approvedComment } from '../../assets/js/learning.js';
import { chartCard } from './charts.js';
import { className } from './dashboard.js';

export function reportPreview(dashboard,label) {
  document.querySelector('#an-export-dialog')?.remove();
  const dialog=document.createElement('dialog');
  dialog.id='an-export-dialog'; dialog.className='dialog an-export-dialog'; dialog.setAttribute('aria-labelledby','an-export-title');
  dialog.innerHTML=`<div class="dialog-head"><div><h2 id="an-export-title">Xem trước báo cáo</h2><p class="card-sub">Biểu đồ và kết quả theo đúng bộ lọc đang chọn.</p></div><button class="dialog-x" data-close aria-label="Đóng">×</button></div>
    <div class="dialog-body"><article class="an-report">
      <header class="an-report-heading"><span class="an-eyebrow">LEARNOVA · BÁO CÁO HỌC TẬP</span><h1>Kết quả &amp; tiến bộ học tập</h1><p>${esc(label)}</p><p>${esc(ACCOUNT.school)} · Giáo viên ${esc(ACCOUNT.name)}</p></header>
      <div class="stat-grid an-kpis">${dashboard.kpis.map(k=>`<div class="an-report-kpi"><span>${esc(k.label)}</span><strong>${esc(k.value)}</strong><small>${esc(k.note)}</small></div>`).join('')}</div>
      <p class="an-report-method">Tỷ lệ hoàn thành = số lượt đã nộp / tổng lượt giao, gồm cả bài còn mở. Điểm trung bình chỉ tính bài đã chấm, trọng số bằng nhau. Thiếu dữ liệu được ghi rõ trong từng biểu đồ.</p>
      <div class="an-report-charts">${dashboard.charts.map(chartCard).join('')}</div>
      <section class="an-report-results"><h2>Kết quả và nhận xét của giáo viên</h2>
      <table class="table"><thead><tr><th>Học sinh</th><th>Điểm TB</th><th>Hoàn thành</th><th>Nhận xét chung</th></tr></thead><tbody>${dashboard.sums.map(s=>{const comment=approvedComment(s.student.id);return `<tr><td>${esc(s.student.name)}<small>${esc(className(s.student.classId))}</small></td><td>${s.avg == null ? 'Chưa có dữ liệu' : fmtScore(s.avg)}</td><td>${pct(s.completion.rate)}<small>${s.completion.completed}/${s.completion.total} bài</small></td><td>${comment?.approved ? esc(comment.text).replace(/\n/g,'<br>') : 'Chưa có nhận xét đã duyệt'}</td></tr>`;}).join('') || '<tr><td colspan="4">Chưa có dữ liệu học sinh.</td></tr>'}</tbody></table></section>
      <footer class="an-report-footer">Giáo viên: ${esc(ACCOUNT.name)} · Learnova</footer>
    </article></div><div class="dialog-foot"><button class="btn" data-close>Đóng</button><button class="btn btn-primary" data-print>In / Lưu PDF</button></div>`;
  document.body.append(dialog);
  dialog.addEventListener('click',e=>{if(e.target.closest('[data-close]')) dialog.close();if(e.target.closest('[data-print]')) window.print();});
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
}
