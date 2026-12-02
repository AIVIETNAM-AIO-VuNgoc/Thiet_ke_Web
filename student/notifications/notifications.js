/* Logic của trang: Thông báo */
class Component extends DCLogic {
state = { type: 'Tất cả', read: { 3: true, 4: true, 5: true, 6: true } };
renderVals() {
const raw = [['Bài tập mới','28/11','Khoa học 3A giao bài mới','Quan sát lá cây quanh em · Hạn 04/12'],['Sắp đến hạn','28/11','Luyện tập bảng nhân 7','Hạn ngày mai, 20:00. Em còn 3 câu.'],['Chấm bài','27/11','Bảng nhân 6: 9,0 điểm','Thưởng thành tích: cây Toán 3A +5%.'],['Nhận xét','27/11','Cô Nguyễn Thu Lan nhận xét','Em tính đúng và trình bày gọn gàng.'],['Lớp học','27/11','Thông báo từ Tiếng Anh 3C','Nhớ mang thẻ từ vựng vào thứ Ba.'],['Lớp học','27/11','Thông báo từ Toán 3A','Ôn bảng nhân trước thứ Hai.'],['Cột mốc cây','25/11','Cây Tiếng Anh 3C đã nở hoa','Thành quả của sự chăm chỉ đều đặn.']];
const s = this.state;
const all = raw.map(([type,time,title,body], k) => { const r = !!s.read[k]; return { type, time, title, body, flag: r ? '' : '· Chưa đọc', bg: r ? '#FCFAF4' : '#E3EEE4', border: r ? '#E9E2CF' : '#9DBFA6', read: () => this.setState({ read: { ...s.read, [k]: true } }) }; });
const list = all.filter(n => s.type==='Tất cả' || n.type===s.type);
return { list, empty: !list.length, unread: all.filter(n => n.flag).length,
readAll: () => this.setState({ read: Object.fromEntries(raw.map((_, k) => [k, true])) }),
chips: ['Tất cả','Bài tập mới','Sắp đến hạn','Chấm bài','Nhận xét','Lớp học','Cột mốc cây'].map(label => ({ label, on: label===s.type, bg: label===s.type ? '#286B4E' : '#FCFAF4', fg: label===s.type ? '#FCFAF4' : '#26372E', pick: () => this.setState({ type: label }) })) };
}
}

Learnova.mount(Component, 'page-template');
