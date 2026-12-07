/* Thành phần dùng chung: Thanh trên */
(function () {
/* Mở/đóng sidebar: máy tính ẩn/hiện (sidebar-collapsed), điện thoại trượt ra (sidebar-open). Lớp CSS ở css/shell.css. */
function toggleMenu() {
  var small = window.matchMedia('(max-width: 960px)').matches;
  document.body.classList.toggle(small ? 'sidebar-open' : 'sidebar-collapsed');
  Learnova.refresh();
}
if (!window.__learnovaMenuBound) {
  window.__learnovaMenuBound = true;
  document.addEventListener('click', function (e) {
    if (document.body.classList.contains('sidebar-open') && !(e.target.closest && e.target.closest('.sidebar, .c-topbar-menu'))) document.body.classList.remove('sidebar-open');
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') document.body.classList.remove('sidebar-open'); });
}
class Component extends DCLogic {
state = { open: false, pick: -1, msg: '', status: '', notify: false };
componentDidMount(){this.close=e=>{if(e.type==='keydown'?e.key==='Escape':!e.composedPath().some(node=>node.matches?.('.tb-dd,.c-topbar-15,.c-topbar-23'))){if(this.state.notify||this.state.open)this.setState({notify:false,open:false});}};document.addEventListener('click',this.close);document.addEventListener('keydown',this.close);}
componentWillUnmount(){document.removeEventListener('click',this.close);document.removeEventListener('keydown',this.close);}

renderVals() {
const notices=Learnova.notifications.forBell();
const s = this.state, back = this.props.back ?? '';
const list = [['Cô Nguyễn Thu Lan','Toán 3A'],['Thầy Lê Quốc Bảo','Tiếng Việt 3A'],['Cô Phạm Hà My','Tiếng Anh 3C'],['Thầy Đỗ Minh Khang','Khoa học 3A']];
const teachers = list.map(([who, cls], k) => ({ who, cls, pick: () => this.setState({ pick: k, msg: '', status: '' }) }));
const t = list[s.pick] ?? ['', ''];
return { unread:notices.filter(n=>!n.read).length, hasUnread:notices.some(n=>!n.read),
hasParent:!!this.props.parentHref,parentHref:this.props.parentHref,parentLabel:this.props.parentLabel,
notify:s.notify, toggleNotify:()=>this.setState({notify:!s.notify,open:false}),
notices:notices.map(n=>({...n,css:n.read?'is-read':'is-unread',read:()=>{Learnova.notifications.mark(n.id);if(n.invitationId)location.href=Learnova.pageUrl("Notifications");}})),
readAll:()=>Learnova.notifications.markAll(),notificationPage:Learnova.pageUrl('Notifications'),home:Learnova.pageUrl('Main'),
expanded:window.matchMedia('(max-width:960px)').matches?document.body.classList.contains('sidebar-open'):!document.body.classList.contains('sidebar-collapsed'),
chevron:document.body.classList.contains('sidebar-collapsed')||window.matchMedia('(max-width:960px)').matches&&!document.body.classList.contains('sidebar-open')?'»':'«',menu: toggleMenu, heading: this.props.heading ?? 'Tổng quan', sub: this.props.sub ?? 'Thứ Bảy, 28/11/2026', back, hasBack: back !== '',
open: s.open, toggle: () => this.setState({ open: !s.open, notify:false, pick: -1, msg: '', status: '' }), teachers, picking: s.pick < 0, chosen: s.pick >= 0, who: t[0], cls: t[1],
msg: s.msg, onMsg: e => this.setState({ msg: e.target.value, status: '' }), again: () => this.setState({ pick: -1, msg: '', status: '' }), status: s.status,
send: () => this.setState({ status: s.msg.trim() ? 'Bản mô phỏng: tin nhắn chưa được gửi đến thầy cô.' : 'Em hãy viết điều cần hỗ trợ trước nhé.' }) };
}
}

Learnova.register('Topbar', `<header class="c-topbar-9 tb-surface">
<div class="c-topbar-10">
<button class="c-topbar-menu tb-burger" type="button" onClick="{{menu}}" aria-label="Mở hoặc thu gọn thanh bên" aria-expanded="{{expanded}}">{{chevron}}</button>
<div>
<nav class="tb-crumbs" aria-label="Breadcrumb"><span><a href="{{home}}">Trang chủ</a></span><template data-if="hasParent"><span><a href="{{parentHref}}">{{parentLabel}}</a></span></template><span aria-current="page">{{heading}}</span></nav>
<h1 class="c-topbar-13 tb-heading">{{heading}}</h1>
</div>
</div>
<div class="c-topbar-14">
<button class="c-topbar-15" onClick="{{toggle}}" aria-expanded="{{open}}" aria-label="Liên hệ giáo viên để được hỗ trợ" title="Liên hệ giáo viên"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#FCFAF4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg></button>
<div class="tb-dd"><button class="tb-bell" type="button" onClick="{{toggleNotify}}" aria-expanded="{{notify}}" aria-label="Thông báo"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/></svg><template data-if="hasUnread"><span class="tb-badge">{{unread}}</span></template></button>
<template data-if="notify"><div class="tb-menu tb-notif"><div class="tb-menu-head"><strong>Thông báo</strong><button type="button" class="tb-link" onClick="{{readAll}}">Đánh dấu tất cả đã đọc</button></div><ul class="tb-notif-list"><template data-each="notices" data-as="n"><li class="{{n.css}}"><button type="button" onClick="{{n.read}}"><strong>{{n.title}}</strong><span>{{n.body}}</span><small>{{n.time}} · {{n.type}}</small></button></li></template></ul><a class="student-all-notices" href="{{notificationPage}}">Xem tất cả thông báo →</a></div></template></div>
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
