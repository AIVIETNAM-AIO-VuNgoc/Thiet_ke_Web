/* Logic của trang: Làm bài bảng nhân 7 */
class Component extends DCLogic {
state = { i: 3, ans: { 0: [1], 1: [0, 2], 2: [0] }, marks: {}, confirm: false, sent: false, saved: false };
renderVals() {
const s = this.state;
const qs = [
{ type: 'one', kind: 'Chọn một đáp án', prompt: '7 × 4 bằng bao nhiêu?', opts: ['24','28','32','35'] },
{ type: 'many', kind: 'Chọn nhiều đáp án', prompt: 'Phép tính nào có kết quả bằng 42?', opts: ['7 × 6','7 × 5','6 × 7','8 × 5'] },
{ type: 'one', kind: 'Đúng hay sai', prompt: '7 × 8 = 56', opts: ['Đúng','Sai'] },
{ type: 'one', kind: 'Câu hỏi có hình', prompt: 'Có 3 hàng táo, mỗi hàng 7 quả. Có tất cả bao nhiêu quả?', opts: ['10','18','21','24'], image: true },
{ type: 'short', kind: 'Điền câu trả lời ngắn', prompt: 'Điền số thích hợp: 7 × … = 63' },
{ type: 'essay', kind: 'Tự luận', prompt: 'Mỗi tuần có 7 ngày. Hỏi 5 tuần có bao nhiêu ngày? Viết lời giải.' }];
const q = qs[s.i];
const has = k => { const v = s.ans[k]; return v !== undefined && (Array.isArray(v) ? v.length > 0 : String(v).trim() !== ''); };
const answered = qs.filter((_, k) => has(k)).length;
const cur = s.ans[s.i];
const setAns = v => this.setState({ ans: { ...s.ans, [s.i]: v }, saved: false });
const options = (q.opts || []).map((label, k) => { const arr = Array.isArray(cur) ? cur : []; const on = arr.includes(k); return { label, on, mark: q.type==='many' ? (on ? '☑' : '☐') : (on ? '●' : '○'), border: on ? '#286B4E' : '#DDD4BA', bg: on ? '#E3EEE4' : '#FCFAF4', pick: () => setAns(q.type==='many' ? (on ? arr.filter(x => x!==k) : [...arr, k]) : [k]) }; });
const marked = !!s.marks[s.i], left = 6 - answered;
const help = [
[[2], 'Thử đếm thêm 7 bốn lần nhé.', '7 + 7 + 7 + 7 = 28.'],
[[0, 2], 'Hãy tính từng phép rồi chọn tất cả phép bằng 42.', '7 × 6 = 42 và 6 × 7 = 42. Đổi chỗ hai số, kết quả không đổi.'],
[[0], 'Bạn thử đọc lại bảng nhân 7 nhé.', '7 × 8 = 56 nên câu này đúng.'],
[[2], 'Đếm số hàng và số quả ở mỗi hàng nhé.', '3 hàng, mỗi hàng 7 quả: 7 × 3 = 21.'],
['9', 'Nghĩ xem 7 nhân mấy thì được 63.', '7 × 9 = 63.']];
const wrong = help.map(([right, hint, explain], k) => ({ right, hint, explain, k })).filter(x => { const v = s.ans[x.k]; return Array.isArray(x.right) ? !(Array.isArray(v) && v.length === x.right.length && x.right.every(i => v.includes(i))) : String(v ?? '').trim() !== x.right; })
.map(x => ({ n: x.k + 1, prompt: qs[x.k].prompt, hint: x.hint, explain: x.explain, show: !!(s.shown || {})[x.k], button: (s.shown || {})[x.k] ? 'Ẩn lời giải' : 'Mình nghĩ lại rồi, xem lời giải', toggle: () => this.setState({ shown: { ...(s.shown || {}), [x.k]: !(s.shown || {})[x.k] } }) }));
return { one: 1, wrong, effort: 'Bạn đã cố gắng trả lời ' + answered + '/6 câu. ' + (wrong.length ? 'Cùng xem lại vài câu nhé.' : '5 câu chấm tự động đều chính xác.'), working: !s.sent, sent: s.sent, num: s.i+1, kind: q.kind, prompt: q.prompt, hasImage: !!q.image, isChoice: !!q.opts, isShort: q.type==='short', isEssay: q.type==='essay', options, text: typeof cur==='string' ? cur : '', onText: e => setAns(e.target.value), answered,
marked, markBg: marked ? '#F7E7C8' : '#FCFAF4', markLabel: marked ? '★ Đã đánh dấu' : '☆ Đánh dấu xem lại', toggleMark: () => this.setState({ marks: { ...s.marks, [s.i]: !marked } }),
prev: () => this.setState({ i: Math.max(0, s.i-1) }), next: () => this.setState({ i: Math.min(5, s.i+1) }),
nav: qs.map((_, k) => ({ label: (k+1) + (s.marks[k] ? ' ★' : ''), aria: 'Đến câu ' + (k+1) + (has(k) ? ', đã trả lời' : ', chưa trả lời'), bg: has(k) ? '#E3EEE4' : '#FCFAF4', border: k===s.i ? '#286B4E' : '#DDD4BA', go: () => this.setState({ i: k }) })),
saveLabel: s.saved ? 'Đã lưu tiến độ' : 'Lưu tiến độ', save: () => this.setState({ saved: true }),
confirm: s.confirm, confirmText: left ? 'Còn ' + left + ' câu chưa trả lời. Sau khi nộp, em không sửa được nữa.' : 'Em đã trả lời đủ 6 câu. Sau khi nộp, em không sửa được nữa.',
ask: () => this.setState({ confirm: true }), cancel: () => this.setState({ confirm: false }), submit: () => this.setState({ sent: true }), treeStage: 4, treeSize: 150 };
}
}

Learnova.mount(Component, 'page-template');
