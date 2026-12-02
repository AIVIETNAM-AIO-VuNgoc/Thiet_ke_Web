import {
  ASSIGNMENTS,
  SUBJECTS,
  subjectName,
  classLabel,
  fmtDate,
} from "../../assets/js/data.js";
import { mountAssignmentFlows, hydrateAssignmentsExt } from "./flows.js";
import { getDefaultFilters } from "../../assets/js/prefs.js";
import { esc } from "../../assets/js/learning.js";

const PER_PAGE = 8;
const ASG_SESSION_KEY = "learnova.asg.filters";

export function init(root) {
  hydrateAssignmentsExt();

  let sessionState = {};
  try {
    sessionState = JSON.parse(sessionStorage.getItem(ASG_SESSION_KEY) || "{}");
  } catch {}

  let page = sessionState.page || 1;
  let selectMode = false;
  const checkedIds = new Set();
  const $ = (s) => root.querySelector(s);

  let preset = null;
  try {
    preset = JSON.parse(
      sessionStorage.getItem("learnova.asg.preset") || "null",
    );
    sessionStorage.removeItem("learnova.asg.preset");
  } catch {}

  $("#asg-subject").insertAdjacentHTML(
    "beforeend",
    SUBJECTS.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join(
      "",
    ),
  );

  if (sessionState.search) $("#asg-search").value = sessionState.search;
  const preferred = getDefaultFilters().subject;
  const subject =
    sessionState.subject ??
    (SUBJECTS.some((s) => s.id === preferred) ? preferred : "");
  $("#asg-subject").value = preset ? sessionState.subject || "" : subject;
  if (sessionState.kind) $("#asg-kind").value = sessionState.kind;
  if (sessionState.sort) $("#asg-sort").value = sessionState.sort;

  function saveSession() {
    try {
      sessionStorage.setItem(
        ASG_SESSION_KEY,
        JSON.stringify({
          page,
          search: $("#asg-search").value,
          subject: $("#asg-subject").value,
          kind: $("#asg-kind").value,
          sort: $("#asg-sort").value,
        }),
      );
    } catch {}
  }

  function hasActiveFilters() {
    return Boolean(
      $("#asg-search").value.trim() ||
      $("#asg-subject").value ||
      $("#asg-kind").value,
    );
  }

  function syncSelectModeUI() {
    const section = $(".page-asg");
    if (section) section.classList.toggle("is-selecting", selectMode);

    const toggleBtn = $("#asg-toggle-assign");
    if (toggleBtn) {
      toggleBtn.textContent = selectMode ? "Hủy giao bài" : "Giao bài";
    }
  }

  function updateAssignSelectionUI(slice = []) {
    const activeSet = new Set(
      ASSIGNMENTS.filter((a) => !a.deleted).map((a) => a.id),
    );
    for (const id of [...checkedIds]) {
      if (!activeSet.has(id)) checkedIds.delete(id);
    }
    const countEl = $("#asg-selected-count");
    const btn = $("#asg-confirm-assign");
    if (countEl) countEl.textContent = checkedIds.size;
    if (btn) btn.hidden = !selectMode || checkedIds.size === 0;

    const checkAll = $("#asg-check-all");
    if (checkAll) {
      checkAll.checked =
        selectMode &&
        slice.length > 0 &&
        slice.every((a) => checkedIds.has(a.id));
    }
  }

  function getFilteredRows() {
    const q = $("#asg-search").value.trim().toLowerCase();
    const sub = $("#asg-subject").value;
    const k = $("#asg-kind").value;

    const rows = ASSIGNMENTS.filter(
      (a) =>
        !a.deleted &&
        a.title.toLowerCase().includes(q) &&
        (!sub || a.subject === sub) &&
        (!k || a.kind === k),
    );

    return [...rows].sort((x, y) =>
      $("#asg-sort").value === "due"
        ? (x.due || "").localeCompare(y.due || "")
        : (y.created || "").localeCompare(x.created || ""),
    );
  }

  function render() {
    syncSelectModeUI();
    $("#asg-clear-filter").hidden = !hasActiveFilters();

    const rows = getFilteredRows();
    const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
    page = Math.min(page, pages);
    const start = (page - 1) * PER_PAGE;
    const slice = rows.slice(start, start + PER_PAGE);

    $("#asg-body").innerHTML =
      slice
        .map((a) => {
          const qCount = a.questions?.length || a.questionIds?.length || 0;
          const clsText = classLabel(a);
          return `<tr data-row-detail="${esc(a.id)}" style="cursor:pointer;">
            <td class="asg-check-col">
              <input type="checkbox" class="asg-row-check" data-check="${esc(a.id)}" ${checkedIds.has(a.id) ? "checked" : ""}>
            </td>
            <td>
              <button class="asg-title" data-detail="${esc(a.id)}" type="button">${esc(a.title)}</button>
              <small>${qCount ? `${qCount} câu` : "Chưa có câu hỏi"}${clsText ? ` · Lớp ${esc(clsText)}` : ""}</small>
            </td>
            <td>${esc(subjectName(a.subject))}</td>
            <td><span class="badge ${a.kind === "Bài tập" ? "badge-neutral" : ""}">${esc(a.kind)}</span></td>
            <td>${fmtDate(a.created)}</td>
            <td class="asg-row-actions">
              <button class="btn btn-sm" data-detail="${esc(a.id)}" type="button">Chi tiết</button>
            </td>
          </tr>`;
        })
        .join("") ||
      `<tr><td colspan="${selectMode ? 6 : 5}" class="muted" style="text-align:center;padding:32px">Chưa có bài nào phù hợp.</td></tr>`;

    $("#asg-range").textContent = rows.length
      ? `Hiển thị ${start + 1}–${start + slice.length} / ${rows.length} bài`
      : "";
    $("#asg-pages").innerHTML = Array.from(
      { length: pages },
      (_, i) =>
        `<button data-p="${i + 1}" class="${i + 1 === page ? "is-active" : ""}">${i + 1}</button>`,
    ).join("");

    updateAssignSelectionUI(slice);
    saveSession();
  }

  $("#asg-toggle-assign").addEventListener("click", () => {
    selectMode = !selectMode;
    if (!selectMode) checkedIds.clear();
    render();
  });

  ["#asg-search", "#asg-subject", "#asg-kind", "#asg-sort"].forEach((s) => {
    $(s).addEventListener("input", () => {
      page = 1;
      render();
    });
  });

  $("#asg-clear-filter").addEventListener("click", () => {
    $("#asg-search").value = "";
    $("#asg-subject").value = "";
    $("#asg-kind").value = "";
    page = 1;
    render();
  });

  $("#asg-body").addEventListener("click", (e) => {
    const chk = e.target.closest("[data-check]");
    if (chk) {
      e.stopPropagation();
      const id = chk.dataset.check;
      chk.checked ? checkedIds.add(id) : checkedIds.delete(id);
      const rows = getFilteredRows();
      const slice = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);
      updateAssignSelectionUI(slice);
      return;
    }

    const checkCell = e.target.closest(".asg-check-col");
    if (checkCell && selectMode) {
      e.stopPropagation();
      const input = checkCell.querySelector("[data-check]");
      if (input) {
        input.checked = !input.checked;
        const id = input.dataset.check;
        input.checked ? checkedIds.add(id) : checkedIds.delete(id);
        const rows = getFilteredRows();
        const slice = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);
        updateAssignSelectionUI(slice);
      }
    }
  });

  $("#asg-check-all").addEventListener("change", (e) => {
    if (!selectMode) return;
    const rows = getFilteredRows();
    const slice = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);
    slice.forEach((a) =>
      e.target.checked ? checkedIds.add(a.id) : checkedIds.delete(a.id),
    );
    render();
  });

  $("#asg-pages").addEventListener("click", (e) => {
    const b = e.target.closest("[data-p]");
    if (b) {
      page = +b.dataset.p;
      render();
    }
  });

  const cleanup = mountAssignmentFlows(root, render, preset, {
    getSelectedIds: () => [...checkedIds],
    clearSelectedIds: () => {
      checkedIds.clear();
      selectMode = false;
    },
  });
  render();
  return cleanup;
}
