# Learnova – phiên bản học sinh (bản mẫu giao diện)

Mở `index.html` (hoặc `student/overview/overview.html`) trực tiếp bằng trình duyệt, không cần cài đặt hay máy chủ.

## Cấu trúc
```
index.html
css/
  tokens.css        biến màu, chữ, bo góc dùng chung (nạp fonts.css ở đầu file)
  theme.css         bảng màu, cỡ chữ, khoảng cách, --sidebar-w, --topbar-h (lấy từ nhánh Ngoc, giữ nguyên)
  fonts.css         khai báo phông chạy cục bộ: Be Vietnam Pro, Baloo 2, Poffina, Inter, Montserrat, JetBrains Mono
  shell.css         khung trang: sidebar + topbar + nội dung (lấy từ main.css của nhánh Ngoc)
  base.css          nền tảng dùng chung
  components.css    kiểu của Sidebar, Topbar, Tree, Bubble
js/
  runtime.js        bộ vẽ giao diện dùng chung (không cần thư viện ngoài)
  components/       tree.js, sidebar.js, topbar.js, bubble.js (mỗi file gồm HTML + logic)
assets/logo.png     logo Learnova (nền trong suốt, dùng ở Menu bên trái)
assets/fonts/       file phông + giấy phép của từng phông (Be Vietnam Pro woff2; Baloo 2, Poffina, Inter, Montserrat, JetBrains Mono ttf)
assets/trees/       19 hình cây (hướng dương, sen đá, cây xanh; 5 giai đoạn + héo/khát/cần chăm)
student/
  overview/         Tổng quan, khu vườn          (overview.html / .css / .js)
  classes/          Lớp học của tôi
  class-detail/     Chi tiết lớp (Toán 3A)
  assignments/      Bài tập
  do-assignment/    Làm bài
  results/          Kết quả học tập
  analytics/        Phân tích học tập
  notifications/    Thông báo
  profile/          Cá nhân & cài đặt
  journey/          Trang thử luật phát triển cây (dành cho nhóm phát triển)
  design-system/    Bảng mẫu thiết kế (dành cho nhóm phát triển)
```
## Khung trang, phông chữ
- Mỗi trang dùng `.app-shell` (sidebar 260px bên trái, topbar cao tối thiểu 108px, nội dung). Sidebar và topbar dính khi cuộn. Nút ☰ trên topbar ẩn/hiện sidebar (máy tính) hoặc kéo sidebar ra (điện thoại; bấm ra ngoài hoặc nhấn Esc để đóng).
- Tiêu đề trang (topbar) dùng **Poffina**, tiêu đề khối (`h2`, `h3`) dùng **Baloo 2**, chữ thường dùng **Be Vietnam Pro**. Đổi ở `--font-page-title`, `--font-heading`, `--font-sans` trong `css/theme.css`.
- Inter, Montserrat, JetBrains Mono là phông của trang công khai (landing/đăng nhập) bên nhánh Ngoc; hiện chưa trang nào trong bản học sinh dùng.
- **Poffina chỉ dùng cho cá nhân, phi thương mại** (xem `assets/fonts/Poffina-LICENSE.txt` và `Poffina-VN-NOTICE.txt`). Nếu dự án dùng thương mại, cần mua giấy phép hoặc đổi `--font-page-title` sang phông khác.

## Lưu ý
- Đây là bản mẫu tĩnh (HTML/CSS/JS thuần) với dữ liệu giả; chưa kết nối máy chủ, dữ liệu không đồng bộ giữa các trang (riêng `journey` có luật cây hoàn chỉnh).
- Mỗi trang có mẫu HTML trong `<template id="page-template">`; `{{ten}}` lấy giá trị từ hàm `renderVals()` trong file `.js` cùng tên.
- Phông Be Vietnam Pro đã có sẵn trong `assets/fonts/` nên hiển thị đúng cả khi không có mạng (trang vẫn nạp thêm từ Google Fonts nếu có mạng).
- Số điện thoại giáo viên là chỗ trống "[CHƯA CÓ SỐ]".
