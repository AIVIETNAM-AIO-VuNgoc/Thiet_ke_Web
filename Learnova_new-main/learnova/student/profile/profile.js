/* Logic của trang: Cá nhân và cài đặt */
class Component extends DCLogic {
state = { v: { name: 'Trần Minh Anh', user: 'minhanh.3a', email: 'minhanh@example.com', cls: 'Lớp 3A' }, saved: null, editing: false, infoMsg: '', photo: '',
current: 'Hocvui2026', pw: { old: '', next: '', again: '' }, show: false, pwMsg: '', pwOk: false,
p: { name: 'Phụ huynh mẫu', phone: '0900000000', email: 'phuhuynh@example.com' }, link: 'Đã liên kết', pEdit: false, canEdit: true, parentMsg: '' };
componentDidMount(){this.setState({v:{...this.state.v,...Learnova.studentProfile()}});if(location.hash==='#settings')requestAnimationFrame(()=>document.getElementById('settings')?.scrollIntoView());}
editInfo() {
const { editing, v } = this.state;
if (!editing) return this.setState({ editing: true, infoMsg: '' });
if (!v.name.trim()) return this.setState({ infoMsg: 'Bạn hãy nhập họ và tên.' });
if (!/^[^@ ]+@[^@ ]+[.][^@ ]+$/.test(v.email)) return this.setState({ infoMsg: 'Email chưa đúng dạng.' });
try{localStorage.setItem(Learnova.studentStorageKey('profile'),JSON.stringify(v));}catch{return this.setState({infoMsg:'Không lưu được thông tin.'});}
this.setState({ editing: false, infoMsg: 'Đã lưu thông tin trên trình duyệt.' });
}
changePw() {
const { pw, current } = this.state; let err = '';
if (pw.old !== current) err = 'Mật khẩu hiện tại chưa đúng.';
else if (pw.next.length < 8 || !/[A-Za-z]/.test(pw.next) || !/[0-9]/.test(pw.next)) err = 'Mật khẩu mới cần ít nhất 8 ký tự, có cả chữ và số.';
else if (pw.next === current) err = 'Mật khẩu mới phải khác mật khẩu cũ.';
else if (pw.next !== pw.again) err = 'Hai mật khẩu mới chưa giống nhau.';
if (err) return this.setState({ pwMsg: err, pwOk: false });
this.setState({ current: pw.next, pw: { old: '', next: '', again: '' }, pwOk: true, pwMsg: 'Mô phỏng thành công. Mật khẩu trên máy chủ chưa hề thay đổi.' });
}
parentValid() { const p = this.state.p; return p.name.trim() !== '' && /^0[0-9]{9}$/.test(p.phone) && /^[^@ ]+@[^@ ]+[.][^@ ]+$/.test(p.email); }
editParent() {
if (!this.state.canEdit) return;
if (!this.state.pEdit) return this.setState({ pEdit: true, parentMsg: '' });
if (!this.parentValid()) return this.setState({ parentMsg: 'Kiểm tra lại họ tên, số điện thoại (10 số) và email.' });
const changed = this.state.changed;
this.setState({ pEdit: false, changed: false, link: changed ? 'Chưa liên kết' : this.state.link, parentMsg: changed ? 'Đã lưu. Thông tin mới cần được xác nhận lại.' : 'Không có gì thay đổi.' });
}
request() {
if (!this.state.canEdit) return;
if (this.state.pEdit) return this.setState({ parentMsg: 'Hãy lưu thông tin trước khi gửi yêu cầu.' });
if (this.state.link !== 'Chưa liên kết') return this.setState({ parentMsg: this.state.link === 'Đã liên kết' ? 'Tài khoản đã liên kết.' : 'Yêu cầu đang chờ xác nhận.' });
if (!this.parentValid()) return this.setState({ parentMsg: 'Thông tin phụ huynh chưa đầy đủ.' });
this.setState({ link: 'Chờ xác nhận', parentMsg: 'Mô phỏng: yêu cầu đang chờ. Chưa có tin nhắn nào được gửi đi.' });
}
parentConfirm() { if (this.state.link !== 'Chờ xác nhận') return this.setState({ parentMsg: 'Chưa có yêu cầu nào đang chờ.' }); this.setState({ link: 'Đã liên kết', parentMsg: 'Mô phỏng: phụ huynh đã xác nhận.' }); }
renderVals() {
const s = this.state;
const bind = (group, extra) => Object.fromEntries(Object.keys(s[group]).map(k => [k, e => this.setState({ [group]: { ...this.state[group], [k]: e.target.value }, ...(extra || {}) })]));
return { logout:()=>Learnova.signOut(), v: s.v, on: bind('v'), locked: !s.editing, always: true, fieldBg: s.editing ? '#FFFFFF' : '#F2EDDF', editLabel: s.editing ? 'Lưu thông tin' : 'Chỉnh sửa', editInfo: () => this.editInfo(), infoMsg: s.infoMsg,
photo: s.photo, hasPhoto: !!s.photo, noPhoto: !s.photo, onPhoto: e => { const f = e.target.files && e.target.files[0]; if (f) this.setState({ photo: URL.createObjectURL(f) }); },
pw: s.pw, onPw: bind('pw', { pwMsg: '' }), pwType: s.show ? 'text' : 'password', show: s.show, showLabel: s.show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu', toggleShow: () => this.setState({ show: !s.show }), changePw: () => this.changePw(), pwMsg: s.pwMsg, pwColor: s.pwOk ? '#1F573F' : '#8A3A20',
p: s.p, onP: bind('p', { changed: true }), parentLocked: !(s.pEdit && s.canEdit), canEditParent: s.canEdit, parentLabel: s.pEdit ? 'Lưu' : 'Chỉnh sửa', editParent: () => this.editParent(), request: () => this.request(), parentConfirm: () => this.parentConfirm(),
togglePerm: () => this.setState({ canEdit: !s.canEdit, pEdit: false, parentMsg: s.canEdit ? 'Đang ở chế độ chỉ xem.' : 'Đã bật quyền sửa.' }),
linkStatus: s.link, linkBg: s.link === 'Đã liên kết' ? '#E3EEE4' : s.link === 'Chờ xác nhận' ? '#F7E7C8' : '#E9E2CF', parentMsg: s.parentMsg };
}
}

Learnova.mount(Component, 'page-template');
