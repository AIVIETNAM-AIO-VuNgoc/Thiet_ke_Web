export const CLASSES = [
  { id: "math-3a", name: "Toán 3A", plant: "sunflower", completed: 6, total: 8, healthy: true },
  { id: "english-3c", name: "Tiếng Anh 3C", plant: "blossom", completed: 11, total: 12, healthy: true },
  { id: "vietnamese-3a", name: "Tiếng Việt 3A", plant: "leaf", completed: 6, total: 13, healthy: false },
  { id: "science-3a", name: "Khoa học 3A", plant: "bean", completed: 0, total: 4, healthy: true },
];
export const TASKS = [
  { id: "story", title: "Viết đoạn văn kể về người thân", className: "Tiếng Việt 3A", teacher: "Thầy Lê Quốc Bảo", status: "overdue", label: "Quá hạn", note: "Cần hoàn thành sớm", action: "Làm bài", classId: "vietnamese-3a" },
  { id: "multiply", title: "Luyện tập bảng nhân 7", className: "Toán 3A", teacher: "Cô Nguyễn Thu Lan", status: "resume", label: "Đang làm dở", note: "Đã làm 3/6 câu", action: "Làm tiếp", classId: "math-3a" },
  { id: "school", title: "Unit 5: My school things", className: "Tiếng Anh 3C", teacher: "Cô Phạm Mỹ Hương", status: "due", label: "Sắp đến hạn", note: "Hoàn thành trước ngày mai, 20:00", action: "Làm bài", classId: "english-3c" },
  { id: "plants", title: "Quan sát lá cây quanh em", className: "Khoa học 3A", teacher: "Thầy Đỗ Minh Khang", status: "new", label: "Bài mới", note: "Vừa được giao hôm nay", action: "Xem bài", classId: "science-3a" },
];
export const ACTIVITIES = [
  { title: "Bảng nhân 6 đã được chấm", detail: "Toán 3A · 9,0 điểm", time: "Hôm nay, 09:15", icon: "✓" },
  { title: "Đã nộp bài viết đoạn văn", detail: "Tiếng Việt 3A · Đang chờ cô nhận xét", time: "Hôm qua, 19:30", icon: "↗" },
  { title: "Hoàn thành Unit 4: Our school", detail: "Tiếng Anh 3C · 8,5 điểm", time: "Hôm qua, 16:45", icon: "★" },
  { title: "Nộp bài đúng hạn", detail: "Toán 3A · Thêm một bước tiến bộ!", time: "2 ngày trước, 20:10", icon: "✓" },
];
export const progressOf = (item) => Math.round(item.completed / item.total * 100);
export const stageOf = (progress) => progress < 25 ? 0 : progress < 70 ? 1 : 2;
export const STAGES = ["Hạt giống", "Cây non", "Cây trưởng thành"];

// Hạn bài mẫu được cố định từ lần mở đầu, không chạy lại sau mỗi lần tải trang.
export function sampleDeadline(now = new Date()) {
  const deadline = new Date(now);
  deadline.setDate(deadline.getDate() + 1);
  deadline.setHours(20, 0, 0, 0);
  return deadline.getTime();
}
export function countdown(deadline, now = Date.now()) {
  const seconds = Math.max(0, Math.floor((deadline - now) / 1000));
  if (!seconds) return "Đã đến hạn nộp";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds % 3600 / 60);
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}
