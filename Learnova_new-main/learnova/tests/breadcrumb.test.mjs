import test from "node:test";
import assert from "node:assert/strict";
import { breadcrumbHTML } from "../partials/topbar/topbar.js";

test("Trang chủ là liên kết hash về Tổng quan, trang hiện tại có aria-current", () => {
  const html = breadcrumbHTML({ key: "students", title: "Danh sách học sinh", crumbs: ["Trang chủ"] });
  assert.match(html, /<a href="#\/overview">Trang chủ<\/a>/);
  assert.match(html, /<span aria-current="page">Danh sách học sinh<\/span>$/);
  assert.equal((html.match(/aria-current=/g) ?? []).length, 1);
});

test("Các nhóm Tài khoản, Pháp lý và Hỗ trợ dẫn về route có thật", () => {
  for (const [key, group, target] of [["billing", "Tài khoản", "profile"], ["terms", "Pháp lý", "policy"], ["other", "Hỗ trợ", "support"]]) {
    const html = breadcrumbHTML({ key, title: "Trang đang xem", crumbs: ["Trang chủ", group] });
    assert.ok(html.includes(`<a href="#/${target}">${group}</a>`));
  }
});

test("Trang Tổng quan và trang gốc của nhóm không liên kết về chính nó", () => {
  assert.equal(breadcrumbHTML({ key: "overview", title: "Tổng quan", crumbs: ["Trang chủ"] }), '<span aria-current="page">Trang chủ</span>');
  for (const [key, group] of [["profile", "Tài khoản"], ["policy", "Pháp lý"], ["support", "Hỗ trợ"]]) {
    const html = breadcrumbHTML({ key, title: "Trang hiện tại", crumbs: ["Trang chủ", group] });
    assert.ok(!html.includes(`href="#/${key}"`));
    assert.match(html, /href="#\/overview"/);
  }
});

test("Tiêu đề hoặc nhóm mới chứa ký tự HTML chỉ được hiển thị thành chữ", () => {
  const html = breadcrumbHTML({ key: "other", title: '<img src=x onerror="alert(1)">', crumbs: ["Trang chủ", "<script>x</script>"] });
  assert.ok(!html.includes("<img"));
  assert.ok(!html.includes("<script"));
  assert.match(html, /&lt;img/);
  assert.match(html, /&lt;script/);
});
