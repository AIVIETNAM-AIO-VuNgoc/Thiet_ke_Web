/* Logic của trang: Phân tích học tập */
class Component extends DCLogic {
renderVals() {
const t = (name, ok, n) => { if (n < 8) return { name, count: '(' + n + ' câu)', pct: 0, label: 'Chưa đủ dữ liệu', fg: '#55655B', bar: '#C9BF9F' };
const p = Math.round(ok / n * 100), good = p >= 70;
return { name, count: '(' + ok + '/' + n + ')', pct: p, label: p>=80 ? 'Làm tốt' : p>=70 ? 'Khá' : p>=60 ? 'Cần luyện tập thêm' : 'Cần cải thiện', fg: good ? '#1F573F' : '#704708', bar: good ? '#286B4E' : '#B9782F' }; };
return { groups: [{ title: 'Toán', items: [t('Phép cộng',18,20), t('Phép trừ',15,20), t('Phép nhân',11,18), t('Giải toán có lời văn',5,10), t('Phép chia',2,3)] }, { title: 'Tiếng Việt', items: [t('Đọc hiểu',17,20), t('Chính tả',11,15), t('Viết đoạn văn',0,0)] }] };
}
}

Learnova.mount(Component, 'page-template');
