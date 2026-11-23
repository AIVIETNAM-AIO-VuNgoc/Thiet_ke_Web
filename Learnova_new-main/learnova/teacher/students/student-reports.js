import { ACCOUNT, STUDENT_BY_ID, studentSummary, fmtScore, demoNow } from "../../assets/js/data.js";
import { addLog } from "../../assets/js/reports.js";

export function reportTargets(ids) {
  return [...new Set(ids)].map((id) => STUDENT_BY_ID[id]).filter((s) => s?.link === "linked" && s.parent);
}

export function recordStudentReports(ids) {
  if (ACCOUNT.plan !== "pro") throw new Error("Tính năng gửi báo cáo cho phụ huynh thuộc gói Pro.");
  const targets = reportTargets(ids);
  if (!targets.length || targets.length !== new Set(ids).size)
    throw new Error("Chỉ chọn học sinh còn tồn tại và đã liên kết phụ huynh.");
  const entry = {
    at: demoNow().getTime(), scope: targets.length === 1 ? targets[0].name : `${targets.length} học sinh được chọn`,
    count: targets.length, skipped: 0, recipients: targets.map((s) => s.id),
    content: ["Điểm từng môn", "Tỷ lệ nộp bài", "Số bài quá hạn"], channels: ["Thông báo trong ứng dụng"],
    status: "Đã ghi nhận (bản minh họa)",
    snapshots: targets.map((s) => {
      const summary = studentSummary(s.id);
      return {
        studentId: s.id, name: s.name, parent: { ...s.parent },
        average: fmtScore(summary.avg), bySubject: structuredClone(summary.bySubject),
        submissionRate: summary.rate, missing: summary.missing,
      };
    }),
  };
  if (!addLog(entry)) throw new Error("Không lưu được lịch sử báo cáo. Chưa ghi nhận gửi báo cáo.");
  return entry;
}
