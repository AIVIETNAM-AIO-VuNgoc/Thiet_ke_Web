// Nội dung từng mục sẽ được phát triển riêng trong khu vực học sinh.
export const STUDENT_ROUTES = {
  overview: { title: "Tổng quan", base: "student/overview/overview" },
  classes: { title: "Lớp học" },
  assignments: { title: "Bài tập" },
  results: { title: "Chi tiết kết quả" },
  analytics: { title: "Phân tích chuyên sâu" },
};

export const ROUTES = {
  ...STUDENT_ROUTES,
  profile: { title: "Thông tin cá nhân", base: "teacher/profile/profile", crumbs: ["Trang chủ", "Tài khoản"] },
  settings: { title: "Cài đặt", base: "teacher/settings/settings", crumbs: ["Trang chủ", "Tài khoản"] },
  billing: { title: "Thanh toán", base: "teacher/billing/billing", crumbs: ["Trang chủ", "Tài khoản"] },
  policy: { title: "Chính sách bảo mật", base: "teacher/policy/policy" },
  terms: { title: "Điều khoản sử dụng", base: "teacher/terms/terms" },
  support: { title: "Trung tâm trợ giúp", base: "partials/support/support" },
};
