/* Logic của trang: Tổng quan học sinh */
class Component extends DCLogic {
state = { sel: 0, wave: 1, hover: -1, info: -1, none: -1, noticeHidden: false };
componentDidMount() {
try { if (sessionStorage.getItem(Learnova.studentStorageKey('notice.dismissed.multiply')) === '1') this.setState({noticeHidden:true}); } catch {}
}
renderVals() {
const sel = this.state.sel;
const raw = [
['Toán 3A','toan',4,'Cây trưởng thành',75,'good','Bạn học chăm chỉ quá! Mình ngày càng xanh tốt rồi!','Còn 1 bài · Điểm TB 8,0'],
['Tiếng Anh 3C','anh',5,'Cây nở hoa',92,'good','Hoa đã nở rùi! Tặng bạn bông vì sự nỗ lực to bự nhe!','Còn 1 bài · Điểm TB 9,3'],
['Tiếng Việt 3A','viet',3,'Cây non',46,'care','Bạn ơi, chúng mình cùng hoàn thành bài tập tiếp theo nhé!','Còn 1 bài, được nộp bù · Điểm TB 8,0'],
['Khoa học 3A','khoahoc',1,'Hạt giống',0,'good','Xin chào! Mình rất vui vì được đồng hành cùng bạn!','Còn 1 bài · Chưa có điểm']];
const trees = raw.map(([name, variant, stage, stageName, pct, health, hello, info], k) => ({ name, variant, stage, stageName, pct, health, hello, info, size: 170, on: k === sel, wave: k === sel ? this.state.wave : 0,
status: health === 'care' ? 'Cần chăm sóc' : 'Khỏe mạnh', bg: health === 'care' ? '#F7F0D8' : '#E3EEE4', tagColor: health === 'care' ? '#704708' : '#1F573F', ring: k === sel ? '#286B4E' : 'transparent',
action: k === 2 || k === 0 ? 'Làm bài ngay' : k === 3 ? 'Xem bài tập' : 'Xem hành trình', actionHref: k === 0 || k === 2 ? '../do-assignment/do-assignment.html' : k === 3 ? '../assignments/assignments.html' : '../class-detail/class-detail.html',
open: 'Chào cây lớp ' + name, bar: name + ': trưởng thành ' + pct + '%', pick: () => this.setState({ sel: k, wave: this.state.wave + 1 }) }));
const red = { bg: '#F6E1D6', fg: '#8A3A20' }, amber = { bg: '#F7E7C8', fg: '#704708' }, green = { bg: '#E3EEE4', fg: '#1F573F' };
const tasks = [
{ group: 'Quá hạn · Ưu tiên cao', ...red, name: 'Viết đoạn văn kể về người thân', meta: 'Tiếng Việt 3A · Thầy Lê Quốc Bảo · Quá hạn', dates: 'Giao 20/11 · Hạn 26/11, 21:00', cta: 'Xem bài', href: '../assignments/assignments.html' },
{ group: 'Sắp đến hạn · Ưu tiên cao', ...amber, name: 'Luyện tập bảng nhân 7', meta: 'Toán 3A · Cô Nguyễn Thu Lan · Đang làm', dates: 'Giao 26/11 · Hạn 29/11, 20:00', cta: 'Làm tiếp', href: '../do-assignment/do-assignment.html' },
{ group: 'Mới giao · Ưu tiên vừa', ...green, name: 'Unit 6: My school things', meta: 'Tiếng Anh 3C · Cô Phạm Hà My · Chưa làm', dates: 'Giao 27/11 · Hạn 01/12, 20:00', cta: 'Xem bài', href: '../assignments/assignments.html' },
{ group: 'Mới giao · Ưu tiên thấp', ...green, name: 'Quan sát lá cây quanh em', meta: 'Khoa học 3A · Thầy Đỗ Minh Khang · Chưa làm', dates: 'Giao 28/11 · Hạn 04/12, 20:00', cta: 'Xem bài', href: '../assignments/assignments.html' }];
const news = [
{ t: 'Khoa học 3A giao bài mới', d: 'Quan sát lá cây quanh em · hôm nay' },
{ t: 'Toán 3A đã chấm: 9,0 điểm', d: 'Cô Lan: “Em tính đúng và trình bày gọn gàng.” · 27/11' },
{ t: 'Sắp đến hạn: Bảng nhân 7', d: 'Hạn ngày mai, 20:00' },
{ t: 'Thông báo từ Tiếng Anh 3C', d: 'Cô My: Nhớ mang thẻ từ vựng vào thứ Ba.' }];
const history = [
{ t: 'Được 9,0 điểm “Bảng nhân 6”', d: '27/11 · Thưởng thành tích: cây Toán +5%' },
{ t: 'Quá hạn bài viết đoạn văn', d: '26/11 · Vẫn được nộp bù · Cây Tiếng Việt cần chăm sóc' },
{ t: 'Được 9,5 điểm “Unit 5 Quiz”', d: '25/11 · Cây Tiếng Anh +5%' },
{ t: 'Nộp “Bảng nhân 6” đúng hạn', d: '25/11 · Cây Toán +5%, thưởng chuỗi 3 bài +3%' },
{ t: 'Nộp “Đọc hiểu: Cây tre Việt Nam”', d: '25/11 · Đúng hạn · Cây Tiếng Việt +5% · Chờ chấm' }];
const pending = { 'Toán 3A': 0, 'Tiếng Anh 3C': 1, 'Tiếng Việt 3A': 1, 'Khoa học 3A': 1 };
const hover = this.state.hover, info = this.state.info, none = this.state.none;
const cards = trees.map((t, k) => { const has = pending[t.name] > 0; return { ...t, effect: 'none',
dropHref: has ? '../assignments/assignments.html#lop=' + encodeURIComponent(t.name) : '#',
doWork: has ? () => {} : e => { if (e && e.preventDefault) e.preventDefault(); this.setState({ none: k, sel: k, wave: this.state.wave + 1 }); },
hover: hover === k, hoverOn: () => this.setState({ hover: k }), hoverOff: () => this.setState({ hover: -1 }),
noWork: none === k, infoOpen: info === k, infoBg: info === k ? '#E3EEE4' : '#FCFAF4', bubbleBorder: t.health === 'care' ? '#DDC675' : '#9DBFA6',
toggleInfo: () => this.setState({ info: info === k ? -1 : k }) }; });
const kinds = { 'Mới': ['#E3EEE4', '#1F573F'], 'Kết quả': ['#F7E7C8', '#704708'], 'Hoạt động': ['#E9E2CF', '#26372E'] };
const notices = [...news.map(n => ({ ...n, kind: 'Mới' })), ...history.slice(0, 3).map(h => ({ t: h.t, d: h.d, kind: 'Hoạt động' }))].map(n => ({ ...n, kind: n.t.includes('chấm') || n.t.includes('điểm') ? 'Kết quả' : n.kind })).map(n => ({ ...n, bg: kinds[n.kind][0], fg: kinds[n.kind][1] }));
return { greeting:'Chào bạn, '+Learnova.studentProfile().name.split(/\s+/).slice(-2).join(' '), trees: cards, tasks, notices, showNotice:!this.state.noticeHidden, dismissNotice:()=>{
try { sessionStorage.setItem(Learnova.studentStorageKey('notice.dismissed.multiply'),'1'); } catch {}
this.setState({noticeHidden:true});
requestAnimationFrame(()=>document.querySelector('.overview-quick')?.focus());
} };
}
}

Learnova.mount(Component, 'page-template');
