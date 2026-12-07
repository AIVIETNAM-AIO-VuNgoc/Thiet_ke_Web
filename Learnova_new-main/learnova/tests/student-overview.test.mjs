import test from "node:test";
import assert from "node:assert/strict";
import { stageOf, countdown, sampleDeadline } from "../student/overview/data.js";
import { prioritizedNotifications } from "../student/notifications.js";

test("Thông báo ưu tiên độ cấp thiết trước thời gian và chọn mới nhất khi cùng mức", () => {
  const source = [
    { id: "new", kind: "new", at: 100 },
    { id: "old-overdue", kind: "overdue", at: 1 },
    { id: "latest-overdue", kind: "overdue", at: 2 },
    { id: "due", kind: "due", at: 80, deadline: 200 },
    { id: "resume", kind: "resume", at: 90 },
    { id: "dismissed", kind: "overdue", at: 1000, dismissed: true },
  ];
  assert.deepEqual(prioritizedNotifications(source, 0).map((item) => item.id), ["latest-overdue", "old-overdue", "due", "resume", "new"]);
  assert.equal(source[0].id, "new");
  assert.equal(prioritizedNotifications([{ kind: "due", at: 1, deadline: 100 }], 100)[0].kind, "overdue");
  assert.deepEqual(prioritizedNotifications([]), []);
});

test("Cây chuyển giai đoạn đúng tại các ngưỡng tiến độ", () => {
  for (const [value, stage] of [[0, 0], [24, 0], [25, 1], [69, 1], [70, 2], [100, 2]]) assert.equal(stageOf(value), stage);
});
test("Đếm ngược cập nhật chính xác và dừng ở thời điểm hết hạn", () => {
  assert.equal(countdown(3661000, 0), "01:01:01");
  assert.equal(countdown(3661000, 1000), "01:01:00");
  assert.equal(countdown(1000, 1000), "Đã đến hạn nộp");
  assert.equal(countdown(1000, 2000), "Đã đến hạn nộp");
});
test("Hạn mẫu là 20 giờ ngày tiếp theo, kể cả khi qua tháng", () => {
  const deadline = new Date(sampleDeadline(new Date(2026, 10, 30, 23, 0)));
  assert.equal(deadline.getMonth(), 11);
  assert.equal(deadline.getDate(), 1);
  assert.equal(deadline.getHours(), 20);
});
