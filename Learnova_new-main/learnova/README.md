# Learnova – giao diện giáo viên tiểu học (lớp 1–5, 3 môn: Toán, Tiếng Việt, Tiếng Anh)

Chạy bằng máy chủ cục bộ (trang nạp partial bằng fetch/import nên không mở trực tiếp file:// được):

    cd learnova
    python -m http.server 8000      # rồi mở http://localhost:8000
    # hoặc dùng VS Code → Live Server

## Cấu trúc
- index.html             : khung chung (sidebar + topbar + vùng nội dung + footer)
- assets/css/main.css    : biến màu (kể cả màu theo môn), font, cỡ chữ, layout, component dùng chung
- assets/js/main.js      : nạp partial + router hash (#/overview, #/analytics, ...)
- assets/js/data.js      : **CƠ SỞ DỮ LIỆU DUY NHẤT** – tài khoản, gói dịch vụ, môn học, lớp, học sinh + phụ huynh,
                           bài, kết quả, ngân hàng câu hỏi và toàn bộ hàm thống kê. Mọi trang đều đọc từ đây.
- assets/js/reports.js   : lịch sử gửi kết quả cho phụ huynh (lưu localStorage)
- assets/js/legal.js     : mục lục cho trang Chính sách / Điều khoản
- partials/{topbar,sidebar,footer}/ : mỗi phần có .html .css .js
- teacher/<trang>/       : overview, classes, students, question-bank, assignments, analytics, profile, billing, policy, terms

## Dữ liệu minh họa
- 5 lớp (1A, 2B, 3A, 4C, 5A), 165 học sinh, 18 bài, ~560 lượt nộp bài sinh tự động (cố định, lần nào mở cũng giống nhau).
- "Hôm nay" của bản demo là 28/11/2026 (DEMO_NOW trong data.js).
- Đổi `ACCOUNT.plan` thành "free" để thử khóa tính năng gửi kết quả cho phụ huynh (gói Pro).
- Ngưỡng mức đánh giá: RESULT_LEVELS; ngưỡng cây khỏe/nở hoa: HEALTHY_THRESHOLD, BLOOM_THRESHOLD.
- Thông tin phụ huynh chỉnh sửa trong trang Học sinh được lưu trong trình duyệt (localStorage).
