import { getStudentSession } from "../assets/js/auth.js";
import { escapeHTML } from "../assets/js/data.js";
import { isNotificationEnabled } from "../assets/js/prefs.js";
import { TASKS, sampleDeadline } from "./overview/data.js";

const PRIORITY = { overdue: 3, due: 2, resume: 1, new: 0, product: 0 };
export function prioritizedNotifications(items, now = Date.now()) {
  return items.filter((item) => !item.dismissed).map((item) =>
    item.kind === "due" && item.deadline <= now ? { ...item, kind: "overdue", type: "overdue" } : { ...item },
  ).sort((a, b) => (PRIORITY[b.kind] ?? 0) - (PRIORITY[a.kind] ?? 0) || b.at - a.at);
}

// Một nguồn thông báo dùng chung cho chuông và dải nổi bật trên Tổng quan.
export function studentNotifications() {
  const session = getStudentSession();
  if (!session) return [];
  const key = `learnova.overview:student:${session.email}`;
  let state = {};
  try { state = JSON.parse(localStorage.getItem(key) || "{}"); } catch { /* Dùng dữ liệu mẫu mặc định. */ }
  if (!state || typeof state !== "object" || Array.isArray(state)) state = {};
  const deadline = Number.isFinite(state.deadline) && state.deadline > 0 ? state.deadline : sampleDeadline();
  if (deadline !== state.deadline) {
    state.deadline = deadline;
    try { localStorage.setItem(key, JSON.stringify(state)); } catch { /* Vẫn hiển thị thông báo. */ }
  }
  const created = deadline - 36 * 3600000;
  const types = { overdue: "overdue", due: "dueSoon", resume: "inProgress", new: "assignmentNew" };
  const items = TASKS.map((task, index) => ({
    id: `student-task-${task.id}`, kind: task.status, type: types[task.status],
    at: created + index * 60000, title: `${task.title} · ${task.className}`,
    description: task.status === "new" ? `${task.teacher} vừa giao bài mới. Cùng khám phá nhé!` : task.note,
    deadline: task.status === "due" ? deadline : undefined,
    route: "#/assignments", taskId: task.id,
    html: `<b>${escapeHTML(task.title)}</b> · ${escapeHTML(task.className)}<br>${escapeHTML(task.note)}`,
  }));
  return prioritizedNotifications(items).filter((item) => isNotificationEnabled(item.type));
}
