import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";

const appRoot = new URL("../", import.meta.url);
globalThis.localStorage = { getItem: () => null, setItem() {} };

test("Các partial và trang giáo viên đều nạp được đầy đủ module phụ thuộc", async () => {
  for (const directory of ["partials", "teacher"]) {
    const groups = await readdir(new URL(`${directory}/`, appRoot), { withFileTypes: true });
    for (const group of groups.filter((entry) => entry.isDirectory())) {
      const mod = await import(new URL(`${directory}/${group.name}/${group.name}.js`, appRoot));
      assert.equal(typeof mod.init, "function", `${directory}/${group.name}`);
    }
  }
});

test("Entry point nạp khung chung rồi dựng đủ nội dung Tổng quan", async () => {
  const nodes = new Map();
  class Element extends EventTarget {
    constructor() {
      super(); this.style = {}; this.dataset = {}; this.textContent = "";
      this.classList = { add() {}, remove() {}, toggle() {} };
    }
    set innerHTML(html) {
      this.html = html;
      for (const [, id] of html.matchAll(/id="([^"]+)"/g)) {
        if (!nodes.has(id)) nodes.set(id, new Element());
      }
    }
    get innerHTML() { return this.html ?? ""; }
    querySelector(selector) {
      assert.ok(selector.startsWith("#"), `Bộ chọn chưa được hỗ trợ: ${selector}`);
      const element = nodes.get(selector.slice(1));
      assert.ok(element, `Thiếu phần tử ${selector}`);
      return element;
    }
    querySelectorAll() { return []; }
    setAttribute() {}
    insertAdjacentHTML() {}
  }
  const document = new EventTarget();
  document.body = new Element(); document.head = new Element();
  document.getElementById = (id) => nodes.get(id);
  document.createElement = () => new Element();
  document.head.append = (element) => nodes.set(element.id, element);
  for (const id of ["sidebar-mount", "topbar-mount", "footer-mount", "page-mount", "page-css"]) nodes.set(id, new Element());
  const window = new EventTarget(); window.scrollTo = () => {};
  const originals = { document: globalThis.document, window: globalThis.window, location: globalThis.location, fetch: globalThis.fetch };
  Object.assign(globalThis, { document, window, location: { hash: "#/overview" },
    fetch: async (url) => ({ text: () => readFile(new URL(url), "utf8") }) });
  try {
    await import(new URL("assets/js/main.js", appRoot));
    // renderRoute được gọi bất đồng bộ sau khi nạp các partial.
    const deadline = Date.now() + 3000;
    while (!nodes.get("ov-recent")?.innerHTML && Date.now() < deadline) await new Promise(setImmediate);
    assert.match(nodes.get("page-mount").innerHTML, /Vườn lớp học/);
    assert.match(nodes.get("ov-stats").innerHTML, /Lớp đang dạy/);
    assert.match(nodes.get("ov-garden-grid").innerHTML, /ov-tree/);
    assert.match(nodes.get("ov-todo").innerHTML, /<li/);
    assert.match(nodes.get("ov-chart").innerHTML, /ov-bar/);
    assert.match(nodes.get("ov-recent").innerHTML, /<li/);
    assert.equal(nodes.get("tb-heading").textContent, "Tổng quan");
    assert.match(nodes.get("tb-health-text").textContent, /\/5 cây khỏe/);
  } finally { Object.assign(globalThis, originals); }
});
