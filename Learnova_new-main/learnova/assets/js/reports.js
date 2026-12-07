/* Lịch sử gửi kết quả cho phụ huynh (lưu trong trình duyệt, có dữ liệu mẫu ban đầu) */
import { REPORT_LOG_SEED } from "./data.js";
const KEY = "learnova.reportLog";

export function getLog() {
  try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); if (Array.isArray(v)) return v; } catch {}
  return [...REPORT_LOG_SEED];
}
export function addLog(entry) {
  const log = [entry, ...getLog()];
  try { localStorage.setItem(KEY, JSON.stringify(log)); }
  catch { globalThis.window?.Learnova?.toast?.('Không thể lưu lịch sử trong trình duyệt.'); return null; }
  return log;
}

export function studentReportHistory(studentId) {
  return getLog().filter((entry) => entry.recipients?.includes(studentId)).sort((a, b) => b.at - a.at);
}
