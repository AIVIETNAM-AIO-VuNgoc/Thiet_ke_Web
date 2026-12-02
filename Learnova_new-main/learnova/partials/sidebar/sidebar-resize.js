const STORAGE_KEY = "learnova.sidebar.width";
const MIN_WIDTH = 220;
const MAX_WIDTH = 360;
const DEFAULT_WIDTH = 260;

export function initSidebarResize(root) {
  const handle = root.querySelector("#sb-resize");
  if (!handle) return;
  const doc = root.ownerDocument ?? document;
  const view = doc.defaultView ?? window;
  const desktop = view.matchMedia("(min-width: 961px)");
  let width = DEFAULT_WIDTH;
  let pointerId = null;
  let startX = 0;
  let startWidth = width;

  function apply(value) {
    const number = Number(value);
    width = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH,
      Number.isFinite(number) ? Math.round(number) : DEFAULT_WIDTH));
    doc.documentElement.style.setProperty("--sidebar-w", `${width}px`);
    handle.setAttribute("aria-valuenow", String(width));
    handle.setAttribute("aria-valuetext", `${width} pixel`);
  }
  function save() {
    try { view.localStorage.setItem(STORAGE_KEY, String(width)); } catch { /* Vẫn kéo được khi trình duyệt chặn lưu. */ }
  }
  function finish(event) {
    if (pointerId === null || (event?.pointerId != null && event.pointerId !== pointerId)) return;
    const previousPointer = pointerId;
    pointerId = null;
    doc.body.classList.remove("sidebar-resizing");
    if (handle.hasPointerCapture(previousPointer)) handle.releasePointerCapture(previousPointer);
    save();
  }

  let saved = DEFAULT_WIDTH;
  try {
    const value = view.localStorage.getItem(STORAGE_KEY);
    if (value?.trim()) saved = value;
  } catch { /* Dùng độ rộng mặc định khi không đọc được tùy chọn. */ }
  apply(saved);

  handle.addEventListener("pointerdown", (event) => {
    if (!desktop.matches || event.button !== 0 || pointerId !== null) return;
    startX = event.clientX;
    startWidth = width;
    pointerId = event.pointerId;
    handle.setPointerCapture(pointerId);
    handle.focus();
    doc.body.classList.add("sidebar-resizing");
    event.preventDefault();
  });
  handle.addEventListener("pointermove", (event) => {
    if (event.pointerId === pointerId) apply(startWidth + event.clientX - startX);
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) handle.addEventListener(type, finish);
  view.addEventListener("blur", finish);
  desktop.addEventListener("change", () => { if (!desktop.matches) finish(); });

  handle.addEventListener("keydown", (event) => {
    if (!desktop.matches) return;
    const next = { ArrowLeft: width - 10, ArrowRight: width + 10,
      Home: MIN_WIDTH, End: MAX_WIDTH, Enter: DEFAULT_WIDTH }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    apply(next);
    save();
  });
  handle.addEventListener("dblclick", () => {
    if (!desktop.matches) return;
    apply(DEFAULT_WIDTH);
    save();
  });
}
