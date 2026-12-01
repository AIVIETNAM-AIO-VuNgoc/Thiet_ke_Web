/* Logic của trang: Chi tiết lớp Toán 3A */
class Component extends DCLogic {
state = { tab: 'Lịch sử cây', filter: 'Tất cả' };
renderVals() {
const { tab, filter } = this.state;
const row = (t, d, v, s) => ({ t, d, v, s });
const data = {
'Lịch sử cây': [row('Thưởng thành tích: 9,0 điểm','27/11, 09:00 · Bảng nhân 6','+5% → 75%'), row('Thưởng chuỗi 3 bài đúng hạn','25/11, 19:30','+3% → 70%'), row('Hoàn thành bài đúng hạn','25/11, 19:30 · Bảng nhân 6','+5% → 67%'), row('Hoàn thành bài đúng hạn','18/11, 18:10 · Giải toán có lời văn. Được 7,0 điểm, nỗ lực vẫn được ghi nhận','+5% → 62%'), row('Thưởng thành tích: 8,0 điểm','13/11, 08:30 · Phép trừ có nhớ','+2% → 57%'), row('Hoàn thành bài đúng hạn','11/11, 19:00 · Phép trừ có nhớ','+5% → 55%'), row('Tiến độ giai đoạn trước 11/2026','Đã ở giai đoạn Cây trưởng thành','50%')],
'Bài tập': [row('Luyện tập bảng nhân 7','Luyện tập · Giao 26/11 · Hạn 29/11, 20:00','Đang làm','Đang làm'), row('Bảng nhân 6','Luyện tập · Giao 23/11 · Hạn 25/11','Đã chấm','Đã chấm'), row('Giải toán có lời văn – tuần 11','Bài tập tuần · Giao 15/11 · Hạn 18/11','Đã chấm','Đã chấm'), row('Phép trừ có nhớ','Kiểm tra ngắn · Giao 09/11 · Hạn 11/11','Đã chấm','Đã chấm')],
'Bảng tin': [row('Ôn bảng nhân trước thứ Hai','Cô Lan · 27/11 · Mỗi tối đọc bảng nhân 6 và 7 trong 5 phút.',''), row('Tài liệu: Bảng nhân từ 2 đến 9','Cô Lan · 23/11 · bang-nhan.pdf',''), row('Hướng dẫn giải toán có lời văn','Cô Lan · 16/11 · Đọc đề, gạch chân dữ kiện, viết lời giải, tính và ghi đáp số.','')],
'Kết quả': [row('Bảng nhân 6','25/11 · “Em tính đúng và trình bày gọn gàng.”','9,0'), row('Giải toán có lời văn – tuần 11','18/11 · “Em nhớ viết câu lời giải trước phép tính nhé.”','7,0'), row('Phép trừ có nhớ','11/11 · “Làm tốt. Chú ý số nhớ ở hàng chục.”','8,0')] };
const isTasks = tab === 'Bài tập';
const rows = data[tab].filter(r => !isTasks || filter==='Tất cả' || r.s===filter);
const pill = (label, cur, pick) => ({ label, on: label===cur, bg: label===cur ? '#286B4E' : '#FCFAF4', fg: label===cur ? '#FCFAF4' : '#26372E', pick });
return { one: 1, stage: 4, size: 190, isTasks, rows, empty: rows.length===0,
tabs: Object.keys(data).map(k => pill(k, tab, () => this.setState({ tab: k }))),
filters: ['Tất cả','Chưa làm','Đang làm','Đã nộp','Đã chấm','Quá hạn'].map(k => pill(k, filter, () => this.setState({ filter: k }))) };
}
}

Learnova.mount(Component, 'page-template');
