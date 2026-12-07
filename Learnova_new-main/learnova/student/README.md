# Khu vực học sinh

Mã nguồn được gộp từ nhánh `Ngoc_sua` vào cùng ứng dụng giáo viên.

- Mở `../login/login.html?role=student`, đăng nhập/đăng ký vai trò Học sinh. `student/index.html` chuyển đến `overview/overview.html`.
- Trang HTML trong thư mục này dùng `../css`, `../js` và tài nguyên trong `../assets`; không dùng bộ định tuyến hash của giáo viên.
- Phiên đăng nhập dùng chung `assets/js/auth.js`. Hồ sơ, thông báo và bài làm được lưu theo tài khoản học sinh trên trình duyệt.
- Các bài chấm và số liệu minh họa từ nhánh nguồn được giữ nguyên. Nút xuất PDF dùng thư viện và font cục bộ.
- Kiểm tra logic: chạy `node --test tests/assignment-flow.test.cjs tests/result-review.test.cjs tests/analytics-data.test.cjs` từ thư mục `learnova`.
