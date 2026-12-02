/* Logic của trang: Bài tập của tôi */
class Component extends DCLogic {
state = { q: '', cls: '', subject: '', st: '', desc: false };
componentDidMount() { try { const m = decodeURIComponent(window.location.hash || '').match(/lop=([^&]+)/); if (m) this.setState({ cls: m[1] }); } catch (e) {} }
renderVals() {
const s = this.state;
const teach = { 'Toán 3A':'Cô Nguyễn Thu Lan','Tiếng Việt 3A':'Thầy Lê Quốc Bảo','Tiếng Anh 3C':'Cô Phạm Hà My','Khoa học 3A':'Thầy Đỗ Minh Khang' };
const col = { 'Quá hạn':['#F6E1D6','#8A3A20'],'Đang làm':['#F7E7C8','#704708'],'Chưa làm':['#E9E2CF','#26372E'],'Đã nộp':['#E3EEE4','#1F573F'],'Đã chấm':['#E3EEE4','#1F573F'] };
const raw = [
['Viết đoạn văn kể về người thân','Tiếng Việt 3A','20/11','26/11, 21:00',1126,'Quá hạn'],
['Luyện tập bảng nhân 7','Toán 3A','26/11','29/11, 20:00',1129,'Đang làm'],
['Unit 6: My school things','Tiếng Anh 3C','27/11','01/12, 20:00',1201,'Chưa làm'],
['Quan sát lá cây quanh em','Khoa học 3A','28/11','04/12, 20:00',1204,'Chưa làm'],
['Đọc hiểu: Cây tre Việt Nam','Tiếng Việt 3A','23/11','27/11',1127,'Đã nộp'],
['Bảng nhân 6','Toán 3A','23/11','25/11',1125,'Đã chấm'],
['Unit 5 Quiz','Tiếng Anh 3C','22/11','24/11',1124,'Đã chấm'],
['Chính tả: Mùa thu của em','Tiếng Việt 3A','15/11','18/11',1118,'Đã chấm'],
['Giải toán có lời văn – tuần 11','Toán 3A','15/11','18/11',1118,'Đã chấm'],
['Vocabulary: Family','Tiếng Anh 3C','14/11','17/11',1117,'Đã chấm'],
['Đọc hiểu: Người bạn nhỏ','Tiếng Việt 3A','09/11','12/11',1112,'Đã chấm'],
['Phép trừ có nhớ','Toán 3A','09/11','11/11',1111,'Đã chấm']];
const items = raw.map(([name,cls,given,due,key,status]) => { const main = status==='Đang làm'; return { name, cls, given, due, key, status, teacher: teach[cls], subject: cls.replace(/ 3[AC]$/, ''), bg: col[status][0], fg: col[status][1],
cta: status==='Đã chấm' ? 'Xem kết quả' : status==='Đã nộp' ? 'Xem bài nộp' : status==='Đang làm' ? 'Làm tiếp' : status==='Quá hạn' ? 'Nộp muộn' : 'Bắt đầu làm',
href: (status==='Đã chấm'||status==='Đã nộp') ? '../results/results.html' : '../do-assignment/do-assignment.html', btnBg: main ? '#286B4E' : '#FCFAF4', btnFg: main ? '#FCFAF4' : '#1F573F' }; })
.filter(a => a.name.toLowerCase().includes(s.q.trim().toLowerCase()) && (!s.cls||a.cls===s.cls) && (!s.subject||a.subject===s.subject) && (!s.st||a.status===s.st))
.sort((x,y) => s.desc ? y.key-x.key : x.key-y.key);
const done = a => a.status==='Đã nộp'||a.status==='Đã chấm';
const groups = [{ title: 'Cần làm', items: items.filter(a => !done(a)) }, { title: 'Đã nộp và đã chấm', items: items.filter(done) }].filter(g => g.items.length);
return { q: s.q, cls: s.cls, groups, empty: !items.length, sortLabel: s.desc ? 'Hạn nộp: xa nhất trước' : 'Hạn nộp: sớm nhất trước',
onQ: e => this.setState({ q: e.target.value }), onCls: e => this.setState({ cls: e.target.value }), onSubject: e => this.setState({ subject: e.target.value }), onSt: e => this.setState({ st: e.target.value }), flip: () => this.setState({ desc: !s.desc }) };
}
}

Learnova.mount(Component, 'page-template');
