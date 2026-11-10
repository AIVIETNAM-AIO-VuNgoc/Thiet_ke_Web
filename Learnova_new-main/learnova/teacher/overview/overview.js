import { escapeHTML, getGarden, activeClasses, HEALTHY_THRESHOLD, BLOOM_THRESHOLD, STUDENTS, ASSIGNMENTS, REPORT_SCHEDULE, DEMO_NOW,
  studentsOf, parentLinkStats, watchList, periodFrom, weeklyRates, weeklyNote, pendingGradingList, totalPendingGrading, dueSoonList, dueBadge,
  latestSubmission, assignmentStats, phaseOf, classLabel, subjectName, ago, toDate, toISO } from "../../assets/js/data.js";

/* Cây SVG đơn giản: héo (cần nhắc) → đang lớn → nở hoa, tùy theo % nộp bài */
const LEAF_PATH = "M0 0C6-13 22-13 30 0 22 13 6 13 0 0Z";
function leaf(x, y, rot, scale, fill) {
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${scale})">
    <path d="${LEAF_PATH}" fill="${fill}"/>
    <path d="M3 0H24" stroke="#fff" stroke-opacity=".4" stroke-width="1.4" stroke-linecap="round"/></g>`;
}
function flower(cx, cy) {
  const petals = [0, 72, 144, 216, 288].map((a) =>
    `<ellipse cx="${cx}" cy="${cy - 7}" rx="4.6" ry="7" fill="#f8e6c0" stroke="#d9ae6b" stroke-width="1.2" transform="rotate(${a} ${cx} ${cy})"/>`).join("");
  return `${petals}<circle cx="${cx}" cy="${cy}" r="4.2" fill="#c9822b"/>`;
}
function plantSvg(pct) {
  const stage = pct >= BLOOM_THRESHOLD ? 3 : pct >= HEALTHY_THRESHOLD ? 2 : 1;
  const G = "#2d6a4a", G2 = "#3f8460", WILT = "#8fa56e";
  let plant = "";
  if (stage === 1) {            // héo: thân cong, lá rũ xuống
    plant = `<path d="M50 74C50 64 52 56 59 52" stroke="${WILT}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      ${leaf(50, 68, 150, .8, WILT)}${leaf(52, 62, 28, .8, WILT)}${leaf(59, 52, 120, .65, WILT)}`;
  } else if (stage === 2) {     // đang lớn
    plant = `<path d="M50 74C49 64 51 54 50 40" stroke="${G}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      ${leaf(50, 64, -35, .95, G)}${leaf(50, 58, -145, .95, G2)}
      ${leaf(50, 48, -32, .75, G2)}${leaf(50, 44, -148, .75, G)}${leaf(50, 40, -90, .55, G)}`;
  } else {                      // nở hoa
    plant = `<path d="M50 74C49 62 51 44 50 26" stroke="${G}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      ${leaf(50, 66, -30, 1, G)}${leaf(50, 60, -150, 1, G2)}
      ${leaf(50, 50, -34, .85, G2)}${leaf(50, 44, -146, .85, G)}
      ${leaf(50, 36, -38, .65, G)}${leaf(50, 32, -142, .65, G2)}${flower(50, 20)}`;
  }
  const pot = `<path d="M33 76H67L63.5 94Q63 97 60 97H40Q37 97 36.5 94Z" fill="#e8c48a"/>
    <rect x="30" y="71" width="40" height="8" rx="3" fill="#d9ae6b"/>`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="60" r="36" fill="#fff" fill-opacity=".45"/>${plant}${pot}</svg>`;
}

export function init(root) {
  const $ = (s) => root.querySelector(s);

  /* Thẻ thao tác nhanh + số liệu tổng */
  const classes = activeClasses();
  $("#ov-pending").textContent = `${totalPendingGrading()} bài chờ chấm`;
  const days = Math.round((toDate(REPORT_SCHEDULE.nextDue) - toDate(toISO(DEMO_NOW))) / 86400e3);
  $("#ov-report").textContent = `Còn ${days} ngày trước kỳ gửi ${REPORT_SCHEDULE.label.toLowerCase()}.`;
  const links = parentLinkStats(), watch = watchList({ from: periodFrom("30") }).length;
  $("#ov-stats").innerHTML = [
    ["Lớp đang dạy", classes.length, "3 môn: Toán, Tiếng Việt, Tiếng Anh"],
    ["Học sinh", STUDENTS.length, `Trung bình ${classes.length ? Math.round(classes.reduce((sum, c) => sum + studentsOf(c.id).length, 0) / classes.length) : 0} học sinh/lớp đang dạy`],
    ["Phụ huynh đã liên kết", `${Math.round((links.linked / links.total) * 100)}%`, `${links.linked}/${links.total} · ${links.pending} chờ xác nhận`],
    ["Học sinh cần theo dõi", watch, "Điểm TB dưới 5 hoặc quá hạn từ 2 bài"],
  ].map(([l, v, n]) => `<div class="card stat-card"><div class="stat-label">${l}</div><div class="stat-value">${v}</div><div class="stat-note">${n}</div></div>`).join("");
  $("#ov-stats").style.gridTemplateColumns = "repeat(auto-fit, minmax(200px, 1fr))";

  /* Vườn lớp học */
  const GARDEN = getGarden();
  const grid = $("#ov-garden-grid");
  const healthy = GARDEN.filter((c) => c.pct >= HEALTHY_THRESHOLD).length;
  $("#ov-garden-count").textContent = `${healthy}/${GARDEN.length} cây khỏe`;
  grid.innerHTML = GARDEN.map((c) => `
    <div class="ov-tree" data-class="${escapeHTML(c.name)}">
      ${plantSvg(c.pct)}
      <strong>${escapeHTML(c.name)}</strong>
      <small>${c.pct}% đã nộp</small>
      ${c.pct >= HEALTHY_THRESHOLD ? '<span class="badge">Cây khỏe</span>' : '<button class="btn" data-water>Tưới nước</button>'}
    </div>`).join("");
  grid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-water]");
    if (!btn) return;
    const tree = btn.closest(".ov-tree");
    tree.classList.add("is-watered");
    btn.textContent = "Đã nhắc lớp"; btn.disabled = true;
    window.Learnova.toast(`Đã gửi nhắc nộp bài tới ${tree.dataset.class}`);
  });

  /* Việc cần xử lý */
  const pend = pendingGradingList().slice(0, 2);
  const due = dueSoonList(pend.map((x) => x.a.id))[0];
  const todo = pend.map((x, i) => `<li><div><strong>${x.a.title}</strong><small>${classLabel(x.a)} · ${subjectName(x.a.subject)} · ${x.count} bài chờ chấm</small></div>
      <button class="btn btn-sm ${i === 0 ? "btn-primary" : ""}" data-go="#/assignments">${i === 0 ? "Chấm" : "Xem"}</button></li>`);
  if (due) todo.push(`<li><div><strong>${due.a.title}</strong><small>${classLabel(due.a)} · ${subjectName(due.a.subject)} · còn ${due.missing} học sinh chưa nộp</small></div>
      <span class="badge badge-warning">${dueBadge(due.a)}</span></li>`);
  $("#ov-todo").innerHTML = todo.join("") || `<li class="muted">Không có việc cần xử lý.</li>`;

  /* Biểu đồ cột theo tuần */
  const weeks = weeklyRates();
  $("#ov-chart").innerHTML = weeks.map((w, i) => `
    <div class="ov-bar ${i === weeks.length - 1 ? "is-current" : ""}" style="height:${Math.max(w.pct, 8) * 0.78}%"><span>${w.pct}%</span><i></i></div>`).join("");
  $("#ov-chart").insertAdjacentHTML("afterend", `<div class="ov-bar-labels">${weeks.map((w) => `<span class="muted" style="flex:1;text-align:center;padding-top:8px">${w.label}</span>`).join("")}</div>`);
  $("#ov-chart-note").textContent = weeklyNote(weeks);

  /* Hoạt động gần đây */
  const test = ASSIGNMENTS.filter((a) => a.kind === "Bài kiểm tra" && phaseOf(a) === "Đã kết thúc").sort((a, b) => b.due.localeCompare(a.due))[0];
  const last = latestSubmission(), rec = [];
  if (test) { const st = assignmentStats(test);
    rec.push(`<li><div><strong>${test.title} · ${classLabel(test)}</strong><span class="badge">${st.submitted}/${st.expected} đã nộp</span></div><button class="btn btn-sm" data-go="#/assignments">Chi tiết</button></li>`); }
  if (last) rec.push(`<li><div><strong>${last.s.name} vừa nộp bài ${last.a.grading === "manual" ? "tự luận" : last.a.title}</strong><small>${ago(last.at)} · ${last.a.title}</small></div><button class="btn btn-sm" data-go="#/assignments">Mở bài</button></li>`);
  $("#ov-recent").innerHTML = rec.join("");

  root.addEventListener("click", (e) => { const t = e.target.closest("[data-go]"); if (t) location.hash = t.dataset.go; });
}
