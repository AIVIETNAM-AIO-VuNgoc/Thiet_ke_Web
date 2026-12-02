import test from "node:test";
import assert from "node:assert/strict";
import { getSettings, saveSettings, needsAttention, SETTINGS_KEY } from "../assets/js/prefs.js";
import { setWatchRule, isWatch } from "../assets/js/data.js";

test("Cài đặt giữ sau khi nạp lại, áp dụng cỡ chữ và tiêu chí theo dõi vào dữ liệu chung", async () => {
  const values = new Map(), attributes = new Map();
  const originals = { localStorage: globalThis.localStorage, document: globalThis.document };
  globalThis.localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  globalThis.document = new EventTarget();
  document.documentElement = {
    setAttribute: (name, value) => attributes.set(name, value),
    removeAttribute: (name) => attributes.delete(name),
  };
  try {
    let changed;
    document.addEventListener("learnova:settings-changed", (event) => { changed = event.detail; });
    const settings = getSettings();
    settings.appearance.fontSize = "lg";
    settings.attention = { avgBelow: 6, overdueAtLeast: 3, mode: "all" };
    settings.filters.sort = "avg-asc";
    assert.equal(saveSettings(settings), true);
    assert.equal(attributes.get("data-font"), "lg");
    assert.equal(changed.filters.sort, "avg-asc");
    const reloaded = await import("../assets/js/prefs.js?reload");
    assert.deepEqual(reloaded.getSettings(), settings);
    setWatchRule((avg, missing) => reloaded.needsAttention(avg, missing));
    assert.equal(isWatch({ avg: 5, missing: 2 }), false);
    assert.equal(isWatch({ avg: 5, missing: 3 }), true);
    assert.equal(isWatch({ avg: 7, missing: 3 }), false);
    values.set(SETTINGS_KEY, "broken JSON");
    assert.equal(getSettings().appearance.fontSize, "md");
  } finally {
    setWatchRule((avg, missing) => needsAttention(avg, missing, { avgBelow: 5, overdueAtLeast: 2, mode: "any" }));
    Object.assign(globalThis, originals);
  }
});
