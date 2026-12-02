/* Logic của trang: Lớp học của tôi */
class Component extends DCLogic {
state = { q: '', subject: 'Tất cả', sel: '', wave: 0 };
renderVals() {
const mk = (name, subject, teacher, stage, state, pct, todo, avg, health, variant, hello) => ({ name, subject, teacher, stage, state, pct, todo, avg, health, variant, hello, size: 110 });
const all = [
mk('Toán 3A','Toán','Cô Nguyễn Thu Lan',4,'Trưởng thành · Khỏe mạnh',75,1,'8,0','good','toan','Chào Minh Anh! 🌱 Hôm nay chúng mình cùng học Toán nhé! Mình đang phát triển được 75% rồi đấy!'),
mk('Tiếng Việt 3A','Tiếng Việt','Thầy Lê Quốc Bảo',3,'Cây non · Cần chăm sóc',46,1,'8,0','care','viet','Chào Minh Anh! Khi nào bạn sẵn sàng, chúng mình cùng làm bài Tiếng Việt tiếp theo nhé!'),
mk('Tiếng Anh 3C','Tiếng Anh','Cô Phạm Hà My',5,'Nở hoa · Khỏe mạnh',92,1,'9,3','good','anh','Chào Minh Anh! Hoa đã nở rùi! Tặng bạn bông vì sự nỗ lực to bự nhe!'),
mk('Khoa học 3A','Khoa học','Thầy Đỗ Minh Khang',1,'Hạt giống · Khỏe mạnh',0,1,'chưa có','good','khoahoc','Xin chào! Mình rất vui vì được đồng hành cùng bạn!')
].map(c => { const open = this.state.sel === c.name; return { ...c, open, none: '', wave: open ? this.state.wave : 0, tile: c.health === 'care' ? '#FBF3D5' : '#E3EEE4', ring: open ? '#286B4E' : 'transparent', aria: 'Chào cây lớp ' + c.name, pick: () => this.setState({ sel: c.name, wave: this.state.wave + 1 }) }; });
const tk = (group, bg, name, meta, due, left, status) => ({ group, bg, name, meta, due, left, status });
const tasks = [
tk('Quá hạn, còn được nộp','#F6E1D6','Viết đoạn văn kể về người thân','Tiếng Việt · Tiếng Việt 3A · Thầy Lê Quốc Bảo','26/11, 21:00','Quá hạn 1 ngày 11 giờ','Quá hạn'),
tk('Sắp hết hạn','#F7E7C8','Luyện tập bảng nhân 7','Toán · Toán 3A · Cô Nguyễn Thu Lan','29/11, 20:00','Còn 1 ngày 12 giờ','Đang làm dở'),
tk('Mới được giao','#E3EEE4','Unit 6: My school things','Tiếng Anh · Tiếng Anh 3C · Cô Phạm Hà My','01/12, 20:00','Còn 3 ngày 12 giờ','Chưa làm'),
tk('Mới được giao','#E3EEE4','Quan sát lá cây quanh em','Khoa học · Khoa học 3A · Thầy Đỗ Minh Khang','04/12, 20:00','Còn 6 ngày 12 giờ','Chưa làm')];
// Nhóm: quá hạn, sắp hết hạn (dưới 48 giờ), mới giao, còn lại. Trong nhóm mới giao: hạn gần đứng trước.
const q = this.state.q.trim().toLowerCase(), sub = this.state.subject;
const list = all.filter(c => (sub==='Tất cả' || c.subject===sub) && (c.name + ' ' + c.teacher).toLowerCase().includes(q));
return { tasks, q: this.state.q, onQ: e => this.setState({ q: e.target.value }), list, empty: list.length===0,
chips: ['Tất cả','Toán','Tiếng Việt','Tiếng Anh','Khoa học'].map(label => ({ label, on: label===sub, bg: label===sub ? '#286B4E' : '#FCFAF4', fg: label===sub ? '#FCFAF4' : '#26372E', pick: () => this.setState({ subject: label }) })) };
}
}

Learnova.mount(Component, 'page-template');
