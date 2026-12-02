import { ASSIGNMENT_BY_ID, JOINED, SUBJECTS, QUESTIONS, DEMO_NOW, toISO, assignmentStats, subjectName, fmtDate, fmtScore } from '../../assets/js/data.js';
import { esc, activeClasses, createAssignment, saveGrade } from '../../assets/js/learning.js';

export function mountAssignmentFlows(root, refresh, preset) {
  const dlg = document.createElement('dialog'); dlg.className = 'dialog asg-dialog'; dlg.setAttribute('aria-labelledby','asg-dialog-title'); root.append(dlg);
  let current = null;
  const shell = (title, body, foot = '') => {
    dlg.innerHTML = `<div class="dialog-head"><h2 id="asg-dialog-title">${esc(title)}</h2><button class="dialog-x" data-close aria-label="Đóng">×</button></div><div class="dialog-body">${body}</div><div class="dialog-foot">${foot}<button class="btn" data-close>Đóng</button></div>`;
    if (!dlg.open) dlg.showModal();
  };
  function create() {
    shell('Tạo bài mới', `<form id="asg-create" class="asg-form">
      <label>Tên bài *<input class="input" name="title" required maxlength="180"></label>
      <label>Môn học<select class="select" name="subject">${SUBJECTS.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}</select></label>
      <label>Loại bài<select class="select" name="kind"><option>Bài kiểm tra</option><option>Bài tập</option></select></label>
      <fieldset><legend>Lớp nhận bài *</legend>${activeClasses().map(c => `<label class="check"><input type="checkbox" name="classes" value="${esc(c.id)}" ${root.querySelector('#asg-class').value === c.id ? 'checked' : ''}>${esc(c.name)}</label>`).join('')}</fieldset>
      <label>Hạn nộp *<input class="input" type="date" name="due" min="${toISO(DEMO_NOW)}" value="${toISO(DEMO_NOW)}" required></label>
      <label>Nội dung đề bài *<textarea class="input" name="instructions" required rows="5" maxlength="10000"></textarea></label>
      <p class="muted">Bài được giao và lưu trong trình duyệt. Giáo viên chấm theo thang điểm 10.</p>
      </form>`, '<button class="btn btn-primary" type="submit" form="asg-create">Tạo và giao bài</button>');
  }
  function detail(id) {
    current = ASSIGNMENT_BY_ID[id]; if (!current) return;
    const rows = JOINED.filter(r => r.assignmentId === id), st = assignmentStats(current);
    shell(current.title, `<p>${subjectName(current.subject)} · ${esc(current.kind)} · Lớp ${esc(current.classIds.join(', '))} · Hạn ${fmtDate(current.due)}</p>
      <p>${st.submitted}/${st.expected} đã nộp · ${st.expected-st.submitted} chưa nộp · ${st.pending} chờ chấm</p>
      <div class="asg-work">${esc(current.instructions || 'Chưa có dữ liệu nội dung đề bài. Chưa có dữ liệu đáp án chi tiết cho các bài mẫu.').replace(/\n/g,'<br>')}</div>
      <div class="tabs"><button class="is-active" data-roster="all">Tất cả</button><button data-roster="submitted">Đã nộp</button><button data-roster="missing">Chưa nộp</button></div>
      <div class="table-wrap"><table class="table"><thead><tr><th>Học sinh</th><th>Lớp</th><th>Trạng thái</th><th>Điểm</th><th></th></tr></thead><tbody>${rows.map(r => `<tr data-submitted="${r.submitted}"><td>${esc(r.s.name)}</td><td>${esc(r.s.classId)}</td><td>${r.submitted ? r.graded ? 'Đã chấm' : 'Chờ chấm' : 'Chưa nộp'}</td><td>${fmtScore(r.score)}</td><td>${r.submitted ? `<button class="btn btn-sm" data-work="${r.studentId}">Mở bài</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="5">Chưa có lượt giao bài.</td></tr>'}</tbody></table></div>`, st.pending ? `<button class="btn btn-primary" data-grade="${esc(id)}">Chấm bài chờ (${st.pending})</button>` : '');
  }
  function work(id, studentId) {
    current = ASSIGNMENT_BY_ID[id];
    const row = JOINED.find(r => r.assignmentId === id && r.studentId === studentId && r.submitted); if (!row) return;
    const answers = row.answers ?? [];
    let content = row.response ? esc(row.response).replace(/\n/g,'<br>') : '';
    if (answers.length) content += answers.map(a => { const q = QUESTIONS.find(q => q.id === a.questionId); return `<p><b>${esc(q?.q || a.questionId)}</b><br>Trả lời: ${esc(a.response ?? 'Chưa có dữ liệu')}</p>`; }).join('');
    shell(`Bài làm: ${row.s.name}`, `<p>${esc(current.title)} · Lớp ${esc(row.s.classId)}</p><div class="asg-work">${content || 'Chưa có dữ liệu nội dung bài làm. Dữ liệu mẫu chỉ lưu trạng thái nộp và điểm tổng.'}</div>
      <form id="asg-grade" data-student="${esc(studentId)}" class="asg-form">
      <label>Điểm (0–10)<input class="input" name="score" type="number" min="0" max="10" step="0.1" required value="${row.score ?? ''}"></label>
      <label>Nhận xét bài làm<textarea class="input" name="comment" rows="3" maxlength="2000">${esc(row.comment ?? '')}</textarea></label>
      ${content ? '' : '<p class="muted">Chỉ lưu điểm khi giáo viên đã đối chiếu bài làm ngoài hệ thống.</p>'}</form>`, `<button class="btn" data-detail="${esc(id)}">Danh sách nộp bài</button><button class="btn btn-primary" type="submit" form="asg-grade">Lưu điểm và tiếp tục</button>`);
  }
  function grade(id) {
    const next = JOINED.find(r => r.assignmentId === id && r.submitted && !r.graded);
    if (next) work(id, next.studentId); else { detail(id); window.Learnova.toast('Đã chấm hết bài chờ.'); }
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'asg-add') create();
    else if (b.hasAttribute('data-close')) dlg.close();
    else if (b.dataset.detail) detail(b.dataset.detail);
    else if (b.dataset.grade) grade(b.dataset.grade);
    else if (b.dataset.work) work(current.id, b.dataset.work);
    else if (b.dataset.roster) {
      dlg.querySelectorAll('[data-submitted]').forEach(tr => { tr.hidden = b.dataset.roster !== 'all' && tr.dataset.submitted !== String(b.dataset.roster === 'submitted'); });
      dlg.querySelectorAll('[data-roster]').forEach(x => x.classList.toggle('is-active',x === b));
    }
  });
  dlg.addEventListener('submit', e => {
    e.preventDefault(); const f = e.target; if (!f.reportValidity()) return;
    const values = new FormData(f);
    if (f.id === 'asg-create') {
      const classIds = values.getAll('classes'), title = values.get('title').trim(), instructions = values.get('instructions').trim();
      if (!classIds.length || !title || !instructions) return window.Learnova.toast('Nhập tên, nội dung và chọn ít nhất một lớp.');
      const a = createAssignment({title, instructions, classIds, subject:values.get('subject'), kind:values.get('kind'), due:values.get('due')});
      if (a) { refresh(); detail(a.id); window.Learnova.toast('Đã tạo và lưu bài mới.'); }
    } else if (f.id === 'asg-grade') {
      const row = JOINED.find(r => r.assignmentId === current.id && r.studentId === f.dataset.student);
      if (saveGrade(row, Number(values.get('score')), values.get('comment').trim())) { refresh(); grade(current.id); }
    }
  });
  if (preset?.open === 'create') create();
  else if (preset?.assignmentId) {
    if (preset.open === 'grade') grade(preset.assignmentId);
    else if (preset.open === 'submission') work(preset.assignmentId, preset.studentId);
    else detail(preset.assignmentId);
  }
  return () => { dlg.close(); dlg.remove(); };
}
