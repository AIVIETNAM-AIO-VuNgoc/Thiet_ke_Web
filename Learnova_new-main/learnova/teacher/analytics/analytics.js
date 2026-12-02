import { ACCOUNT, CLASSES, SUBJECTS, STUDENTS, STUDENT_BY_ID, LINK_LABEL, RESULT_LEVELS, PERIODS, REPORT_CONTENT, REPORT_CHANNELS, WEEKS,
  studentsOf, query, summarize, studentSummary, periodFrom, isWatch, buildComment, levelOf, fmtScore, fmtDate, fmtDateTime, pct,
  subjectName, weekIndexOf, parentLinkStats, demoNow, DEMO_NOW, toISO } from "../../assets/js/data.js";
import { getLog, addLog } from "../../assets/js/reports.js";

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const SUB_COLOR = { toan: "var(--color-subject-toan)", van: "var(--color-subject-van)", anh: "var(--color-subject-anh)" };
const LEVEL_COLOR = { tot: "var(--color-level-tot)", dat: "var(--color-level-dat)", chua: "var(--color-level-chua)" };
const LEVEL_BADGE = { tot: "", dat: "badge-neutral", chua: "badge-danger" };
const LINK_BADGE = { linked: "", pending: "badge-warning", none: "badge-neutral" };
const scoreCls = (v) => (v == null ? "" : v >= 8.5 ? "is-good" : v < 5 ? "is-bad" : "");

export function init(root) {
  const $ = (s) => root.querySelector(s);
  const dlg = $("#an-dialog");
  const state = { classId: "", studentId: "", subject: "", period: "30", selected: new Set() };
  let target = null;            // người nhận đang mở trong hộp thoại gửi

  /* ---------- bộ lọc ---------- */
  $("#an-class").innerHTML = `<option value="">Tất cả lớp</option>` + CLASSES.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("");
  $("#an-subject").innerHTML = `<option value="">Tất cả môn</option>` + SUBJECTS.map((s) => `<option value="${s.id}">${s.name}</option>`).join("");
  $("#an-period").innerHTML = PERIODS.map((p) => `<option value="${p.id}" ${p.id === state.period ? "selected" : ""}>${p.label}</option>`).join("");
  function fillStudents() {
    const list = state.classId ? studentsOf(state.classId) : [];
    $("#an-student").innerHTML = `<option value="">Tất cả học sinh</option>` + list.map((s) => `<option value="${s.id}">${s.name}</option>`).join("");
    $("#an-student").disabled = !state.classId;
    $("#an-student").value = state.studentId;
  }
  function syncControls() { $("#an-class").value = state.classId; fillStudents(); $("#an-subject").value = state.subject; $("#an-period").value = state.period; }

  /* ---------- tính toán ---------- */
  function compute() {
    const from = periodFrom(state.period);
    const rows = query({ classId: state.classId, studentId: state.studentId, subject: state.subject, from });
    const scope = state.studentId ? [STUDENT_BY_ID[state.studentId]] : state.classId ? studentsOf(state.classId) : STUDENTS;
    const by = new Map();
    for (const r of rows) { if (!by.has(r.studentId)) by.set(r.studentId, []); by.get(r.studentId).push(r); }
    const sums = scope.map((s) => { const x = summarize(by.get(s.id) || []); return { student: s, ...x, level: levelOf(x.avg) }; });
    return { rows, scope, sums, all: summarize(rows) };
  }
  const periodLabel = () => PERIODS.find((p) => p.id === state.period).label.toLowerCase();
  const scopeLabel = () => state.studentId ? STUDENT_BY_ID[state.studentId].name : state.classId ? `Lớp ${state.classId}` : "Tất cả các lớp";

  /* ---------- vẽ từng khối ---------- */
  function renderKpis({ all, sums }) {
    const single = !!state.studentId, s0 = sums[0];
    const rated = sums.filter((x) => x.level), tot = rated.filter((x) => x.level.id === "tot").length;
    const cards = single ? [
      ["Điểm trung bình", fmtScore(all.avg), `${all.scoredCount} bài đã chấm · thang 10`],
      ["Tỷ lệ nộp bài", pct(all.rate), `${all.submitted}/${all.total} bài`],
      ["Mức đánh giá", s0.level?.label ?? "Chưa có điểm", "Theo điểm trung bình"],
      ["Bài chưa nộp", s0.missing, "Đã quá hạn nộp"],
    ] : [
      ["Điểm trung bình", fmtScore(all.avg), `${all.scoredCount} bài đã chấm · thang 10`],
      ["Tỷ lệ nộp bài", pct(all.rate), `${all.submitted}/${all.total} lượt nộp`],
      ["Hoàn thành tốt", rated.length ? pct(tot / rated.length) : "—", `${tot}/${rated.length} học sinh`],
      ["Cần quan tâm", sums.filter(isWatch).length, "Điểm TB < 5 hoặc quá hạn ≥ 2 bài"],
    ];
    $("#an-kpis").innerHTML = cards.map(([l, v, n]) => `<div class="card stat-card"><div class="stat-label">${l}</div><div class="stat-value" ${String(v).length > 8 ? 'style="font-size:22px;line-height:1.6"' : ""}>${v}</div><div class="stat-note">${n}</div></div>`).join("");
  }
  function renderSubjects({ all }) {
    $("#an-subjects").innerHTML = SUBJECTS.map((s) => {
      const v = all.bySubject[s.id].avg, dim = state.subject && state.subject !== s.id;
      return `<div class="an-sbar ${dim ? "is-dim" : ""}"><span>${s.name}</span><i><b style="width:${v == null ? 0 : v * 10}%;background:${SUB_COLOR[s.id]}"></b></i><strong>${fmtScore(v)}</strong></div>`;
    }).join("");
  }
  function renderLevels({ sums }) {
    const rated = sums.filter((x) => x.level), n = rated.length;
    if (!n) { $("#an-levels").innerHTML = `<p class="card-sub" style="margin-top:16px">Chưa có điểm trong phạm vi này.</p>`; return; }
    const cnt = Object.fromEntries(RESULT_LEVELS.map((l) => [l.id, rated.filter((x) => x.level.id === l.id).length]));
    $("#an-levels").innerHTML = `<div class="an-stack">${RESULT_LEVELS.map((l) => `<span style="width:${(cnt[l.id] / n) * 100}%;background:${LEVEL_COLOR[l.id]}" title="${l.label}"></span>`).join("")}</div>
      <ul class="an-lv-list">${RESULT_LEVELS.map((l) => `<li><span class="an-dot" style="background:${LEVEL_COLOR[l.id]}"></span>${l.label}<em>${cnt[l.id]} học sinh · ${Math.round((cnt[l.id] / n) * 100)}%</em></li>`).join("")}</ul>`;
  }
  function renderTrend() {
    const rows = query({ classId: state.classId, studentId: state.studentId, subject: state.subject });
    const subs = state.subject ? SUBJECTS.filter((s) => s.id === state.subject) : SUBJECTS;
    const W = 640, H = 230, L = 36, R = 16, T = 14, B = 30;
    const x = (i) => L + (i * (W - L - R)) / (WEEKS.length - 1), y = (v) => T + ((10 - Math.min(10, Math.max(3, v))) / 7) * (H - T - B);
    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Biểu đồ điểm trung bình theo tuần">`;
    [4, 6, 8, 10].forEach((t) => { svg += `<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}" stroke="var(--color-border)"/><text x="${L - 8}" y="${y(t) + 4}" text-anchor="end">${t}</text>`; });
    WEEKS.forEach((w, i) => { svg += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${w.label}</text>`; });
    const series = subs.map((s) => ({ name: s.name, color: SUB_COLOR[s.id], rs: rows.filter((r) => r.a.subject === s.id) }));
    if (state.studentId && !state.subject) series.unshift({ name: "Điểm TB chung", color: "var(--color-primary-dark)", rs: rows });   // 1 học sinh: thêm đường tổng
    for (const s of series) {
      const pts = WEEKS.map((_, i) => summarize(s.rs.filter((r) => weekIndexOf(r.a.due) === i)).avg);
      const seg = pts.map((v, i) => (v == null ? null : [x(i), y(v), v])).filter(Boolean);
      if (seg.length > 1) svg += `<polyline fill="none" stroke="${s.color}" stroke-width="2.5" stroke-linejoin="round" points="${seg.map((p) => `${p[0]},${p[1]}`).join(" ")}"/>`;
      seg.forEach((p) => { svg += `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${s.color}"><title>${s.name}: ${fmtScore(p[2])}</title></circle>`; });
    }
    $("#an-trend").innerHTML = svg + "</svg>";
    $("#an-trend-legend").innerHTML = series.map((s) => `<span><i class="an-dot" style="background:${s.color}"></i>${s.name}</span>`).join("");
  }

  function renderTable(c) {
    const t = $("#an-table"), title = $("#an-table-title"), sub = $("#an-table-sub"), actions = $("#an-table-actions"), extra = $("#an-student-extra");
    extra.innerHTML = ""; actions.innerHTML = "";
    const subHead = SUBJECTS.map((s) => `<th class="num">${s.name}</th>`).join("");
    const subCells = (b) => SUBJECTS.map((s) => `<td class="num ${scoreCls(b[s.id].avg)}">${fmtScore(b[s.id].avg)}</td>`).join("");

    if (state.studentId) {                       // 1 học sinh: liệt kê từng bài
      const s = STUDENT_BY_ID[state.studentId], sum = c.sums[0], p = s.parent;
      title.textContent = `Kết quả của ${s.name}`; sub.textContent = `Lớp ${s.classId} · ${s.id} · ${periodLabel()}`;
      extra.innerHTML = `<div class="an-extra"><div><h3>Phụ huynh liên kết</h3>${p ? `<b>${esc(p.name)}</b> (${esc(p.relation)})<br><span class="muted">${esc(p.phone)} · ${esc(p.email)}</span>` : '<span class="muted">Chưa có thông tin phụ huynh</span>'}
          <div style="margin-top:8px"><span class="badge ${LINK_BADGE[s.link]}">${LINK_LABEL[s.link]}</span></div></div>
        <div><h3>Nhận xét tự động</h3>${esc(buildComment(studentSummary(s.id, { from: periodFrom(state.period) })))}</div></div>`;
      const list = [...c.rows].sort((a, b) => b.a.due.localeCompare(a.a.due));
      t.innerHTML = `<thead><tr><th>Bài</th><th>Môn</th><th>Hạn nộp</th><th>Trạng thái</th><th class="num">Điểm</th></tr></thead><tbody>${list.map((r) => {
        const st = r.submitted ? (r.graded ? "Đã chấm" : "Chờ chấm") : (r.a.due < toISO(DEMO_NOW) ? "Chưa nộp (quá hạn)" : "Chưa nộp");
        return `<tr><td>${esc(r.a.title)}</td><td>${subjectName(r.a.subject)}</td><td>${fmtDate(r.a.due)}</td><td>${st}</td><td class="num ${scoreCls(r.score)}">${fmtScore(r.score)}</td></tr>`; }).join("")
        || `<tr><td colspan="5" class="muted" style="text-align:center;padding:24px">Chưa có bài trong phạm vi này.</td></tr>`}</tbody>`;
      void sum; return;
    }
    if (state.classId) {                         // 1 lớp: từng học sinh
      title.textContent = `Kết quả từng học sinh – Lớp ${state.classId}`; sub.textContent = `Chọn học sinh để xem chi tiết hoặc gửi kết quả cho phụ huynh · ${periodLabel()}`;
      const n = state.selected.size;
      actions.innerHTML = `<button class="btn btn-sm" data-send-selected ${n ? "" : "disabled"}>Gửi cho phụ huynh${n ? ` (${n} đã chọn)` : ""}</button>`;
      t.innerHTML = `<thead><tr><th><input type="checkbox" data-sel-all aria-label="Chọn tất cả" ${n === c.sums.length && n ? "checked" : ""}></th><th>Học sinh</th>${subHead}<th class="num">TB chung</th><th class="num">Nộp bài</th><th>Mức đánh giá</th><th>Phụ huynh</th><th></th></tr></thead><tbody>${c.sums.map((x) => `<tr>
        <td><input type="checkbox" data-sel="${x.student.id}" ${state.selected.has(x.student.id) ? "checked" : ""} aria-label="Chọn ${esc(x.student.name)}"></td>
        <td><button class="an-link" data-view-student="${x.student.id}">${x.student.name}</button><small>${x.student.id}</small></td>${subCells(x.bySubject)}
        <td class="num ${scoreCls(x.avg)}">${fmtScore(x.avg)}</td><td class="num">${pct(x.rate)}</td>
        <td>${x.level ? `<span class="badge ${LEVEL_BADGE[x.level.id]}">${x.level.label}</span>` : "—"}</td>
        <td><span class="badge ${LINK_BADGE[x.student.link]}">${LINK_LABEL[x.student.link]}</span></td>
        <td><button class="btn btn-sm" data-send-one="${x.student.id}">Gửi</button></td></tr>`).join("")}</tbody>`;
      return;
    }
    title.textContent = "Kết quả theo lớp"; sub.textContent = `So sánh các lớp · ${periodLabel()}`;
    t.innerHTML = `<thead><tr><th>Lớp</th><th class="num">Sĩ số</th>${subHead}<th class="num">TB chung</th><th class="num">Nộp bài</th><th>Phụ huynh liên kết</th><th></th></tr></thead><tbody>${CLASSES.map((cl) => {
      const sm = summarize(c.rows.filter((r) => r.s.classId === cl.id)), l = parentLinkStats(studentsOf(cl.id));
      return `<tr><td>${esc(cl.name)}</td><td class="num">${l.total}</td>${subCells(sm.bySubject)}<td class="num ${scoreCls(sm.avg)}">${fmtScore(sm.avg)}</td><td class="num">${pct(sm.rate)}</td>
        <td>${l.linked}/${l.total} (${Math.round((l.linked / l.total) * 100)}%)</td><td><button class="btn btn-sm" data-view-class="${cl.id}">Xem lớp</button></td></tr>`; }).join("")}</tbody>`;
  }

  function renderWatch({ sums }) {
    const list = sums.filter(isWatch).sort((a, b) => (a.avg ?? 11) - (b.avg ?? 11)).slice(0, 6);
    $("#an-watch").innerHTML = list.map((x) => {
      const why = [x.avg != null && x.avg < 5 ? `Điểm TB ${fmtScore(x.avg)}` : "", x.missing >= 2 ? `${x.missing} bài quá hạn chưa nộp` : ""].filter(Boolean).join(" · ");
      return `<li><div><button class="an-link" data-view-student-full="${x.student.id}">${x.student.name}</button><small>Lớp ${x.student.classId} · ${why}</small></div>
        <button class="btn btn-sm" data-send-one="${x.student.id}">Gửi PH</button></li>`; }).join("") || `<li class="empty">Không có học sinh cần quan tâm trong phạm vi này.</li>`;
  }
  function renderHistory() {
    $("#an-history").innerHTML = getLog().slice(0, 5).map((e) => `<li><div><b>${esc(e.scope)}</b> · ${e.count} phụ huynh${e.skipped ? ` <span class="muted">(bỏ qua ${e.skipped})</span>` : ""}
      <small>${fmtDateTime(e.at)} · ${esc(e.content.join(", "))} · ${esc(e.channels.join(", "))}</small></div><span class="badge">Đã gửi</span></li>`).join("") || `<li class="empty">Chưa gửi lần nào.</li>`;
  }
  function render() {
    const c = compute();
    $("#an-scope-label").textContent = `${scopeLabel()} · ${periodLabel()}`;
    $("#an-send-top-label").textContent = state.studentId ? "Gửi cho phụ huynh của em" : state.classId ? `Gửi cả ${`Lớp ${state.classId}`} cho phụ huynh` : "Gửi kết quả cho phụ huynh";
    renderKpis(c); renderSubjects(c); renderLevels(c); renderTrend(); renderTable(c); renderWatch(c); renderHistory();
  }

  /* ---------- hộp thoại: gửi kết quả cho phụ huynh ---------- */
  function previewHTML(student) {
    const sum = studentSummary(student.id, { from: periodFrom(state.period) });
    const on = new Set([...dlg.querySelectorAll("[name=content]:checked")].map((i) => i.value));
    const note = dlg.querySelector("#an-note")?.value.trim();
    let h = `<p>Kính gửi phụ huynh em <b>${esc(student.name)}</b> (Lớp ${student.classId}),</p><p>Kết quả học tập – ${periodLabel()}:</p>`;
    if (on.has("scores")) h += `<table>${SUBJECTS.map((s) => `<tr><td>${s.name}</td><td>${fmtScore(sum.bySubject[s.id].avg)}</td></tr>`).join("")}</table>`;
    if (on.has("level")) h += `<p>Mức đánh giá: <b>${sum.level?.label ?? "Chưa có điểm"}</b> (điểm TB ${fmtScore(sum.avg)})</p>`;
    if (on.has("missing")) h += `<p>Bài chưa nộp (quá hạn): <b>${sum.missing}</b></p>`;
    if (on.has("comment")) h += `<p><i>${esc(buildComment(sum))}</i></p>`;
    if (note) h += `<p>Lời nhắn của giáo viên: ${esc(note)}</p>`;
    return h + `<p>Trân trọng,<br>${esc(ACCOUNT.name)} – ${esc(ACCOUNT.school)}</p>`;
  }
  function openSend(t) {
    target = t;
    const rec = t.ids.map((id) => STUDENT_BY_ID[id]);
    const ok = rec.filter((s) => s.link === "linked"), pend = rec.filter((s) => s.link === "pending"), none = rec.filter((s) => s.link === "none");
    const locked = ACCOUNT.plan !== "pro";
    $("#an-d-sub").textContent = `${t.label} · ${periodLabel()}`;
    $("#an-d-body").innerHTML = `
      ${locked ? `<div class="an-lock">Tính năng gửi kết quả cho phụ huynh thuộc gói Pro. <a href="#/billing">Xem gói dịch vụ</a></div>` : ""}
      <div><span class="an-d-label">Người nhận</span><div class="an-chips">
        <span class="an-chip">${ok.length} phụ huynh sẽ nhận</span>
        ${pend.length ? `<span class="an-chip warn">${pend.length} chờ xác nhận – bỏ qua</span>` : ""}
        ${none.length ? `<span class="an-chip off">${none.length} chưa có thông tin – bỏ qua</span>` : ""}</div>
        ${ok.length ? "" : `<p class="card-sub" style="margin-top:8px">Chưa có phụ huynh đã liên kết. Hãy mời phụ huynh ở trang Danh sách học sinh.</p>`}</div>
      <div><span class="an-d-label">Nội dung gửi</span><div class="an-opts">${REPORT_CONTENT.map((o) => `<label class="check"><input type="checkbox" name="content" value="${o.id}" checked> ${o.label}</label>`).join("")}</div></div>
      <div><span class="an-d-label">Kênh gửi</span><div class="an-opts">${REPORT_CHANNELS.map((o) => `<label class="check"><input type="checkbox" name="channel" value="${o.id}" checked> ${o.label}</label>`).join("")}</div></div>
      <div><label class="an-d-label" for="an-note">Lời nhắn của giáo viên (không bắt buộc)</label><textarea class="input an-note" id="an-note" maxlength="300" placeholder="Ví dụ: Cô cảm ơn phụ huynh đã đồng hành cùng con."></textarea></div>
      <div><span class="an-d-label">Xem trước${ok[0] ? ` – gửi tới phụ huynh em ${esc(ok[0].name)}` : ""}</span><div class="an-preview" id="an-preview">${previewHTML(ok[0] ?? rec[0])}</div></div>`;
    $("#an-d-send").disabled = locked || !ok.length;
    target.ok = ok; target.total = rec.length;
    if (!dlg.open) dlg.showModal();
  }
  const refreshPreview = () => { if (target) $("#an-preview").innerHTML = previewHTML(target.ok[0] ?? STUDENT_BY_ID[target.ids[0]]); };
  dlg.addEventListener("input", refreshPreview);
  dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("[data-close]")) dlg.close(); if (e.target.closest("a")) dlg.close(); });
  $("#an-d-send").addEventListener("click", () => {
    const content = [...dlg.querySelectorAll("[name=content]:checked")].map((i) => REPORT_CONTENT.find((o) => o.id === i.value).label);
    const channels = [...dlg.querySelectorAll("[name=channel]:checked")].map((i) => REPORT_CHANNELS.find((o) => o.id === i.value).label);
    if (!content.length || !channels.length) { window.Learnova.toast("Chọn ít nhất 1 nội dung và 1 kênh gửi"); return; }
    addLog({ at: demoNow().getTime(), scope: target.label, count: target.ok.length, skipped: target.total - target.ok.length, content, channels });
    window.Learnova.toast(`Đã gửi kết quả cho ${target.ok.length} phụ huynh`);
    dlg.close(); renderHistory();
  });

  /* ---------- sự kiện ---------- */
  const change = (k) => (e) => { state[k] = e.target.value; if (k === "classId") { state.studentId = ""; fillStudents(); } state.selected.clear(); render(); };
  $("#an-class").addEventListener("change", change("classId"));
  $("#an-student").addEventListener("change", change("studentId"));
  $("#an-subject").addEventListener("change", change("subject"));
  $("#an-period").addEventListener("change", change("period"));
  $("#an-reset").addEventListener("click", () => { Object.assign(state, { classId: "", studentId: "", subject: "", period: "30" }); state.selected.clear(); syncControls(); render(); });
  $("#an-send-top").addEventListener("click", () => {
    const c = compute(); openSend({ ids: c.scope.map((s) => s.id), label: scopeLabel() });
  });
  root.addEventListener("click", (e) => {
    const g = (a) => e.target.closest(`[${a}]`)?.getAttribute(a);
    const vc = g("data-view-class"), vs = g("data-view-student"), vsf = g("data-view-student-full"), one = g("data-send-one");
    if (vc) { state.classId = vc; state.studentId = ""; state.selected.clear(); syncControls(); render(); return; }
    if (vs) { state.studentId = vs; syncControls(); render(); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    if (vsf) { state.classId = STUDENT_BY_ID[vsf].classId; state.studentId = vsf; syncControls(); render(); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    if (one) { openSend({ ids: [one], label: STUDENT_BY_ID[one].name }); return; }
    if (e.target.closest("[data-send-selected]")) openSend({ ids: [...state.selected], label: `${state.selected.size} học sinh Lớp ${state.classId}` });
  });
  root.addEventListener("change", (e) => {
    const sel = e.target.dataset?.sel, all = e.target.hasAttribute?.("data-sel-all");
    if (!sel && !all) return;
    if (all) { state.selected = e.target.checked ? new Set(studentsOf(state.classId).map((s) => s.id)) : new Set(); }
    else e.target.checked ? state.selected.add(sel) : state.selected.delete(sel);
    renderTable(compute());
  });

  /* ---------- khởi tạo (có thể được mở sẵn từ trang Học sinh) ---------- */
  let preset = null; try { preset = JSON.parse(sessionStorage.getItem("learnova.an.preset") || "null"); sessionStorage.removeItem("learnova.an.preset"); } catch {}
  if (preset) { state.classId = preset.classId || ""; state.studentId = preset.studentId || ""; }
  syncControls(); render();
  if (preset?.open && state.studentId) openSend({ ids: [state.studentId], label: STUDENT_BY_ID[state.studentId].name });
  return () => { if (dlg.open) dlg.close(); };
}
