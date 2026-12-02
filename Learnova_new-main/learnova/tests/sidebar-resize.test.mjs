import test from "node:test";
import assert from "node:assert/strict";
import { initSidebarResize } from "../partials/sidebar/sidebar-resize.js";

function fixture({ saved = null, mobile = false, blocked = false } = {}) {
  const values = new Map(saved === null ? [] : [["learnova.sidebar.width", saved]]);
  const attributes = new Map(), styles = new Map(), classes = new Set(), captures = new Set();
  const handle = new EventTarget();
  handle.focus = () => {};
  handle.setAttribute = (key, value) => attributes.set(key, value);
  handle.setPointerCapture = (id) => captures.add(id);
  handle.hasPointerCapture = (id) => captures.has(id);
  handle.releasePointerCapture = (id) => captures.delete(id);
  const desktop = Object.assign(new EventTarget(), { matches: !mobile });
  const view = new EventTarget();
  view.matchMedia = () => desktop;
  Object.defineProperty(view, "localStorage", { get() {
    if (blocked) throw new Error("Storage is blocked");
    return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  } });
  const doc = {
    defaultView: view,
    documentElement: { style: { setProperty: (key, value) => styles.set(key, value) } },
    body: { classList: { add: (key) => classes.add(key), remove: (key) => classes.delete(key) } },
  };
  initSidebarResize({ ownerDocument: doc, querySelector: () => handle });
  function send(target, type, fields = {}) {
    const event = Object.assign(new Event(type, { cancelable: true }), fields);
    target.dispatchEvent(event);
    return event;
  }
  return { handle, desktop, view, attributes, classes, captures, values,
    width: () => styles.get("--sidebar-w"), send,
    drag: (x) => send(handle, "pointermove", { pointerId: 1, clientX: x }),
    start: () => send(handle, "pointerdown", { button: 0, pointerId: 1, clientX: 260 }),
  };
}

test("Khôi phục độ rộng đã lưu, giới hạn giá trị ngoài khoảng và bỏ dữ liệu hỏng", () => {
  for (const [saved, expected] of [[null, "260px"], ["305", "305px"], ["9999", "360px"],
    ["-20", "220px"], ["không hợp lệ", "260px"], ["Infinity", "260px"], ["", "260px"]]) {
    const f = fixture({ saved });
    assert.equal(f.width(), expected);
    assert.equal(f.attributes.get("aria-valuenow"), expected.replace("px", ""));
  }
});

test("Kéo hai hướng cập nhật layout, chặn vượt giới hạn và lưu khi thả chuột", () => {
  const f = fixture();
  assert.equal(f.start().defaultPrevented, true);
  f.drag(330); assert.equal(f.width(), "330px");
  f.send(f.handle, "pointermove", { pointerId: 2, clientX: 0 });
  assert.equal(f.width(), "330px");
  f.drag(1000); assert.equal(f.width(), "360px");
  f.drag(0); assert.equal(f.width(), "220px");
  f.send(f.handle, "pointerup", { pointerId: 1 });
  assert.equal(f.values.get("learnova.sidebar.width"), "220");
  assert.equal(f.classes.size, 0);
  assert.equal(f.captures.size, 0);
  f.drag(300); assert.equal(f.width(), "220px");
  assert.equal(fixture({ saved: f.values.get("learnova.sidebar.width") }).width(), "220px");
});

test("Phím mũi tên, Home/End và Enter hỗ trợ chỉnh độ rộng bằng bàn phím", () => {
  const f = fixture();
  for (const [key, expected] of [["ArrowRight", "270px"], ["ArrowLeft", "260px"],
    ["End", "360px"], ["ArrowRight", "360px"], ["Home", "220px"], ["Enter", "260px"]]) {
    assert.equal(f.send(f.handle, "keydown", { key }).defaultPrevented, true);
    assert.equal(f.width(), expected);
  }
  assert.equal(f.send(f.handle, "keydown", { key: "Tab" }).defaultPrevented, false);
  assert.equal(f.values.get("learnova.sidebar.width"), "260");
});

test("Nhấp đúp đặt lại độ rộng mặc định", () => {
  const f = fixture({ saved: "350" });
  f.send(f.handle, "dblclick");
  assert.equal(f.width(), "260px");
  assert.equal(f.values.get("learnova.sidebar.width"), "260");
});

test("Hủy kéo, mất capture hoặc mất focus đều giải phóng trạng thái kéo", () => {
  for (const type of ["pointercancel", "lostpointercapture", "blur"]) {
    const f = fixture();
    f.start(); f.drag(290);
    f.send(type === "blur" ? f.view : f.handle, type, type === "blur" ? {} : { pointerId: 1 });
    assert.equal(f.classes.size, 0);
    assert.equal(f.captures.size, 0);
    f.drag(350); assert.equal(f.width(), "290px");
  }
});

test("Chế độ mobile không nhận kéo và tự ngừng khi cửa sổ thu nhỏ", () => {
  const f = fixture({ mobile: true });
  f.start(); f.drag(350); f.send(f.handle, "keydown", { key: "End" });
  assert.equal(f.width(), "260px");
  assert.equal(f.captures.size, 0);
  f.desktop.matches = true;
  f.start(); f.drag(300);
  f.desktop.matches = false;
  f.send(f.desktop, "change");
  assert.equal(f.classes.size, 0);
  assert.equal(f.captures.size, 0);
  f.drag(350); assert.equal(f.width(), "300px");
});

test("Vẫn chỉnh được khi trình duyệt chặn localStorage", () => {
  const f = fixture({ blocked: true });
  f.start(); f.drag(310); f.send(f.handle, "pointerup", { pointerId: 1 });
  assert.equal(f.width(), "310px");
  assert.equal(f.classes.size, 0);
});
