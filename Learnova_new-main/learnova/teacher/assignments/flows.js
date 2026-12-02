import {
  ASSIGNMENTS,
  ASSIGNMENT_BY_ID,
  SUBJECTS,
  CLASSES,
  QUESTIONS,
  DEMO_NOW,
  toISO,
  assignmentStats,
  subjectName,
  phaseOf,
  fmtDate,
} from "../../assets/js/data.js";
import {
  esc,
  activeClasses,
  createAssignment,
  syncAssignmentRoster,
} from "../../assets/js/learning.js";
import { assignmentGrading } from "../../assets/js/results-data.js";
import { QUESTION_TYPES, downloadSampleWordFile, extractTextFromWordFile, parseQuestionsFromText } from "../../assets/js/question-word.js";

const ASG_EXT_KEY = "learnova.asg.ext";
const SAMPLE_REFS = [
  {
    id: "ref1",
    title: "Đề cương ôn tập Giữa học kỳ I",
    subject: "math",
    excerpt:
      "Tính giá trị biểu thức và giải bài toán có lời văn về tỉ số phần trăm.",
  },
  {
    id: "ref2",
    title: "Phiếu bài tập Đọc hiểu & Luyện từ và câu",
    subject: "viet",
    excerpt: "Xác định chủ ngữ, vị ngữ và biện pháp nhân hóa trong đoạn văn.",
  },
  {
    id: "ref3",
    title: "Tài liệu từ vựng & ngữ pháp Unit 1–3",
    subject: "eng",
    excerpt: "Chia động từ ở thì hiện tại đơn và hoàn thành hội thoại ngắn.",
  },
];

function toast(msg) {
  if (window.Learnova?.toast) window.Learnova.toast(msg);
  else alert(msg);
}

function injectAsgStyles() {
  if (document.getElementById("asg-ext-styles")) return;
  const st = document.createElement("style");
  st.id = "asg-ext-styles";
  st.textContent = `
    .asg-head-actions { display:flex; gap:8px; align-items:center; }
    .asg-wizard-dialog { max-width:920px; width:95vw; }
    .asg-stepper { display:grid; grid-template-columns:repeat(4,1fr); gap:8px; margin-bottom:18px; }
    .asg-step { padding:9px 12px; border-radius:8px; background:var(--color-surface,#ffffff); font-size:13px; font-weight:600; color:var(--color-muted,#64748b); text-align:center; border:1px solid var(--color-border,#e5e7eb); }
    .asg-step.is-active { background:var(--color-primary,#166534); color:#fff; border-color:var(--color-primary,#166534); }
    .asg-step.is-done { background:var(--color-primary-soft,#ecfdf5); color:var(--color-primary-dark,#047857); border-color:var(--color-primary,#166534); }

    /* Cụm thông tin & form */
    .asg-info-box {
      background: transparent;
      border: 0;
      padding: 0;
      margin-bottom: 16px;
    }
    .asg-info-box-title {
      font-size: 14.5px;
      font-weight: 700;
      color: var(--color-text, #0f172a);
      margin: 0 0 14px 0;
      padding-bottom: 0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .asg-grid-2 {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px 16px;
    }
    .asg-grid-2 > label,
    .asg-field {
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-size: 13px;
      font-weight: 600;
      color: var(--color-text, #334155);
    }
    .asg-col-full { grid-column: 1 / -1; }
    @media (max-width:720px) { .asg-grid-2 { grid-template-columns: 1fr; } }

    .asg-err-box { background:#fef2f2; color:#b91c1c; border:1px solid #fecaca; padding:10px 12px; border-radius:8px; font-size:13px; margin-bottom:12px; }
    .asg-warn-box { background:#fffbeb; color:#b45309; border:1px solid #fde68a; padding:10px 12px; border-radius:8px; font-size:13px; margin-bottom:12px; }

    /* Cụm danh sách câu hỏi */
    .asg-q-item {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      padding: 14px 16px;
      border: 1px solid var(--color-border, #e5e7eb);
      border-left: 4px solid var(--color-primary, #166534);
      border-radius: 10px;
      background: #ffffff;
      margin-bottom: 12px;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
    }
    .asg-q-item.is-dragging { opacity:0.5; border-style:dashed; }
    .asg-q-tools { display:flex; gap:6px; flex-shrink:0; flex-wrap:wrap; }
    .asg-q-badge {
      display: inline-block;
      font-size: 12px;
      font-weight: 700;
      color: var(--color-primary, #166534);
      background: var(--color-primary-soft, #dcfce7);
      padding: 3px 9px;
      border-radius: 6px;
    }

    /* Card chỉnh sửa trực tiếp câu hỏi trong Chi tiết */
    .asg-det-q-card {
      background: #ffffff;
      border: 1px solid var(--color-border, #e5e7eb);
      border-left: 4px solid var(--color-primary, #166534);
      border-radius: 10px;
      padding: 14px 16px;
      margin-bottom: 12px;
    }
    .asg-det-q-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      margin-bottom: 10px;
    }
    .asg-det-opt-row {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 8px;
    }
    .asg-det-opt-row input[type="radio"] {
      width: 16px;
      height: 16px;
      accent-color: var(--color-primary, #166534);
      cursor: pointer;
    }

    /* Danh sách bài đã chọn trong form Giao bài */
    .asg-selected-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 180px;
      overflow-y: auto;
    }
    .asg-selected-chip {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      padding: 8px 12px;
      background: #ffffff;
      border: 1px solid var(--color-border, #cbd5e1);
      border-radius: 8px;
      font-size: 13.5px;
    }

    .asg-picker-list { max-height:280px; overflow:auto; border:1px solid var(--color-border,#e5e7eb); border-radius:8px; padding:8px; display:flex; flex-direction:column; gap:6px; background:#ffffff; }
    .asg-picker-row { display:flex; align-items:flex-start; gap:8px; padding:8px 10px; border-radius:6px; background:#ffffff; border:1px solid var(--color-border,#e5e7eb); font-size:13px; }
    .asg-summary-card { background:var(--color-surface,#ffffff); border:1px solid var(--color-border,#e5e7eb); border-radius:10px; padding:14px 16px; display:grid; gap:8px; font-size:13.5px; }
    .asg-det-foot { display:flex; justify-content:space-between; align-items:center; width:100%; flex-wrap:wrap; gap:10px; }
    .asg-det-foot-left, .asg-det-foot-right { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
  `;
  document.head.appendChild(st);
}

export function hydrateAssignmentsExt() {
  try {
    const extMap = JSON.parse(localStorage.getItem(ASG_EXT_KEY) || "{}");
    Object.entries(extMap).forEach(([id, data]) => {
      const existing = ASSIGNMENTS.find((a) => a.id === id);
      if (existing) {
        Object.assign(existing, data);
        ASSIGNMENT_BY_ID[id] = existing;
      } else if (data && data.id) {
        ASSIGNMENTS.unshift(data);
        ASSIGNMENT_BY_ID[id] = data;
      }
      if (ASSIGNMENT_BY_ID[id]) syncAssignmentRoster(ASSIGNMENT_BY_ID[id]);
    });
  } catch {}
}

export function persistAssignmentExt(asg) {
  asg.grading = assignmentGrading(asg);
  if (asg.draft) asg.status = "Bản nháp";
  else if (asg.status === "Bản nháp") asg.status = "Đã giao";
  try {
    const extMap = JSON.parse(localStorage.getItem(ASG_EXT_KEY) || "{}");
    extMap[asg.id] = asg;
    localStorage.setItem(ASG_EXT_KEY, JSON.stringify(extMap));
    syncAssignmentRoster(asg);
  } catch {}
}

export function removeAssignmentExt(id) {
  try {
    const extMap = JSON.parse(localStorage.getItem(ASG_EXT_KEY) || "{}");
    delete extMap[id];
    localStorage.setItem(ASG_EXT_KEY, JSON.stringify(extMap));
  } catch {}
}

export function getAssignmentPhase(a) {
  if (a.archived) return "Đã lưu trữ";
  if (a.draft) return "Bản nháp";
  const nowStr = `${toISO(DEMO_NOW)}T00:00`;
  if (a.start && a.start > nowStr) return "Sắp giao";
  return phaseOf(a);
}

function toLocalDT(val, timeSuffix = "23:59") {
  if (!val) return `${toISO(DEMO_NOW)}T${timeSuffix}`;
  if (val.includes("T")) return val.slice(0, 16);
  return `${val}T${timeSuffix}`;
}

function resolveQuestionsList(asg) {
  if (Array.isArray(asg?.questions) && asg.questions.length) {
    return asg.questions.map((q) => ({ ...q }));
  }
  if (Array.isArray(asg?.questionIds) && asg.questionIds.length) {
    return asg.questionIds
      .map((id) => QUESTIONS.find((q) => q.id === id))
      .filter(Boolean)
      .map((q) => ({ ...q }));
  }
  return [];
}

function exportAssignmentToPdfWindow(asg, qList) {
  const win = window.open("", "_blank", "width=860,height=900");
  if (!win) {
    toast(
      "Trình duyệt đang chặn cửa sổ bật lên. Vui lòng cho phép popup để xuất PDF.",
    );
    return;
  }
  const questionsHtml = qList
    .map((q, i) => {
      let body = "";
      if (q.options && q.options.length) {
        body = `<ul style="list-style:none;padding-left:14px;margin:6px 0 0;">
          ${q.options
            .map(
              (o, oi) =>
                `<li style="margin:3px 0;"><b>${String.fromCharCode(65 + oi)}.</b> ${esc(o)}</li>`,
            )
            .join("")}
        </ul>`;
      } else {
        body = `<div style="margin-top:8px;color:#475569;">Đáp án: ............................................................</div>`;
      }
      return `<div style="margin-bottom:16px;page-break-inside:avoid;">
        <div><b>Câu ${i + 1}:</b> ${esc(q.q)}</div>
        ${body}
      </div>`;
    })
    .join("");

  win.document.write(`<!DOCTYPE html>
  <html lang="vi">
  <head>
    <meta charset="utf-8">
    <title>${esc(asg.title)}</title>
    <style>
      body { font-family: "Times New Roman", serif; padding: 32px 42px; color: #0f172a; line-height: 1.5; }
      .header { text-align: center; border-bottom: 1.5px solid #0f172a; padding-bottom: 12px; margin-bottom: 20px; }
      .header h1 { font-size: 20px; margin: 0 0 6px; text-transform: uppercase; }
      .meta { font-size: 14px; color: #334155; }
      .student-box { display: flex; justify-content: space-between; margin-bottom: 18px; font-size: 14px; }
    </style>
  </head>
  <body>
    <div class="header">
      <h1>${esc(asg.title)}</h1>
      <div class="meta">Môn: ${esc(subjectName(asg.subject))} · Loại: ${esc(asg.kind)} · Thời gian: ${asg.duration ? `${Number(asg.duration)} phút` : "Chưa thiết lập"} · Tổng số: ${qList.length} câu</div>
    </div>
    <div class="student-box">
      <span>Họ và tên học sinh: ....................................................</span>
      <span>Lớp: ....................</span>
    </div>
    ${asg.description ? `<p style="font-style:italic;margin-bottom:16px;">Hướng dẫn: ${esc(asg.description)}</p>` : ""}
    ${questionsHtml || "<p>Chưa có câu hỏi trong đề.</p>"}
    <script>window.onload = function(){ window.print(); };</script>
  </body>
  </html>`);
  win.document.close();
}

export function mountAssignmentFlows(
  root,
  refresh,
  preset,
  selectionApi = null,
) {
  injectAsgStyles();

  const dlg = document.createElement("dialog");
  dlg.className = "dialog asg-dialog asg-wizard-dialog";
  dlg.setAttribute("aria-labelledby", "asg-dialog-title");
  root.append(dlg);

  const subDlg = document.createElement("dialog");
  subDlg.className = "dialog";
  root.append(subDlg);

  const shell = (title, body, foot = "") => {
    dlg.innerHTML = `<div class="dialog-head"><h2 id="asg-dialog-title">${esc(title)}</h2><button class="dialog-x" data-close aria-label="Đóng">×</button></div><div class="dialog-body">${body}</div><div class="dialog-foot">${foot}</div>`;
    if (!dlg.open) dlg.showModal();
  };

  // =========================================================================
  // TẠO BÀI MỚI: giữ trống thiết lập, kiểm tra đầy đủ trước khi giao.
  // =========================================================================
  function openWizard(editAsg = null, preselectedQuestionIds = []) {
    const isEdit = Boolean(editAsg);
    const stStats = editAsg ? assignmentStats(editAsg) : { submitted: 0 };
    const isLocked = isEdit && stStats.submitted > 0;

    let initialQuestions = resolveQuestionsList(editAsg);
    if (!initialQuestions.length && preselectedQuestionIds.length) {
      initialQuestions = preselectedQuestionIds
        .map((id) => QUESTIONS.find((q) => q.id === id))
        .filter(Boolean)
        .map((q) => ({ ...q }));
    }

    const firstQ = initialQuestions[0];

    const wState = {
      step: 1,
      id: editAsg?.id || "",
      title: editAsg?.title || "",
      kind: editAsg?.kind || "Bài kiểm tra",
      subject: editAsg?.subject || firstQ?.subject || SUBJECTS[0]?.id || "math",
      grade: String(editAsg?.grade || firstQ?.grade || "1"),
      topic: editAsg?.topic || firstQ?.topic || "",
      description: editAsg?.description || editAsg?.instructions || "",
      questions: initialQuestions,
      questionCount: editAsg?.questionCount || "",
      duration: editAsg?.duration ?? "",
      start: editAsg?.start ? toLocalDT(editAsg.start, "07:00") : "",
      due: editAsg?.due ? toLocalDT(editAsg.due, "23:59") : "",
      allowRetry: editAsg?.allowRetry ?? null,
      maxAttempts: editAsg?.maxAttempts ?? "",
      showAnswers:
        editAsg?.showAnswers !== undefined
          ? Boolean(editAsg.showAnswers)
          : false,
      resultPolicy: editAsg?.resultPolicy || "",
      classIds: editAsg?.classIds ? [...editAsg.classIds] : [],
      shuffle: Boolean(editAsg?.shuffle),
      password: editAsg?.password || "",
    };

    const validateStep = (step, publishing = false) => {
      const errs = [];
      if (step === 1) {
        if (!wState.title.trim()) {
          errs.push("Vui lòng nhập tên bài.");
        }
        if (!wState.subject) {
          errs.push("Vui lòng chọn môn học.");
        }
        if (!wState.grade) {
          errs.push("Vui lòng chọn khối lớp.");
        }
      }
      if (step === 2) {
        if (!wState.questions.length) {
          errs.push("Vui lòng thêm ít nhất 1 câu hỏi vào đề.");
        } else if (wState.questions.some((q) => !String(q.q || "").trim())) {
          errs.push("Có câu hỏi chưa nhập nội dung.");
        }
      }
      if (step === 3) {
        if (wState.questionCount !== "" && (!Number.isInteger(Number(wState.questionCount)) || Number(wState.questionCount) < 1 || Number(wState.questionCount) > wState.questions.length))
          errs.push(`Số câu hiển thị phải là số nguyên từ 1 đến ${wState.questions.length}.`);
        if (wState.duration !== "" && (!Number.isInteger(Number(wState.duration)) || Number(wState.duration) < 1))
          errs.push("Thời gian làm bài phải là số phút nguyên lớn hơn 0.");
        if (wState.start && wState.due && wState.due <= wState.start)
          errs.push("Hạn nộp phải sau thời gian bắt đầu.");
        if (wState.allowRetry === true && (wState.maxAttempts !== "" || publishing) && (!Number.isInteger(Number(wState.maxAttempts)) || Number(wState.maxAttempts) < 2))
          errs.push("Vui lòng nhập số lần làm lại tối đa, là số nguyên từ 2 trở lên.");
        if (publishing) {
          if (wState.duration === "") errs.push("Vui lòng nhập thời gian làm bài.");
          if (!wState.start) errs.push("Vui lòng chọn thời gian bắt đầu.");
          if (!wState.due) errs.push("Vui lòng chọn hạn nộp bài.");
          if (wState.allowRetry === null) errs.push("Vui lòng chọn có cho phép làm lại hay không.");
          if (!wState.resultPolicy) errs.push("Vui lòng chọn quyền xem kết quả.");
          if (!wState.classIds.length) errs.push("Vui lòng chọn ít nhất một lớp để giao bài.");
        }
      }
      return errs;
    };

    const renderWizard = (errors = []) => {
      const stepsLabel = [
        "1. Thông tin",
        "2. Câu hỏi",
        "3. Thiết lập",
        "4. Tóm tắt",
      ];
      const errHtml = errors.length
        ? `<div class="asg-err-box">${errors.map((m) => `<div>• ${esc(m)}</div>`).join("")}</div>`
        : "";

      let paneHtml = "";

      if (wState.step === 1) {
        paneHtml = `
          <div class="asg-info-box" style="margin-bottom:0;">
            <h4 class="asg-info-box-title">Thông tin cơ bản của đề</h4>
            <div class="asg-grid-2">
              <label class="asg-col-full">Tên bài
                <input class="input" id="w-title" value="${esc(wState.title)}" placeholder="VD: Kiểm tra 15 phút Chương 1">
              </label>
              <label>Loại bài
                <select class="select" id="w-kind">
                  <option value="Bài tập" ${wState.kind === "Bài tập" ? "selected" : ""}>Bài tập</option>
                  <option value="Bài kiểm tra" ${wState.kind === "Bài kiểm tra" ? "selected" : ""}>Bài kiểm tra</option>
                </select>
              </label>
              <label>Môn học
                <select class="select" id="w-subject">
                  ${SUBJECTS.map((s) => `<option value="${s.id}" ${s.id === wState.subject ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
                </select>
              </label>
              <label>Khối lớp
                <select class="select" id="w-grade">
                  ${[1, 2, 3, 4, 5].map((g) => `<option value="${g}" ${String(g) === wState.grade ? "selected" : ""}>Lớp ${g}</option>`).join("")}
                </select>
              </label>
              <label>Chủ đề
                <input class="input" id="w-topic" value="${esc(wState.topic)}" placeholder="Nhập chủ đề trọng tâm...">
              </label>
              <label class="asg-col-full">Mô tả / Hướng dẫn làm bài
                <textarea class="input" id="w-desc" rows="3" placeholder="Nhập yêu cầu hoặc hướng dẫn cho học sinh...">${esc(wState.description)}</textarea>
              </label>
            </div>
          </div>`;
      }

      if (wState.step === 2) {
        paneHtml = `
          ${isLocked ? `<div class="asg-warn-box">🔒 Bài này đã có <b>${stStats.submitted} học sinh</b> nộp bài nên chức năng thêm, sửa, xóa và đổi thứ tự câu hỏi đã bị khóa.</div>` : ""}
          <div class="asg-info-box" style="margin-bottom:0;">
            <div class="asg-info-box-title">
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="btn btn-sm" id="w-btn-qb" type="button" ${isLocked ? "disabled" : ""}>+ Thêm từ Ngân hàng</button>
                <button class="btn btn-sm" id="w-btn-ref" type="button" ${isLocked ? "disabled" : ""}>+ Tài liệu tham khảo</button>
                <button class="btn btn-sm" id="w-btn-manual" type="button" ${isLocked ? "disabled" : ""}>+ Nhập thủ công</button>
              </div>
              <div style="display:flex;align-items:center;gap:10px;font-weight:500;">
                <span>Tổng số câu: <b>${wState.questions.length}</b></span>
                <button class="btn btn-sm" id="w-btn-preview-all" type="button">Xem trước toàn đề</button>
              </div>
            </div>

            <div id="w-q-list">
              ${
                wState.questions
                  .map(
                    (q, idx) => `
                <div class="asg-q-item" draggable="${!isLocked}" data-q-idx="${idx}">
                  <div style="flex:1;">
                    <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
                      <span class="asg-q-badge">Câu ${idx + 1}</span>
                      <span class="muted" style="font-size:12px;">${esc(q.type || "Trắc nghiệm")} · ${esc(q.level || "Nhận biết")} ${q.topic ? `· ${esc(q.topic)}` : ""}</span>
                    </div>
                    <div style="font-weight:600;color:#0f172a;">${esc(q.q)}</div>
                    ${q.options ? `<div style="font-size:12.5px;color:#475569;margin-top:6px;">${q.options.map((o, oi) => `<span style="margin-right:12px;${oi === q.correct ? "color:#059669;font-weight:700;" : ""}">${String.fromCharCode(65 + oi)}. ${esc(o)}</span>`).join("")}</div>` : ""}
                  </div>
                  <div class="asg-q-tools">
                    <button class="btn btn-sm" data-q-up="${idx}" type="button" ${isLocked || idx === 0 ? "disabled" : ""} title="Chuyển lên">↑</button>
                    <button class="btn btn-sm" data-q-down="${idx}" type="button" ${isLocked || idx === wState.questions.length - 1 ? "disabled" : ""} title="Chuyển xuống">↓</button>
                    <button class="btn btn-sm" data-q-edit="${idx}" type="button" ${isLocked ? "disabled" : ""}>Sửa</button>
                    <button class="btn btn-sm" data-q-del="${idx}" type="button" ${isLocked ? "disabled" : ""} style="color:#dc2626;">Xóa</button>
                  </div>
                </div>
              `,
                  )
                  .join("") ||
                `<p class="muted" style="text-align:center;padding:24px;border:1px dashed var(--color-border,#cbd5e1);border-radius:10px;background:#fff;">Chưa có câu hỏi nào trong đề. Hãy thêm từ Ngân hàng câu hỏi, Tài liệu tham khảo hoặc Nhập thủ công.</p>`
              }
            </div>
          </div>`;
      }

      if (wState.step === 3) {
        const clsList = activeClasses();
        paneHtml = `
          <div class="asg-info-box" style="margin-bottom:0;">
            <h4 class="asg-info-box-title">Thiết lập thời gian &amp; lớp áp dụng</h4>
            <div class="asg-grid-2">
              <label>Số lượng câu hỏi hiển thị (tổng đang có: ${wState.questions.length})
                <input class="input" id="w-qcount" type="number" min="1" max="${Math.max(1, wState.questions.length)}" value="${esc(wState.questionCount)}" placeholder="Để trống để hiển thị toàn bộ đề">
              </label>
              <label>Thời gian làm bài (phút)
                <input class="input" id="w-duration" type="number" min="1" value="${esc(wState.duration)}">
              </label>
              <label>Thời gian bắt đầu
                <input class="input" id="w-start" type="datetime-local" value="${esc(wState.start)}">
              </label>
              <label>Hạn nộp bài
                <input class="input" id="w-due" type="datetime-local" value="${esc(wState.due)}">
              </label>
              <label>Cho phép làm lại
                <select class="select" id="w-retry">
                  <option value="" ${wState.allowRetry === null ? "selected" : ""}>Chọn quyền làm lại</option>
                  <option value="no" ${wState.allowRetry === false ? "selected" : ""}>Không cho làm lại</option>
                  <option value="yes" ${wState.allowRetry === true ? "selected" : ""}>Cho phép làm lại</option>
                </select>
              </label>
              <label>Số lần làm lại tối đa
                <input class="input" id="w-max-attempts" type="number" min="2" value="${esc(wState.maxAttempts)}" ${wState.allowRetry ? "" : "disabled"}>
              </label>
              <label>Quyền xem kết quả
                <select class="select" id="w-result-policy">
                  <option value="" ${!wState.resultPolicy ? "selected" : ""}>Chọn quyền xem kết quả</option>
                  <option value="immediate" ${wState.resultPolicy === "immediate" ? "selected" : ""}>Xem ngay sau khi nộp</option>
                  <option value="after_due" ${wState.resultPolicy === "after_due" ? "selected" : ""}>Xem sau hạn nộp</option>
                  <option value="none" ${wState.resultPolicy === "none" ? "selected" : ""}>Không cho xem kết quả</option>
                </select>
              </label>
              <div style="display:flex;flex-direction:column;justify-content:center;gap:8px;padding-top:14px;">
                <label class="check"><input type="checkbox" id="w-show-ans" ${wState.showAnswers ? "checked" : ""}> Cho phép xem đáp án và lời giải</label>
                <label class="check"><input type="checkbox" id="w-shuffle" ${wState.shuffle ? "checked" : ""}> Trộn thứ tự câu hỏi &amp; đáp án</label>
              </div>
              <label class="asg-col-full">Mật khẩu truy cập bài (tùy chọn)
                <input class="input" id="w-password" value="${esc(wState.password)}" placeholder="Để trống nếu không yêu cầu mật khẩu">
              </label>
              <div class="asg-col-full" style="border-top:1px solid var(--color-border,#e5e7eb);padding-top:12px;">
                <div style="font-weight:600;font-size:13px;color:var(--color-text,#334155);margin-bottom:8px;">Chọn lớp giao bài</div>
                <div style="display:flex;gap:14px;flex-wrap:wrap;">
                  ${clsList.map((c) => `<label class="check"><input type="checkbox" name="w-classes" value="${esc(c.id)}" ${wState.classIds.includes(c.id) ? "checked" : ""}> ${esc(c.name)}</label>`).join("")}
                </div>
              </div>
            </div>
          </div>`;
      }

      if (wState.step === 4) {
        const policyMap = {
          immediate: "Xem ngay sau khi nộp",
          after_due: "Xem sau hạn nộp",
          none: "Không cho xem",
        };
        const targetLabel = wState.classIds.length
          ? `Lớp: ${wState.classIds.map((id) => CLASSES.find((c) => c.id === id)?.name || id).join(", ")}`
          : "Chưa chọn lớp";
        const displayTitle = wState.title.trim() || "Bài chưa đặt tên";
        const displayDuration = wState.duration === "" ? "Chưa nhập" : `${Number(wState.duration)} phút`;
        const startText = wState.start ? wState.start.replace("T", " ") : "—";
        const dueText = wState.due ? wState.due.replace("T", " ") : "—";

        paneHtml = `
          <div class="asg-summary-card">
            <h3 style="margin:0 0 4px;">Tóm tắt thông tin đề bài</h3>
            <div><b>Tên bài:</b> ${esc(displayTitle)}</div>
            <div><b>Phân loại:</b> ${esc(wState.kind)} · ${esc(subjectName(wState.subject))} · Lớp ${esc(wState.grade)} ${wState.topic ? `· Chủ đề: ${esc(wState.topic)}` : ""}</div>
            <div><b>Số lượng câu hỏi:</b> ${wState.questions.length} câu ${wState.questionCount ? `(hiển thị ${wState.questionCount} câu)` : ""}</div>
            <div><b>Thời gian làm bài:</b> ${displayDuration}</div>
            <div><b>Thời gian mở &amp; Hạn nộp:</b> Từ ${esc(startText)} đến ${esc(dueText)}</div>
            <div><b>Làm lại:</b> ${wState.allowRetry === null ? "Chưa chọn" : wState.allowRetry ? `Cho phép (tối đa ${wState.maxAttempts || "chưa nhập"} lần)` : "Không cho làm lại"}</div>
            <div><b>Xem đáp án &amp; kết quả:</b> ${wState.showAnswers ? "Cho xem đáp án/lời giải" : "Ẩn đáp án"} · ${policyMap[wState.resultPolicy] || "Chưa chọn quyền xem kết quả"}</div>
            <div><b>Lớp nhận bài:</b> ${esc(targetLabel)}</div>
          </div>`;
      }

      dlg.innerHTML = `
        <div class="dialog-head">
          <h2 id="asg-dialog-title">${isEdit ? "Chỉnh sửa bài" : "Tạo bài mới"}</h2>
          <button class="dialog-x" data-close type="button" aria-label="Đóng">×</button>
        </div>
        <div class="dialog-body">
          <div class="asg-stepper">
            ${stepsLabel.map((lb, i) => `<div class="asg-step ${wState.step === i + 1 ? "is-active" : wState.step > i + 1 ? "is-done" : ""}">${lb}</div>`).join("")}
          </div>
          ${errHtml}
          ${paneHtml}
        </div>
        <div class="dialog-foot" style="justify-content:space-between;">
          <div>
            ${wState.step > 1 ? `<button class="btn" id="w-prev" type="button">← Quay lại</button>` : ""}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn" id="w-save-draft" type="button" title="Lưu đề chưa giao, không bắt buộc điền tab Thiết lập">Lưu đề</button>
            ${wState.step < 4 ? `<button class="btn btn-primary" id="w-next" type="button">Tiếp tục →</button>` : ""}
            ${
              wState.step === 4
                ? `
              <button class="btn btn-primary" id="w-save-publish" type="button">Lưu và giao</button>
            `
                : ""
            }
            <button class="btn" data-close type="button">Đóng</button>
          </div>
        </div>
      `;

      bindWizardEvents();
      if (!dlg.open) dlg.showModal();
    };

    const bindWizardEvents = () => {
      if (wState.step === 1) {
        dlg.querySelector("#w-title").addEventListener("input", (e) => {
          wState.title = e.target.value;
        });
        dlg.querySelector("#w-kind").addEventListener("change", (e) => {
          wState.kind = e.target.value;
        });
        dlg.querySelector("#w-subject").addEventListener("change", (e) => {
          wState.subject = e.target.value;
        });
        dlg.querySelector("#w-grade").addEventListener("change", (e) => {
          wState.grade = e.target.value;
        });
        dlg.querySelector("#w-topic").addEventListener("input", (e) => {
          wState.topic = e.target.value;
        });
        dlg.querySelector("#w-desc").addEventListener("input", (e) => {
          wState.description = e.target.value;
        });
      }

      if (wState.step === 2) {
        dlg.querySelector("#w-btn-qb")?.addEventListener("click", () => {
          const existingIds = new Set(wState.questions.map((q) => q.id));
          const pool = QUESTIONS.filter(
            (q) => !q.deleted && q.subject === wState.subject,
          );
          subDlg.innerHTML = `
            <div class="dialog-head">
              <h2>Chọn câu hỏi từ Ngân hàng (${esc(subjectName(wState.subject))})</h2>
              <button class="dialog-x" data-sub-close type="button">×</button>
            </div>
            <div class="dialog-body">
              <input class="input" id="pick-qb-search" placeholder="Lọc nhanh câu hỏi..." style="margin-bottom:10px;width:100%;">
              <div class="asg-picker-list" id="pick-qb-list">
                ${
                  pool
                    .map(
                      (q) => `
                  <label class="asg-picker-row" data-pick-text="${esc((q.q + " " + (q.topic || "")).toLowerCase())}">
                    <input type="checkbox" value="${esc(q.id)}" ${existingIds.has(q.id) ? "checked" : ""}>
                    <div>
                      <div><b>${esc(q.q)}</b></div>
                      <div class="muted" style="font-size:12px;">Lớp ${q.grade} · ${esc(q.topic || "")} · ${esc(q.level)}</div>
                    </div>
                  </label>`,
                    )
                    .join("") ||
                  `<p class="muted">Không có câu hỏi nào thuộc môn này.</p>`
                }
              </div>
            </div>
            <div class="dialog-foot">
              <button class="btn btn-primary" id="pick-qb-apply" type="button">Cập nhật vào đề</button>
              <button class="btn" data-sub-close type="button">Hủy</button>
            </div>`;
          subDlg
            .querySelector("#pick-qb-search")
            .addEventListener("input", (e) => {
              const kw = e.target.value.trim().toLowerCase();
              subDlg.querySelectorAll("[data-pick-text]").forEach((row) => {
                row.hidden = kw && !row.dataset.pickText.includes(kw);
              });
            });
          subDlg
            .querySelector("#pick-qb-apply")
            .addEventListener("click", () => {
              const picked = [
                ...subDlg.querySelectorAll("#pick-qb-list input:checked"),
              ].map((i) => i.value);
              const keptCustom = wState.questions.filter(
                (q) => !pool.some((p) => p.id === q.id),
              );
              const fromBank = picked
                .map((id) => QUESTIONS.find((q) => q.id === id))
                .filter(Boolean)
                .map((q) => ({ ...q }));
              wState.questions = [...keptCustom, ...fromBank];
              subDlg.close();
              renderWizard();
            });
          subDlg.showModal();
        });

        dlg.querySelector("#w-btn-ref")?.addEventListener("click", () => {
          subDlg.innerHTML = `
            <div class="dialog-head">
              <h2>Thêm câu hỏi từ Tài liệu tham khảo</h2>
              <button class="dialog-x" data-sub-close type="button">×</button>
            </div>
            <div class="dialog-body" style="display:grid;gap:10px;">
              ${SAMPLE_REFS.map(
                (r) => `
                <div style="border:1px solid var(--color-border,#e5e7eb);padding:10px;border-radius:8px;display:flex;justify-content:space-between;align-items:center;gap:10px;">
                  <div>
                    <div><b>${esc(r.title)}</b> (${esc(subjectName(r.subject))})</div>
                    <div class="muted" style="font-size:12px;">${esc(r.excerpt)}</div>
                  </div>
                  <button class="btn btn-sm btn-primary" data-use-ref="${r.id}" type="button">Chèn câu hỏi</button>
                </div>`,
              ).join("")}
            </div>
            <div class="dialog-foot"><button class="btn" data-sub-close type="button">Đóng</button></div>`;
          subDlg.querySelectorAll("[data-use-ref]").forEach((b) => {
            b.addEventListener("click", () => {
              const ref = SAMPLE_REFS.find((r) => r.id === b.dataset.useRef);
              if (!ref) return;
              wState.questions.push({
                id: `q_ref_${Date.now()}`,
                q: `[Theo ${ref.title}] ${ref.excerpt}`,
                type: "Điền đáp án",
                level: "Thông hiểu",
                topic: wState.topic || ref.title,
                answer: "Đáp án theo tài liệu tham khảo",
              });
              subDlg.close();
              renderWizard();
              toast("Đã thêm câu hỏi từ tài liệu tham khảo.");
            });
          });
          subDlg.showModal();
        });

        dlg.querySelector("#w-btn-manual")?.addEventListener("click", () => {
          subDlg.innerHTML = `
            <div class="dialog-head">
              <h2>Nhập câu hỏi thủ công vào đề</h2>
              <button class="dialog-x" data-sub-close type="button">×</button>
            </div>
            <div class="dialog-body" style="display:grid;gap:10px;">
              <label>Nội dung câu hỏi<textarea class="input" id="mq-text" rows="2"></textarea></label>
              <label>Dạng câu
                <select class="select" id="mq-type">
                  <option value="Trắc nghiệm">Trắc nghiệm</option>
                  <option value="Điền đáp án">Điền đáp án</option>
                </select>
              </label>
              <div id="mq-opts">
                ${[0, 1, 2, 3].map((i) => `<div style="display:flex;gap:6px;margin-bottom:6px;"><input type="radio" name="mq-cor" value="${i}" ${i === 0 ? "checked" : ""}><input class="input grow" data-mq-opt="${i}" placeholder="Phương án ${String.fromCharCode(65 + i)}"></div>`).join("")}
              </div>
              <div id="mq-fill" hidden>
                <label>Đáp án đúng<input class="input" id="mq-fill-ans" placeholder="Nhập đáp án..."></label>
              </div>
            </div>
            <div class="dialog-foot">
              <button class="btn btn-primary" id="mq-save" type="button">Thêm vào đề</button>
              <button class="btn" data-sub-close type="button">Hủy</button>
            </div>`;
          subDlg.querySelector("#mq-type").addEventListener("change", (e) => {
            const isMcq = e.target.value === "Trắc nghiệm";
            subDlg.querySelector("#mq-opts").hidden = !isMcq;
            subDlg.querySelector("#mq-fill").hidden = isMcq;
          });
          subDlg.querySelector("#mq-save").addEventListener("click", () => {
            const text = subDlg.querySelector("#mq-text").value.trim();
            if (!text) return toast("Vui lòng nhập nội dung câu hỏi.");
            const tp = subDlg.querySelector("#mq-type").value;
            const opts = [...subDlg.querySelectorAll("[data-mq-opt]")].map(
              (i) => i.value.trim(),
            );
            const cor = +(
              subDlg.querySelector("input[name='mq-cor']:checked")?.value || 0
            );
            const fillAns = subDlg.querySelector("#mq-fill-ans").value.trim();
            wState.questions.push({
              id: `q_man_${Date.now()}`,
              q: text,
              type: tp,
              level: "Thông hiểu",
              topic: wState.topic || "Tổng hợp",
              options: tp === "Trắc nghiệm" ? opts : undefined,
              correct: tp === "Trắc nghiệm" ? cor : undefined,
              answer: tp === "Điền đáp án" ? fillAns : undefined,
            });
            subDlg.close();
            renderWizard();
          });
          subDlg.showModal();
        });

        dlg
          .querySelector("#w-btn-preview-all")
          ?.addEventListener("click", () => {
            subDlg.innerHTML = `
            <div class="dialog-head">
              <h2>Xem trước toàn đề: ${esc(wState.title || "Đề chưa đặt tên")}</h2>
              <button class="dialog-x" data-sub-close type="button">×</button>
            </div>
            <div class="dialog-body">
              <p class="muted">${esc(subjectName(wState.subject))} · Lớp ${esc(wState.grade)} · Thời gian: ${wState.duration === "" ? "Chưa thiết lập" : `${Number(wState.duration)} phút`} · Tổng số: ${wState.questions.length} câu</p>
              ${wState.description ? `<p><i>${esc(wState.description)}</i></p>` : ""}
              <hr>
              ${
                wState.questions
                  .map(
                    (q, i) => `
                <div style="margin-bottom:14px;">
                  <div><b>Câu ${i + 1}:</b> ${esc(q.q)}</div>
                  ${q.options ? `<ul style="margin:6px 0 0 18px;">${q.options.map((o, oi) => `<li style="${oi === q.correct ? "color:#059669;font-weight:600;" : ""}">${String.fromCharCode(65 + oi)}. ${esc(o)}</li>`).join("")}</ul>` : `<div class="muted" style="font-size:13px;margin-top:4px;">Đáp án: ${esc(q.answer || "")}</div>`}
                </div>`,
                  )
                  .join("") ||
                `<p class="muted">Đề hiện chưa có câu hỏi nào.</p>`
              }
            </div>
            <div class="dialog-foot"><button class="btn" data-sub-close type="button">Đóng xem trước</button></div>`;
            subDlg.showModal();
          });

        dlg.querySelectorAll("[data-q-up]").forEach((b) => {
          b.addEventListener("click", () => {
            const idx = +b.dataset.qUp;
            if (idx <= 0) return;
            [wState.questions[idx - 1], wState.questions[idx]] = [
              wState.questions[idx],
              wState.questions[idx - 1],
            ];
            renderWizard();
          });
        });
        dlg.querySelectorAll("[data-q-down]").forEach((b) => {
          b.addEventListener("click", () => {
            const idx = +b.dataset.qDown;
            if (idx >= wState.questions.length - 1) return;
            [wState.questions[idx + 1], wState.questions[idx]] = [
              wState.questions[idx],
              wState.questions[idx + 1],
            ];
            renderWizard();
          });
        });
        dlg.querySelectorAll("[data-q-del]").forEach((b) => {
          b.addEventListener("click", () => {
            wState.questions.splice(+b.dataset.qDel, 1);
            renderWizard();
          });
        });
        dlg.querySelectorAll("[data-q-edit]").forEach((b) => {
          b.addEventListener("click", () => {
            const idx = +b.dataset.qEdit;
            const item = wState.questions[idx];
            const newText = prompt("Chỉnh sửa nội dung câu hỏi:", item.q);
            if (newText !== null && newText.trim()) {
              item.q = newText.trim();
              renderWizard();
            }
          });
        });

        let dragIdx = null;
        dlg.querySelectorAll(".asg-q-item[draggable='true']").forEach((el) => {
          el.addEventListener("dragstart", () => {
            dragIdx = +el.dataset.qIdx;
            el.classList.add("is-dragging");
          });
          el.addEventListener("dragend", () => {
            el.classList.remove("is-dragging");
          });
          el.addEventListener("dragover", (e) => e.preventDefault());
          el.addEventListener("drop", (e) => {
            e.preventDefault();
            const dropIdx = +el.dataset.qIdx;
            if (dragIdx === null || dragIdx === dropIdx) return;
            const [moved] = wState.questions.splice(dragIdx, 1);
            wState.questions.splice(dropIdx, 0, moved);
            renderWizard();
          });
        });
      }

      if (wState.step === 3) {
        dlg.querySelector("#w-qcount").addEventListener("input", (e) => {
          wState.questionCount = e.target.value;
        });
        dlg.querySelector("#w-duration").addEventListener("input", (e) => {
          wState.duration = e.target.value ? +e.target.value : "";
        });
        dlg.querySelector("#w-start").addEventListener("change", (e) => {
          wState.start = e.target.value;
        });
        dlg.querySelector("#w-due").addEventListener("change", (e) => {
          wState.due = e.target.value;
        });
        dlg.querySelector("#w-retry").addEventListener("change", (e) => {
          wState.allowRetry = e.target.value === "" ? null : e.target.value === "yes";
          dlg.querySelector("#w-max-attempts").disabled = !wState.allowRetry;
        });
        dlg.querySelector("#w-max-attempts").addEventListener("input", (e) => {
          wState.maxAttempts = e.target.value === "" ? "" : +e.target.value;
        });
        dlg
          .querySelector("#w-result-policy")
          .addEventListener("change", (e) => {
            wState.resultPolicy = e.target.value;
          });
        dlg.querySelector("#w-show-ans").addEventListener("change", (e) => {
          wState.showAnswers = e.target.checked;
        });
        dlg.querySelector("#w-shuffle").addEventListener("change", (e) => {
          wState.shuffle = e.target.checked;
        });
        dlg.querySelector("#w-password").addEventListener("input", (e) => {
          wState.password = e.target.value;
        });

        dlg.querySelectorAll("input[name='w-classes']").forEach((c) => {
          c.addEventListener("change", () => {
            wState.classIds = [
              ...dlg.querySelectorAll("input[name='w-classes']:checked"),
            ].map((i) => i.value);
          });
        });
      }

      dlg.querySelector("#w-prev")?.addEventListener("click", () => {
        wState.step = Math.max(1, wState.step - 1);
        renderWizard();
      });

      dlg.querySelector("#w-next")?.addEventListener("click", () => {
        const errs = validateStep(wState.step);
        if (errs.length) return renderWizard(errs);
        wState.step = Math.min(4, wState.step + 1);
        renderWizard();
      });

      const finalizeWizard = (asDraft) => {
        for (const step of asDraft ? [1, 2] : [1, 2, 3]) {
          const errors = validateStep(step, !asDraft);
          if (errors.length) {
            wState.step = step;
            renderWizard(errors);
            return;
          }
        }
        const finalTitle = wState.title.trim() || "Bài chưa đặt tên";
        const finalDuration = wState.duration === "" ? null : Number(wState.duration);
        const finalStart = wState.start;
        const finalDue = wState.due;
        const instructionsText =
          wState.description.trim() ||
          wState.questions.map((q, i) => `Câu ${i + 1}: ${q.q}`).join("\n");

        let targetAsg = editAsg;
        if (!targetAsg) {
          targetAsg = createAssignment({
            title: finalTitle,
            instructions: instructionsText,
            classIds: wState.classIds,
            subject: wState.subject,
            kind: wState.kind,
            due: finalDue,
            draft: asDraft,
          });
        }

        if (targetAsg) {
          Object.assign(targetAsg, {
            title: finalTitle,
            kind: wState.kind,
            subject: wState.subject,
            grade: Number(wState.grade),
            topic: wState.topic.trim(),
            description: wState.description.trim(),
            instructions: instructionsText,
            questions: wState.questions,
            questionIds: wState.questions.map((q) => q.id),
            questionCount: wState.questionCount
              ? Number(wState.questionCount)
              : wState.questions.length,
            duration: finalDuration,
            start: finalStart,
            due: finalDue,
            allowRetry: wState.allowRetry,
            maxAttempts: wState.allowRetry === true && wState.maxAttempts !== "" ? Number(wState.maxAttempts) : null,
            showAnswers: wState.showAnswers,
            resultPolicy: wState.resultPolicy,
            targetType: "class",
            classIds: wState.classIds,
            shuffle: wState.shuffle,
            password: wState.password.trim(),
            draft: asDraft,
            archived: false,
          });
          ASSIGNMENT_BY_ID[targetAsg.id] = targetAsg;
          persistAssignmentExt(targetAsg);
          refresh();
          dlg.close();
          toast(
            asDraft
              ? "Đã lưu đề chưa giao. Bạn có thể thiết lập và giao bài sau."
              : "Đã lưu và giao bài thành công.",
          );
        }
      };

      dlg
        .querySelector("#w-save-draft")
        ?.addEventListener("click", () => finalizeWizard(true));
      dlg
        .querySelector("#w-save-publish")
        ?.addEventListener("click", () => finalizeWizard(false));
    };

    renderWizard();
  }

  // =========================================================================
  // GIAO BÀI: LIỆT KÊ CÁC BÀI ĐÃ TICK CHỌN, BỎ CHỌN HỌC SINH (CHỈ CHỌN LỚP)
  // =========================================================================
  function openAssignModal(selectedIds = []) {
    const selectedAssignments = selectedIds
      .map((id) => ASSIGNMENT_BY_ID[id])
      .filter((a) => a && !a.deleted);
    if (!selectedAssignments.length) {
      return toast(
        "Vui lòng tick chọn ít nhất 1 bài ở bảng trước khi xác nhận giao.",
      );
    }

    const selectedClasses = new Set();
    let startVal = toLocalDT(selectedAssignments[0]?.start, "07:00");
    let dueVal = toLocalDT(selectedAssignments[0]?.due, "23:59");

    const renderAssignBody = (errMsg = "") => {
      const recipientSummary = selectedClasses.size
        ? `Lớp: ${[...selectedClasses].map((cid) => CLASSES.find((c) => c.id === cid)?.name || cid).join(", ")}`
        : "Chưa chọn lớp";

      shell(
        "Giao bài cho lớp",
        `
        ${errMsg ? `<div class="asg-err-box">${esc(errMsg)}</div>` : ""}
        <div class="asg-info-box">
          <h4 class="asg-info-box-title">Danh sách bài đã chọn (${selectedAssignments.length} bài)</h4>
          <div class="asg-selected-list">
            ${selectedAssignments
              .map((a, idx) => {
                const qCount =
                  a.questions?.length || a.questionIds?.length || 0;
                return `<div class="asg-selected-chip">
                  <span><b>${idx + 1}. ${esc(a.title)}</b> · ${esc(subjectName(a.subject))} (${esc(a.kind)})</span>
                  <span class="badge badge-neutral">${qCount} câu</span>
                </div>`;
              })
              .join("")}
          </div>
        </div>

        <div class="asg-info-box">
          <h4 class="asg-info-box-title">Chọn lớp &amp; thời gian giao bài</h4>
          <div style="margin-bottom:14px;">
            <div style="font-weight:600;font-size:13px;color:var(--color-text,#334155);margin-bottom:8px;">Chọn lớp áp dụng</div>
            <div style="display:flex;gap:14px;flex-wrap:wrap;">
              ${activeClasses()
                .map(
                  (c) => `<label class="check">
                  <input type="checkbox" name="ag-cls" value="${esc(c.id)}" ${selectedClasses.has(c.id) ? "checked" : ""}>
                  ${esc(c.name)}
                </label>`,
                )
                .join("")}
            </div>
          </div>
          <div class="asg-grid-2">
            <label>Thời gian bắt đầu<input class="input" type="datetime-local" id="ag-start" value="${esc(startVal)}"></label>
            <label>Hạn nộp bài<input class="input" type="datetime-local" id="ag-due" value="${esc(dueVal)}"></label>
          </div>
        </div>

        <div class="asg-summary-card">
          <b>Xác nhận giao bài:</b>
          <div>• Số lượng bài giao: <b>${selectedAssignments.length} bài</b></div>
          <div>• Lớp nhận bài: <b>${esc(recipientSummary)}</b></div>
          <div>• Hạn nộp: <b>${esc(dueVal.replace("T", " "))}</b></div>
        </div>
      `,
        `<button class="btn btn-primary" id="ag-confirm" type="button">Xác nhận giao bài</button><button class="btn" data-close type="button">Đóng</button>`,
      );

      dlg.querySelectorAll("input[name='ag-cls']").forEach((chk) => {
        chk.addEventListener("change", () => {
          chk.checked
            ? selectedClasses.add(chk.value)
            : selectedClasses.delete(chk.value);
          renderAssignBody();
        });
      });
      dlg.querySelector("#ag-start").addEventListener("change", (e) => {
        startVal = e.target.value;
        renderAssignBody();
      });
      dlg.querySelector("#ag-due").addEventListener("change", (e) => {
        dueVal = e.target.value;
        renderAssignBody();
      });

      dlg.querySelector("#ag-confirm").addEventListener("click", () => {
        const newClasses = [...selectedClasses];
        selectedAssignments.forEach((target) => {
          const mergedClasses = target.draft
            ? newClasses
            : [...new Set([...(target.classIds || []), ...newClasses])];

          Object.assign(target, {
            classIds: mergedClasses,
            targetType: "class",
            start: startVal,
            due: dueVal,
            draft: false,
            archived: false,
          });
          persistAssignmentExt(target);
        });

        if (selectionApi?.clearSelectedIds) selectionApi.clearSelectedIds();
        refresh();
        dlg.close();
        toast(
          `Đã giao thành công ${selectedAssignments.length} bài${newClasses.length ? ` cho ${newClasses.length} lớp` : ""}!`,
        );
      });
    };

    renderAssignBody();
  }

  // =========================================================================
  // CHI TIẾT ĐỀ: HIỂN THỊ TẤT CẢ CÂU HỎI, CHỈNH SỬA TRỰC TIẾP,
  // NHÂN BẢN / XUẤT FILE PDF / XÓA Ở CUỐI FORM CHI TIẾT
  // =========================================================================
  function detail(id) {
    const asg = ASSIGNMENT_BY_ID[id];
    if (!asg) return;

    const editState = {
      title: asg.title || "",
      subject: asg.subject || SUBJECTS[0]?.id || "math",
      kind: asg.kind || "Bài kiểm tra",
      grade: String(asg.grade || "1"),
      topic: asg.topic || "",
      duration: asg.duration ?? "",
      start: asg.start ? toLocalDT(asg.start, "07:00") : "",
      due: asg.due ? toLocalDT(asg.due, "23:59") : "",
      description: asg.description || asg.instructions || "",
      questions: resolveQuestionsList(asg),
    };

    const syncDetailDomToState = () => {
      const tInp = dlg.querySelector("#det-title");
      if (tInp) editState.title = tInp.value;
      const sInp = dlg.querySelector("#det-subject");
      if (sInp) editState.subject = sInp.value;
      const kInp = dlg.querySelector("#det-kind");
      if (kInp) editState.kind = kInp.value;
      const gInp = dlg.querySelector("#det-grade");
      if (gInp) editState.grade = gInp.value;
      const topInp = dlg.querySelector("#det-topic");
      if (topInp) editState.topic = topInp.value;
      const durInp = dlg.querySelector("#det-duration");
      if (durInp) editState.duration = durInp.value === "" ? null : Number(durInp.value);
      const stInp = dlg.querySelector("#det-start");
      if (stInp) editState.start = stInp.value;
      const dueInp = dlg.querySelector("#det-due");
      if (dueInp) editState.due = dueInp.value;
      const descInp = dlg.querySelector("#det-desc");
      if (descInp) editState.description = descInp.value;

      dlg.querySelectorAll(".asg-det-q-card").forEach((card) => {
        const idx = +card.dataset.detQIdx;
        const q = editState.questions[idx];
        if (!q) return;
        const qTxt = card.querySelector(".det-q-text");
        if (qTxt) q.q = qTxt.value;

        if (q.type === "Điền đáp án" || q.type === "Tự luận") {
          const fillInp = card.querySelector(".det-q-fill");
          if (fillInp) q.answer = fillInp.value;
        } else if (q.type === "Đúng - Sai" || q.type === "Đúng / Sai") {
          const cor = card.querySelector(
            `input[name="det-cor-${idx}"]:checked`,
          );
          if (cor) { q.correct = +cor.value; q.answer = q.correct === 0 ? "Đúng" : "Sai"; }
        } else {
          card.querySelectorAll(".det-q-opt").forEach((optInp) => {
            q.options[+optInp.dataset.optIdx] = optInp.value;
          });
          const cor = card.querySelector(
            `input[name="det-cor-${idx}"]:checked`,
          );
          if (cor) q.correct = +cor.value;
        }
        const explanation = card.querySelector(".det-q-explanation");
        if (explanation) q.explanation = explanation.value;
      });
    };

    const renderDetailModal = () => {
      const qCardsHtml = editState.questions
        .map((q, idx) => {
          const qType = q.type || (q.options ? "Trắc nghiệm" : "Điền đáp án");
          let answerBlock = "";
          if (qType === "Tự luận") {
            answerBlock = `<div class="asg-field"><label>Đáp án tham khảo / Hướng dẫn chấm</label><textarea class="input det-q-fill" rows="3">${esc(q.answer || "")}</textarea></div>`;
          } else if (qType === "Điền đáp án") {
            answerBlock = `<div class="asg-field" style="margin-top:8px;">
              <label>Đáp án chính xác</label>
              <input class="input det-q-fill" value="${esc(q.answer || "")}" placeholder="Nhập đáp án đúng...">
            </div>`;
          } else if (qType === "Đúng - Sai" || qType === "Đúng / Sai") {
            const correct = q.answer ? (q.answer === "Đúng" ? 0 : 1) : Number(q.correct || 0);
            answerBlock = `<div style="display:flex;gap:16px;margin-top:8px;">
              <label class="check"><input type="radio" name="det-cor-${idx}" value="0" ${correct === 0 ? "checked" : ""}> Đúng</label>
              <label class="check"><input type="radio" name="det-cor-${idx}" value="1" ${correct === 1 ? "checked" : ""}> Sai</label>
            </div>`;
          } else {
            const opts =
              Array.isArray(q.options) && q.options.length
                ? q.options
                : ["", "", "", ""];
            q.options = opts;
            answerBlock = opts
              .map(
                (opt, oi) => `
                <div class="asg-det-opt-row">
                  <input type="radio" name="det-cor-${idx}" value="${oi}" ${Number(q.correct) === oi ? "checked" : ""} title="Đáp án đúng">
                  <b style="min-width:18px;">${String.fromCharCode(65 + oi)}.</b>
                  <input class="input grow det-q-opt" data-opt-idx="${oi}" value="${esc(opt)}" placeholder="Phương án ${String.fromCharCode(65 + oi)}">
                </div>`,
              )
              .join("");
          }

          return `<div class="asg-det-q-card" data-det-q-idx="${idx}">
            <div class="asg-det-q-head">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="asg-q-badge">Câu ${idx + 1}</span>
                <span class="muted" style="font-size:12px;">${esc(qType)} · ${esc(q.level || "Nhận biết")}</span>
              </div>
              <div class="asg-q-tools">
                <button class="btn btn-sm" data-det-up="${idx}" type="button" ${idx === 0 ? "disabled" : ""} title="Lên">↑</button>
                <button class="btn btn-sm" data-det-down="${idx}" type="button" ${idx === editState.questions.length - 1 ? "disabled" : ""} title="Xuống">↓</button>
                <button class="btn btn-sm" data-det-del-q="${idx}" type="button" style="color:#dc2626;">Xóa câu</button>
              </div>
            </div>
            <div class="asg-field">
              <label>Nội dung câu hỏi</label>
              <textarea class="input det-q-text" rows="2">${esc(q.q || "")}</textarea>
            </div>
            ${answerBlock}
            <div class="asg-field"><label>Lời giải / Giải thích</label><textarea class="input det-q-explanation" rows="2">${esc(q.explanation || "")}</textarea></div>
          </div>`;
        })
        .join("");

      shell(
        `Chi tiết đề bài: ${asg.title}`,
        `
        <div class="asg-info-box">
          <h4 class="asg-info-box-title">
            <span>Thông tin chung</span>
            <span class="muted" style="font-size:12px;font-weight:500;">Ngày tạo: ${fmtDate(asg.created)}</span>
          </h4>
          <div class="asg-grid-2">
            <label class="asg-col-full">Tên bài
              <input class="input" id="det-title" value="${esc(editState.title)}">
            </label>
            <label>Môn học
              <select class="select" id="det-subject">
                ${SUBJECTS.map((s) => `<option value="${s.id}" ${s.id === editState.subject ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
              </select>
            </label>
            <label>Loại bài
              <select class="select" id="det-kind">
                <option value="Bài tập" ${editState.kind === "Bài tập" ? "selected" : ""}>Bài tập</option>
                <option value="Bài kiểm tra" ${editState.kind === "Bài kiểm tra" ? "selected" : ""}>Bài kiểm tra</option>
              </select>
            </label>
            <label>Khối lớp
              <select class="select" id="det-grade">
                ${[1, 2, 3, 4, 5].map((g) => `<option value="${g}" ${String(g) === editState.grade ? "selected" : ""}>Lớp ${g}</option>`).join("")}
              </select>
            </label>
            <label>Thời gian làm bài (phút)
              <input class="input" id="det-duration" type="number" min="1" value="${esc(editState.duration)}">
            </label>
            <label>Thời gian bắt đầu
              <input class="input" id="det-start" type="datetime-local" value="${esc(editState.start)}">
            </label>
            <label>Hạn nộp bài
              <input class="input" id="det-due" type="datetime-local" value="${esc(editState.due)}">
            </label>
            <label class="asg-col-full">Mô tả / Hướng dẫn làm bài
              <textarea class="input" id="det-desc" rows="2">${esc(editState.description)}</textarea>
            </label>
          </div>
        </div>

        <div class="asg-info-box" style="margin-bottom:0;">
          <div class="asg-info-box-title">
            <span>Danh sách câu hỏi trong đề (${editState.questions.length} câu — chỉnh sửa trực tiếp)</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="btn btn-sm" id="det-add-from-qb" type="button">+ Thêm từ Ngân hàng</button>
              <button class="btn btn-sm" id="det-import-word" type="button">Nhập từ Word</button>
              <button class="btn btn-sm" id="det-add-q" type="button">+ Thêm câu hỏi</button>
            </div>
          </div>
          <div id="det-questions-list">
            ${
              qCardsHtml ||
              `<p class="muted" style="text-align:center;padding:24px;border:1px dashed var(--color-border,#cbd5e1);border-radius:10px;background:#fff;">Đề hiện chưa có câu hỏi nào. Bấm "+ Thêm câu hỏi" hoặc "+ Thêm từ Ngân hàng" để bổ sung.</p>`
            }
          </div>
        </div>
        `,
        `
        <div class="asg-det-foot">
          <div class="asg-det-foot-left">
            <button class="btn" id="det-clone" type="button">Nhân bản</button>
            <button class="btn" id="det-export-pdf" type="button">Xuất file PDF</button>
            <button class="btn" id="det-delete" type="button" style="color:#dc2626;">Xóa</button>
          </div>
          <div class="asg-det-foot-right">
            <button class="btn btn-primary" id="det-save" type="button">Lưu thay đổi</button>
            <button class="btn" data-close type="button">Đóng</button>
          </div>
        </div>
        `,
      );

      // Reorder / Xóa câu hỏi trực tiếp trong Chi tiết
      dlg.querySelectorAll("[data-det-up]").forEach((btn) => {
        btn.addEventListener("click", () => {
          syncDetailDomToState();
          const idx = +btn.dataset.detUp;
          if (idx <= 0) return;
          [editState.questions[idx - 1], editState.questions[idx]] = [
            editState.questions[idx],
            editState.questions[idx - 1],
          ];
          renderDetailModal();
        });
      });

      dlg.querySelectorAll("[data-det-down]").forEach((btn) => {
        btn.addEventListener("click", () => {
          syncDetailDomToState();
          const idx = +btn.dataset.detDown;
          if (idx >= editState.questions.length - 1) return;
          [editState.questions[idx + 1], editState.questions[idx]] = [
            editState.questions[idx],
            editState.questions[idx + 1],
          ];
          renderDetailModal();
        });
      });

      dlg.querySelectorAll("[data-det-del-q]").forEach((btn) => {
        btn.addEventListener("click", () => {
          syncDetailDomToState();
          editState.questions.splice(+btn.dataset.detDelQ, 1);
          renderDetailModal();
        });
      });

      // Thêm câu mới trực tiếp
      dlg.querySelector("#det-add-q")?.addEventListener("click", () => {
        syncDetailDomToState();
        subDlg.innerHTML = `<div class="dialog-head"><h2>Chọn dạng câu hỏi</h2><button class="dialog-x" data-sub-close type="button">×</button></div><div class="dialog-body"><label for="det-new-type">Dạng câu hỏi</label><select class="select" id="det-new-type"><option value="">Chọn dạng trước khi nhập</option>${QUESTION_TYPES.map(type => `<option>${esc(type)}</option>`).join("")}</select></div><div class="dialog-foot"><button class="btn btn-primary" id="det-new-confirm" type="button" disabled>Tiếp tục</button><button class="btn" data-sub-close type="button">Hủy</button></div>`;
        const select = subDlg.querySelector("#det-new-type"), confirm = subDlg.querySelector("#det-new-confirm");
        select.addEventListener("change", () => { confirm.disabled = !select.value; });
        confirm.addEventListener("click", () => {
          const type = select.value;
          if (!QUESTION_TYPES.includes(type)) return;
          editState.questions.push({
            id: `q_det_${crypto.randomUUID()}`,
            q: "",
            type,
            level: "Thông hiểu",
            topic: editState.topic || "Tổng hợp",
            options: type === QUESTION_TYPES[0] ? ["", "", "", ""] : type === QUESTION_TYPES[1] ? ["Đúng", "Sai"] : [],
            correct: 0,
            answer: type === QUESTION_TYPES[1] ? "Đúng" : "",
          });
          subDlg.close();
          renderDetailModal();
          const card = dlg.querySelector(".asg-det-q-card:last-child");
          card?.scrollIntoView({ block: "nearest" });
          card?.querySelector(".det-q-text")?.focus();
        });
        subDlg.showModal();
      });

      dlg.querySelector("#det-import-word").addEventListener("click", () => {
        syncDetailDomToState();
        subDlg.innerHTML = `<div class="dialog-head"><h2>Nhập câu hỏi từ Word</h2><button class="dialog-x" data-sub-close type="button">×</button></div><div class="dialog-body"><p>Hỗ trợ trắc nghiệm, đúng/sai, điền đáp án và tự luận. Xem lại danh sách trước khi thêm vào đề.</p><button class="btn" id="det-word-sample" type="button">↓ Tải file mẫu</button><label for="det-word-file">Chọn file Word</label><input type="file" id="det-word-file" accept=".docx,.doc,.txt"><p id="det-word-status" role="status"></p><div id="det-word-preview"></div></div><div class="dialog-foot"><button class="btn btn-primary" id="det-word-confirm" type="button" disabled>Thêm vào đề</button><button class="btn" data-sub-close type="button">Hủy</button></div>`;
        let imported = [], generation = 0;
        const confirm = subDlg.querySelector("#det-word-confirm"), status = subDlg.querySelector("#det-word-status"), preview = subDlg.querySelector("#det-word-preview");
        subDlg.querySelector("#det-word-sample").addEventListener("click", downloadSampleWordFile);
        subDlg.querySelector("#det-word-file").addEventListener("change", async e => {
          const revision = ++generation;
          imported = []; confirm.disabled = true; preview.replaceChildren(); status.textContent = "";
          const file = e.target.files?.[0]; if (!file) return;
          status.textContent = "Đang đọc file…";
          try {
            const questions = parseQuestionsFromText(await extractTextFromWordFile(file));
            if (revision !== generation || !subDlg.open) return;
            imported = questions;
            preview.innerHTML = questions.map((q,i) => `<article class="asg-info-box"><b>Câu ${i+1} · ${esc(q.type)}</b><p>${esc(q.q)}</p><p>Đáp án: ${esc(q.answer)}</p><p>Lời giải: ${esc(q.explanation)}</p></article>`).join("");
            status.textContent = `Đã đọc ${questions.length} câu. Chỉ thêm vào đề sau khi xác nhận.`;
            confirm.disabled = false;
          } catch (error) { if (revision === generation) status.textContent = error.message || "Không đọc được file."; }
        });
        confirm.addEventListener("click", () => {
          if (!imported.length) return;
          editState.questions.push(...imported.map(q => ({...q, id:`q_det_${crypto.randomUUID()}`, level:"Thông hiểu", topic:editState.topic || "Tổng hợp"})));
          subDlg.close(); renderDetailModal();
        });
        subDlg.showModal();
      });

      // Thêm câu từ Ngân hàng vào chi tiết
      dlg.querySelector("#det-add-from-qb")?.addEventListener("click", () => {
        syncDetailDomToState();
        const existingIds = new Set(editState.questions.map((q) => q.id));
        const pool = QUESTIONS.filter(
          (q) => !q.deleted && q.subject === editState.subject,
        );
        subDlg.innerHTML = `
          <div class="dialog-head">
            <h2>Chọn thêm câu hỏi từ Ngân hàng (${esc(subjectName(editState.subject))})</h2>
            <button class="dialog-x" data-sub-close type="button">×</button>
          </div>
          <div class="dialog-body">
            <div class="asg-picker-list">
              ${
                pool
                  .map(
                    (q) => `
                <label class="asg-picker-row">
                  <input type="checkbox" value="${esc(q.id)}" ${existingIds.has(q.id) ? "disabled checked" : ""}>
                  <div>
                    <div><b>${esc(q.q)}</b></div>
                    <div class="muted" style="font-size:12px;">Lớp ${q.grade} · ${esc(q.topic || "")} · ${esc(q.level)}</div>
                  </div>
                </label>`,
                  )
                  .join("") ||
                `<p class="muted">Không có câu hỏi nào thuộc môn này.</p>`
              }
            </div>
          </div>
          <div class="dialog-foot">
            <button class="btn btn-primary" id="det-pick-qb-ok" type="button">Thêm vào đề</button>
            <button class="btn" data-sub-close type="button">Hủy</button>
          </div>`;
        subDlg
          .querySelector("#det-pick-qb-ok")
          .addEventListener("click", () => {
            const picked = [
              ...subDlg.querySelectorAll(
                ".asg-picker-list input:checked:not(:disabled)",
              ),
            ].map((i) => i.value);
            picked.forEach((qid) => {
              const found = QUESTIONS.find((q) => q.id === qid);
              if (found) editState.questions.push({ ...found });
            });
            subDlg.close();
            renderDetailModal();
          });
        subDlg.showModal();
      });

      // Lưu thay đổi trực tiếp
      dlg.querySelector("#det-save")?.addEventListener("click", () => {
        syncDetailDomToState();
        const finalTitle = editState.title.trim() || "Bài chưa đặt tên";
        const instructionsText =
          editState.description.trim() ||
          editState.questions.map((q, i) => `Câu ${i + 1}: ${q.q}`).join("\n");

        Object.assign(asg, {
          title: finalTitle,
          subject: editState.subject,
          kind: editState.kind,
          grade: Number(editState.grade),
          duration: editState.duration,
          start: editState.start,
          due: editState.due,
          description: editState.description.trim(),
          instructions: instructionsText,
          questions: editState.questions,
          questionIds: editState.questions.map((q) => q.id),
          questionCount: editState.questions.length,
        });
        ASSIGNMENT_BY_ID[asg.id] = asg;
        persistAssignmentExt(asg);
        refresh();
        toast("Đã lưu toàn bộ chỉnh sửa của đề bài!");
      });

      // Nhân bản (ở cuối form chi tiết)
      dlg.querySelector("#det-clone")?.addEventListener("click", () => {
        syncDetailDomToState();
        const copy = createAssignment({
          title: `${editState.title.trim() || asg.title} (Bản sao)`,
          instructions: editState.description.trim() || asg.instructions || "",
          classIds: asg.classIds ? [...asg.classIds] : [],
          subject: editState.subject,
          kind: editState.kind,
          due: editState.due || toISO(DEMO_NOW),
        });
        if (copy) {
          Object.assign(copy, {
            ...asg,
            id: copy.id,
            title: `${editState.title.trim() || asg.title} (Bản sao)`,
            subject: editState.subject,
            kind: editState.kind,
            grade: Number(editState.grade),
            duration: editState.duration,
            description: editState.description.trim(),
            questions: editState.questions.map((q) => ({
              ...q,
              options: q.options ? [...q.options] : undefined,
            })),
            questionIds: editState.questions.map((q) => q.id),
            draft: true,
            archived: false,
          });
          ASSIGNMENT_BY_ID[copy.id] = copy;
          persistAssignmentExt(copy);
          refresh();
          toast("Đã nhân bản bài thành công!");
        }
      });

      // Xuất file PDF (ở cuối form chi tiết)
      dlg.querySelector("#det-export-pdf")?.addEventListener("click", () => {
        syncDetailDomToState();
        exportAssignmentToPdfWindow(
          {
            ...asg,
            title: editState.title.trim() || asg.title,
            subject: editState.subject,
            kind: editState.kind,
            duration: editState.duration,
            description: editState.description.trim(),
          },
          editState.questions,
        );
      });

      // Xóa bài (ở cuối form chi tiết)
      dlg.querySelector("#det-delete")?.addEventListener("click", () => {
        if (!confirm(`Bạn có chắc chắn muốn xóa bài "${asg.title}" không?`))
          return;
        asg.deleted = true;
        const idx = ASSIGNMENTS.findIndex((x) => x.id === asg.id);
        if (idx >= 0) ASSIGNMENTS.splice(idx, 1);
        delete ASSIGNMENT_BY_ID[asg.id];
        removeAssignmentExt(asg.id);
        refresh();
        dlg.close();
        toast("Đã xóa bài.");
      });
    };

    renderDetailModal();
  }

  root.addEventListener("click", (e) => {
    if (e.target.closest("[data-sub-close]")) {
      subDlg.close();
      return;
    }

    const b = e.target.closest("button");
    if (b) {
      if (b.id === "asg-add") {
        openWizard(null, []);
        return;
      }
      if (b.id === "asg-confirm-assign") {
        const ids = selectionApi?.getSelectedIds
          ? selectionApi.getSelectedIds()
          : [];
        openAssignModal(ids);
        return;
      }
      if (b.hasAttribute("data-close")) {
        dlg.close();
        return;
      }
      if (b.dataset.detail) {
        detail(b.dataset.detail);
        return;
      }
      return;
    }

    if (e.target.closest("input[type='checkbox']")) return;
    const row = e.target.closest("tr[data-row-detail]");
    if (row) detail(row.dataset.rowDetail);
  });

  if (preset?.open === "create" || preset?.questionIds?.length) {
    openWizard(null, preset.questionIds || []);
  } else if (preset?.assignmentId) {
    detail(preset.assignmentId);
  }

  return () => {
    if (subDlg.open) subDlg.close();
    subDlg.remove();
    if (dlg.open) dlg.close();
    dlg.remove();
  };
}
