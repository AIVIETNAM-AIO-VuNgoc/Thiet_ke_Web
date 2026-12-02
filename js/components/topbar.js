/* Thành phần dùng chung: Thanh trên */
(function () {
/* Mở/đóng sidebar: máy tính ẩn/hiện (sidebar-collapsed), điện thoại trượt ra (sidebar-open). Lớp CSS ở css/shell.css. */
function toggleMenu() {
  var small = window.matchMedia('(max-width: 960px)').matches;
  document.body.classList.toggle(small ? 'sidebar-open' : 'sidebar-collapsed');
}
if (!window.__learnovaMenuBound) {
  window.__learnovaMenuBound = true;
  document.addEventListener('click', function (e) {
    if (document.body.classList.contains('sidebar-open') && !(e.target.closest && e.target.closest('.sidebar, .c-topbar-menu'))) document.body.classList.remove('sidebar-open');
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') document.body.classList.remove('sidebar-open'); });
}
class Component extends DCLogic {
state = { open: false, pick: -1, msg: '', status: '' };
renderVals() {
const s = this.state, back = this.props.back ?? '';
const list = [['Cô Nguyễn Thu Lan','Toán 3A'],['Thầy Lê Quốc Bảo','Tiếng Việt 3A'],['Cô Phạm Hà My','Tiếng Anh 3C'],['Thầy Đỗ Minh Khang','Khoa học 3A']];
const teachers = list.map(([who, cls], k) => ({ who, cls, pick: () => this.setState({ pick: k, msg: '', status: '' }) }));
const t = list[s.pick] ?? ['', ''];
return { menu: toggleMenu, heading: this.props.heading ?? 'Tổng quan', sub: this.props.sub ?? 'Thứ Bảy, 28/11/2026', back, hasBack: back !== '',
open: s.open, toggle: () => this.setState({ open: !s.open, pick: -1, msg: '', status: '' }), teachers, picking: s.pick < 0, chosen: s.pick >= 0, who: t[0], cls: t[1],
msg: s.msg, onMsg: e => this.setState({ msg: e.target.value, status: '' }), again: () => this.setState({ pick: -1, msg: '', status: '' }), status: s.status,
send: () => this.setState({ status: s.msg.trim() ? 'Bản mô phỏng: tin nhắn chưa được gửi đến thầy cô.' : 'Em hãy viết điều cần hỗ trợ trước nhé.' }) };
}
}

Learnova.register('Topbar', `<header class="c-topbar-9">
<div class="c-topbar-10">
<button class="c-topbar-menu" type="button" onClick="{{menu}}" aria-label="Mở hoặc đóng menu" title="Menu"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1F573F" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
<template data-if="hasBack"><a class="c-topbar-11" href="{{back}}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1F573F" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>Quay lại</a></template>
<div>
<div class="c-topbar-12">{{sub}}</div>
<h1 class="c-topbar-13">{{heading}}</h1>
</div>
</div>
<div class="c-topbar-14">
<button class="c-topbar-15" onClick="{{toggle}}" aria-expanded="{{open}}" aria-label="Liên hệ giáo viên để được hỗ trợ" title="Liên hệ giáo viên"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#FCFAF4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg></button>
<a class="c-topbar-16" href="../notifications/notifications.html" aria-label="Thông báo, 3 tin chưa đọc"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#26372E" stroke-width="1.8" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/></svg><span class="c-topbar-17">3</span></a>
<a class="c-topbar-18" href="../profile/profile.html"><span class="c-topbar-19">MA</span><span class="c-topbar-20"><span class="c-topbar-21">Trần Minh Anh</span><span class="c-topbar-22">Học sinh lớp 3</span></span></a>
</div>
<template data-if="open"><div class="c-topbar-23" role="dialog" aria-label="Liên hệ giáo viên">
<div class="c-topbar-24"><b class="c-topbar-25">Em cần thầy cô giúp?</b><button class="c-topbar-26" onClick="{{toggle}}">Đóng</button></div>
<template data-if="picking"><div class="c-topbar-27">
<template data-each="teachers" data-as="t"><button class="c-topbar-28" onClick="{{t.pick}}"><b>{{t.who}}</b><br><span class="c-topbar-29">{{t.cls}}</span></button></template>
</div></template>
<template data-if="chosen"><div>
<p class="c-topbar-30"><b>{{who}}</b> · {{cls}}</p>
<div class="c-topbar-31"><b>Gọi điện</b><br>Số liên lạc do nhà trường cấp: [CHƯA CÓ SỐ]<br>Em nhờ người lớn gọi cùng nhé.</div>
<label class="c-topbar-32">Hoặc nhắn cho thầy cô<textarea class="c-topbar-33" value="{{msg}}" onInput="{{onMsg}}" rows="3" placeholder="Em chưa hiểu câu..."></textarea></label>
<div class="c-topbar-34"><button class="c-topbar-35" onClick="{{again}}">Chọn thầy cô khác</button><button class="c-topbar-36" onClick="{{send}}">Gửi tin nhắn</button></div>
<p class="c-topbar-37" role="status">{{status}}</p>
</div></template>
</div></template>
</header>`, Component);
})();
