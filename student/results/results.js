/* Logic của trang: Kết quả học tập */
class Component extends DCLogic {
state = { sel: 1 };
renderVals() {
const raw = [['Đọc hiểu: Cây tre Việt Nam','Tiếng Việt 3A','25/11','Chờ chấm','Giáo viên chưa chấm.'],['Bảng nhân 6','Toán 3A','25/11','9,0','Em tính đúng và trình bày gọn gàng.'],['Unit 5 Quiz','Tiếng Anh 3C','24/11','9,5','Great work! Em nhớ từ rất tốt.'],['Chính tả: Mùa thu của em','Tiếng Việt 3A','19/11 (muộn)','7,5','Chú ý phân biệt s và x.'],['Giải toán có lời văn – tuần 11','Toán 3A','18/11','7,0','Em nhớ viết câu lời giải trước phép tính nhé.'],['Vocabulary: Family','Tiếng Anh 3C','17/11','9,0','Phát âm rõ, viết đúng.'],['Đọc hiểu: Người bạn nhỏ','Tiếng Việt 3A','12/11','8,5','Em hiểu bài và trả lời đủ ý.'],['Phép trừ có nhớ','Toán 3A','11/11','8,0','Làm tốt. Chú ý số nhớ ở hàng chục.']];
const rows = raw.map(([name,cls,date,score,note], k) => ({ name, cls, date, score, note, open: () => this.setState({ sel: k }) }));
const r = rows[this.state.sel], has = this.state.sel === 1;
return { rows, selName: r.name, selMeta: r.cls + ' · Nộp ' + r.date + ' · Điểm: ' + r.score + ' · ' + r.note, hasReview: has, noReview: !has,
reviewText: r.score==='Chờ chấm' ? 'Câu trả lời đã được lưu. Điểm và đáp án chưa hiển thị vì giáo viên chưa chấm.' : 'Bản thiết kế chỉ có nội dung mẫu chi tiết cho bài Bảng nhân 6. Các bài khác dùng cùng bố cục này.' };
}
}

Learnova.mount(Component, 'page-template');
