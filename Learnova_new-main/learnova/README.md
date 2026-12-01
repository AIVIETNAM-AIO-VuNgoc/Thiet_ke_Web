# Learnova – giao diện giáo viên tiểu học (lớp 1–5, 3 môn: Toán, Tiếng Việt, Tiếng Anh)

Bản đầy đủ duy nhất dùng để chạy và phát triển nằm tại
`Learnova_new-main/learnova` (tính từ gốc repository).

Bản tích hợp giữ giao diện landing page, đăng nhập, đăng ký và theme chung;
bổ sung Cài đặt (`index.html#/settings`), Trợ giúp (`index.html#/support`),
tùy chọn cỡ chữ/bộ lọc/ngưỡng theo dõi, cùng các cập nhật trang giáo viên.

Chạy toàn bộ kiểm thử từ thư mục này bằng `node --test tests/*.test.mjs`.

Chạy bằng máy chủ cục bộ (trang nạp partial bằng fetch/import nên không mở trực tiếp file:// được):

    cd learnova
    python -m http.server 8000      # rồi mở http://localhost:8000
    # hoặc dùng VS Code → Live Server

Trang giới thiệu: mở `landing_page/landing_page.html` bằng Live Server, hoặc vào
`http://localhost:8000/landing_page/` nếu chạy máy chủ bằng lệnh trên.
Nút **Đăng nhập** ở đầu và cuối landing page dẫn đến `login/login.html`.
Sau khi đăng nhập với vai trò giáo viên, trang mở `index.html#/overview`.
Nếu chưa có phiên đăng nhập, giao diện giáo viên chuyển về trang đăng nhập.

## Đăng nhập dùng thử

- Vai trò: **Giáo viên**.
- Email: `thulan@learnova.vn` hoặc tên đăng nhập `giaovien`.
- Mật khẩu: `Learnova123!`.
- Có thể mở mục **Tài khoản giáo viên dùng thử** trên form rồi bấm **Điền tài khoản dùng thử**.
- Vai trò **Học sinh** hiện thông báo đang hoàn thiện, chưa chuyển vào giao diện giáo viên.
- **Ghi nhớ đăng nhập** lưu phiên trong localStorage; nếu không chọn thì dùng sessionStorage.
  Phiên chỉ chứa vai trò và email, không lưu mật khẩu. Nút **Đăng xuất** xóa cả hai nơi lưu.
- Đây là luồng minh họa cho website frontend tĩnh. Trước khi dùng tài khoản thật,
  cần thay phần xác thực mẫu bằng API và kiểm tra quyền trên máy chủ.
- Biểu đồ ở trang đăng nhập tự tăng dần theo chu kỳ; trình duyệt bật giảm chuyển động sẽ hiển thị biểu đồ tĩnh.

## Đăng ký tài khoản

- Mở `register/register.html`, hoặc bấm **Đăng ký ngay** ở trang đăng nhập.
  Các nút **Bắt đầu ngay**, **Bắt đầu hành trình**, **Tạo tài khoản** trên landing page cũng dẫn tới trang này.
- Nhập họ tên, email, mật khẩu (8–128 ký tự) và xác nhận mật khẩu.
  Đăng ký thành công rồi bấm **Đăng nhập ngay** để dùng email và mật khẩu vừa tạo.
- Hiện hỗ trợ tài khoản **Giáo viên**; **Học sinh** vẫn hiển thị trạng thái đang hoàn thiện.
- Tài khoản được lưu trong localStorage của cùng trình duyệt và địa chỉ website.
  Mật khẩu mới được băm bằng PBKDF2-SHA-256 với salt ngẫu nhiên, không lưu bản rõ.
  Không dùng đăng ký này cho tài khoản thật trước khi có xác thực máy chủ.
- Mở bằng Live Server tại localhost hoặc HTTPS để trình duyệt hỗ trợ Web Crypto.
- Giáo viên mới vào Tổng quan với tên/email vừa đăng ký; dữ liệu lớp và học sinh hiện vẫn là dữ liệu minh họa dùng chung.

Kiểm tra luồng đăng ký/đăng nhập bằng `node --test tests/auth.test.mjs`.

## Cấu trúc
- landing_page/          : trang giới thiệu độc lập, CSS và JavaScript tương tác riêng
- login/                 : form đăng nhập, chọn vai trò, hiệu ứng biểu đồ
- register/              : form đăng ký và xác nhận tạo tài khoản
- assets/js/auth.js      : tài khoản và phiên đăng nhập minh họa
- index.html             : khung chung (sidebar + topbar + vùng nội dung + footer)
- assets/css/theme.css   : bảng màu, bo góc, khoảng cách và các biến nền tảng dùng chung toàn bộ website
- assets/css/public-theme.css : ánh xạ giao diện landing page, đăng nhập, đăng ký theo bảng màu chung; giữ font tiêu đề Montserrat
- assets/css/main.css    : layout và component dùng chung cho giao diện giáo viên
- assets/js/main.js      : nạp partial + router hash (#/overview, #/analytics, ...)
- assets/js/data.js      : **CƠ SỞ DỮ LIỆU DUY NHẤT** – tài khoản, gói dịch vụ, môn học, lớp, học sinh + phụ huynh,
                           bài, kết quả, ngân hàng câu hỏi và toàn bộ hàm thống kê. Mọi trang đều đọc từ đây.
- assets/js/reports.js   : lịch sử gửi kết quả cho phụ huynh (lưu localStorage)
- assets/js/legal.js     : mục lục cho trang Chính sách / Điều khoản
- partials/{topbar,sidebar,footer}/ : mỗi phần có .html .css .js
- teacher/<trang>/       : overview, classes, students, question-bank, assignments, analytics, profile, billing, policy, terms

## Dữ liệu minh họa
- 10 lớp, 265 học sinh và 33 bài; các lớp đều có bài tập và kết quả học tập mẫu. Có đủ ba trạng thái lớp, ba trạng thái liên kết phụ huynh và tài khoản học sinh tạm khóa để kiểm thử bộ lọc.
- Bộ dữ liệu mới áp dụng khi chưa có dữ liệu lưu. Nếu trình duyệt đã lưu danh sách cũ, ứng dụng giữ nguyên để không ghi đè thông tin của bạn. Dùng cửa sổ riêng tư để kiểm thử bộ mẫu mới.
- "Hôm nay" của bản demo là 28/11/2026 (DEMO_NOW trong data.js).
- Đổi `ACCOUNT.plan` thành "free" để thử khóa tính năng gửi kết quả cho phụ huynh (gói Pro).
- Ngưỡng mức đánh giá: RESULT_LEVELS; ngưỡng cây khỏe/nở hoa: HEALTHY_THRESHOLD, BLOOM_THRESHOLD.
- Thông tin phụ huynh chỉnh sửa trong trang Học sinh được lưu trong trình duyệt (localStorage).

## Thao tác trên danh sách học sinh


- Hàng đầu là bộ lọc lớp, tìm kiếm, liên kết phụ huynh và sắp xếp; Thêm học sinh và Thao tác nằm ở hàng kế tiếp. Chọn Xóa học sinh hoặc Gửi báo cáo cho phụ huynh để bật tick chọn. Có thể chọn qua nhiều trang; đổi lớp/bộ lọc tìm kiếm sẽ bỏ lựa chọn cũ. Nút xác nhận nằm cạnh phân trang và yêu cầu xác nhận lần cuối.
- Trong Thêm học sinh, chọn Nhập từ Excel rồi Tải mẫu Excel. Dùng file `.xlsx`/`.xls` thật (không đổi đuôi CSV), tối đa 5 MB/1.000 học sinh. Mẫu có hướng dẫn và mã lớp đang có. Học sinh được tự sinh mã; điện thoại phải giữ số 0 đầu. Kiểm tra tất cả dòng trước khi xác nhận; có lỗi thì không thêm một phần danh sách.
- Menu ba chấm có Di chuyển học sinh và Lịch sử gửi báo cáo cho phụ huynh. Chuyển lớp giữ nguyên mã, kết quả và liên kết phụ huynh. Lịch sử lọc theo mã người nhận.
- Gửi báo cáo hiện ghi nhận bản minh họa và lưu số liệu tại thời điểm xác nhận, cùng lịch sử dùng chung với trang Phân tích; chưa gửi email/thông báo thật vì dự án chưa có backend. Chỉ tài khoản Pro và học sinh đã liên kết phụ huynh được ghi nhận.
- Nút Chi tiết tạm giữ hộp thoại hiện tại; liên kết sang Phân tích theo học sinh sẽ được triển khai sau khi trang Phân tích được nhóm hoàn thiện.
- Đọc/ghi Excel dùng SheetJS CE 0.20.3 được lưu cục bộ ở `assets/vendor`, kèm giấy phép và [tài liệu API chính thức](https://docs.sheetjs.com/docs/api/).

## Điều chỉnh sidebar

- Nút tròn « nổi ở mép sidebar, không chiếm chỗ trên topbar. Rê chuột gần mép phải để hiện nút; sau khoảng 2 giây không tương tác nút tự mờ, và luôn hiện khi trỏ vào nút hoặc dùng bàn phím. Khi sidebar ẩn, nút » cũng tự mờ; rê chuột tới mép trái để hiện lại. Thiết bị cảm ứng luôn hiện nút. Nội dung trang giãn ra và trạng thái ẩn được nhớ trên máy tính; mở lại giữ độ rộng đã chọn. Trên màn hình nhỏ, chọn trang, nhấn Escape hoặc bấm ngoài menu để đóng.
- Trên máy tính, kéo mép phải sidebar để chỉnh độ rộng từ 220–360 px. Độ rộng được lưu tại trình duyệt và giữ khi chuyển trang hoặc tải lại.
- Có thể dùng Tab đến tay kéo, phím ←/→ để chỉnh từng 10 px, Home/End để về giới hạn, Enter hoặc nhấp đúp để trở lại 260 px. Tay kéo ẩn trên màn hình nhỏ.
