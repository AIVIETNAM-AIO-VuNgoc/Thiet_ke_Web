(function () {
const STORAGE_KEY = "learnova.sidebar.width";
const MIN_WIDTH = 220;
const MAX_WIDTH = 360;
const DEFAULT_WIDTH = 260;

function initSidebarResize(root) {
  const listeners = [];
  const listen = (target, type, callback) => { target.addEventListener(type, callback); listeners.push(() => target.removeEventListener(type, callback)); };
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

  listen(handle, "pointerdown", (event) => {
    if (!desktop.matches || event.button !== 0 || pointerId !== null) return;
    startX = event.clientX;
    startWidth = width;
    pointerId = event.pointerId;
    handle.setPointerCapture(pointerId);
    handle.focus();
    doc.body.classList.add("sidebar-resizing");
    event.preventDefault();
  });
  listen(handle, "pointermove", (event) => {
    if (event.pointerId === pointerId) apply(startWidth + event.clientX - startX);
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) listen(handle, type, finish);
  listen(view, "blur", finish);
  listen(desktop, "change", () => { if (!desktop.matches) finish(); });

  listen(handle, "keydown", (event) => {
    if (!desktop.matches) return;
    const next = { ArrowLeft: width - 10, ArrowRight: width + 10,
      Home: MIN_WIDTH, End: MAX_WIDTH, Enter: DEFAULT_WIDTH }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    apply(next);
    save();
  });
  listen(handle, "dblclick", () => {
    if (!desktop.matches) return;
    apply(DEFAULT_WIDTH);
    save();
  });
  return () => { finish(); listeners.forEach(remove => remove()); };
}

class Component extends DCLogic {
state = { open: false, resultsOpen: false };
renderVals() {
 const originalActive=this.props.active??'home',active=originalActive==='review'?'results':originalActive,profile=Learnova.studentProfile();
 const expanded=this.state.resultsOpen;
 let last='multiply-six';try{last=sessionStorage.getItem('learnova.lastReview')||last;}catch{}
 const reviewHref=Learnova.pageUrl('Review')+'?id='+encodeURIComponent(last);
 const list=[['home','Tổng quan','Main'],['classes','Lớp học','Classes'],['tasks','Bài tập','Assignments'],['results','Chi tiết kết quả','Results'],['analytics','Phân tích chuyên sâu','Analytics']];
 return {width:parseInt(document.documentElement.style.getPropertyValue('--sidebar-w'))||260,items:list.map(([id,label,page])=>({rowCss:id==='results'?'sb-nav-row has-children':'sb-nav-row',hasChildren:id==='results',showChildren:id==='results'&&expanded,expanded,reviewHref,childCss:originalActive==='review'?'sb-child is-active':'sb-child',toggleChildren:()=>this.setState({resultsOpen:!expanded}),label,href:Learnova.pageUrl(page),css:id===active?'sb-link is-active':'sb-link',current:id===active?'page':null})),name:profile.name,avatar:profile.avatar||'',hasAvatar:!!profile.avatar,noAvatar:!profile.avatar,initials:profile.name.split(/\s+/).slice(-2).map(x=>x[0]).join('').toUpperCase(),profile:Learnova.pageUrl('Profile'),settings:Learnova.pageUrl('Settings'),open:this.state.open,logout:()=>Learnova.signOut(),toggle:()=>this.setState({open:!this.state.open})};
}
componentDidMount(){this.resizeCleanup=initSidebarResize(document.querySelector('.sidebar'));this.close=e=>{if(this.state.open&&(e.type==='keydown'?e.key==='Escape':!e.target.closest('.sb-bottom')))this.setState({open:false});};document.addEventListener('click',this.close);document.addEventListener('keydown',this.close);}
componentWillUnmount(){this.resizeCleanup?.();document.removeEventListener('click',this.close);document.removeEventListener('keydown',this.close);}
}
Learnova.register('Sidebar',`<div class="student-sidebar"><a class="sb-brand" href="../overview/overview.html"><img class="sb-logo" src="../../assets/logo.png" alt="Learnova – Learn.Track.Grow"></a><nav class="sb-nav" aria-label="Điều hướng chính"><template data-each="items" data-as="it"><div class="sb-nav-item"><div class="{{it.rowCss}}"><a class="{{it.css}}" href="{{it.href}}" aria-current="{{it.current}}">{{it.label}}</a><template data-if="it.hasChildren"><button class="sb-subtoggle" type="button" onClick="{{it.toggleChildren}}" aria-label="Mở mục Bài làm chi tiết" aria-expanded="{{it.expanded}}" aria-controls="sb-results-children"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></template></div><template data-if="it.showChildren"><div id="sb-results-children"><a class="{{it.childCss}}" href="{{it.reviewHref}}">Bài làm chi tiết</a></div></template></div></template></nav><div class="sb-bottom"><a class="sb-profile" href="{{profile}}" title="Thông tin cá nhân"><span class="sb-avatar"><template data-if="hasAvatar"><img src="{{avatar}}" alt=""></template><template data-if="noAvatar">{{initials}}</template></span><span class="sb-who"><strong>{{name}}</strong><small>Học sinh</small></span></a><a class="sb-btn" href="{{settings}}" aria-label="Cài đặt" title="Cài đặt"><svg
      class="sb-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <circle cx="12" cy="12" r="3"></circle>
      <path
        d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"
      ></path>
    </svg></a><button class="sb-btn" type="button" onClick="{{toggle}}" aria-label="Menu tài khoản" aria-expanded="{{open}}" aria-controls="sb-account-menu">⋯</button><template data-if="open"><div class="sb-menu" id="sb-account-menu"><a href="{{profile}}">Thông tin cá nhân và tài khoản</a><a href="{{settings}}">Cài đặt</a><button type="button" onClick="{{logout}}">Đăng xuất</button></div></template></div><div class="sb-resize" id="sb-resize" role="separator" aria-label="Điều chỉnh độ rộng thanh bên" aria-orientation="vertical" aria-valuemin="220" aria-valuemax="360" aria-valuenow="{{width}}" tabindex="0" title="Kéo để đổi độ rộng. Nhấp đúp hoặc Enter để đặt lại."></div></div>`,Component);
class Footer extends DCLogic{renderVals(){return{home:'../../landing_page/landing_page.html'};}}
Learnova.register('Footer',`<div class="footer-brand"><strong>© 2026 Learnova</strong><small>Nền tảng quản trị lớp học và học sinh</small></div><nav class="footer-links" aria-label="Liên kết chân trang"><a href="{{home}}">Về Learnova</a><a href="../legal/legal.html?section=policy">Chính sách bảo mật</a><a href="../legal/legal.html?section=terms">Điều khoản sử dụng</a></nav><div class="footer-contact"><div class="footer-admin"><strong>Liên hệ Admin</strong><a href="mailto:support@learnova.vn">✉ support@learnova.vn</a></div><a class="footer-help" href="mailto:support@learnova.vn"><span class="footer-help-icon">?</span><span class="footer-help-text"><span>Hỗ trợ</span><small>Trung tâm trợ giúp</small></span></a></div>`,Footer);
})();
