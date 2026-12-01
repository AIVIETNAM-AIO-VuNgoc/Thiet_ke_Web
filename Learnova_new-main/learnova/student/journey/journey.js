/* Logic của trang: Thử hành trình cây */
// Cấu hình mẫu: đổi mức điểm tại đây.
var RULES = { stageSize: 100, lastStage: 5, onTime: 5, good: 2, great: 5, practice: 2, missed: -3, streakEvery: 3, streakBonus: 3, decorEvery: 25, healthMiss: -25, healthDone: 25, healthPractice: 15, healthMin: 20 };
var NAMES = ['Hạt giống','Mầm non','Cây non','Cây trưởng thành','Cây nở hoa'];
function healthState(h) { return h >= 80 ? 'good' : h >= 60 ? 'care' : h >= 40 ? 'thirsty' : 'wilt'; }
function grow(t, pts) {
let stage = t.stage, growth = t.growth + pts, decorPoints = t.decorPoints;
if (pts < 0) return { ...t, growth: Math.max(0, growth) };
while (stage < RULES.lastStage && growth >= RULES.stageSize) { growth -= RULES.stageSize; stage += 1; }
if (stage === RULES.lastStage && growth > RULES.stageSize) { decorPoints += growth - RULES.stageSize; growth = RULES.stageSize; }
return { ...t, stage, growth, decorPoints };
}
// Hàm thuần: nhận trạng thái và một sự kiện, trả về trạng thái mới. Mỗi khoản thưởng chỉ tính một lần.
function applyEvent(t, e) {
const key = e.type + ':' + e.id;
if (t.done[key]) return t;
let n = { ...t, done: { ...t.done, [key]: true }, tasks: { ...t.tasks } };
let pts = 0, dh = 0, why = '';
const status = n.tasks[e.id];
if (e.type === 'assign') { if (status) return t; n.tasks[e.id] = 'pending'; why = 'Cô giao bài mới'; }
if (e.type === 'submit') {
if (status !== 'pending' && status !== 'missed') return t;
const late = status === 'missed';
n.tasks[e.id] = 'submitted'; pts = late ? 0 : RULES.onTime; dh = RULES.healthDone;
n.streak = late ? 0 : n.streak + 1;
why = late ? 'Nộp bù bài đã lỡ' : 'Hoàn thành bài đúng hạn';
if (!late && n.streak % RULES.streakEvery === 0) { pts += RULES.streakBonus; why += ' + chuỗi ' + n.streak + ' bài đúng hạn'; }
}
if (e.type === 'grade') {
if (status !== 'submitted') return t;
n.tasks[e.id] = 'graded';
pts = e.score >= 9 ? RULES.great : e.score >= 8 ? RULES.good : 0;
why = 'Được chấm ' + e.score + ' điểm' + (pts ? '' : ' (không bị trừ, nỗ lực vẫn được ghi nhận)');
}
if (e.type === 'miss') { if (status !== 'pending') return t; n.tasks[e.id] = 'missed'; pts = RULES.missed; dh = RULES.healthMiss; n.streak = 0; why = 'Quá hạn chưa nộp, vẫn được nộp bù'; }
if (e.type === 'practice') { pts = RULES.practice; dh = RULES.healthPractice; why = 'Hoàn thành bài tự luyện'; }
const before = n;
n = grow(n, pts);
n.health = Math.min(100, Math.max(RULES.healthMin, before.health + dh));
const parts = ['Trưởng thành ' + (n.growth - t.growth >= 0 && n.stage === t.stage ? '+' + (n.growth - t.growth) : n.stage > t.stage ? 'lên giai đoạn ' + NAMES[n.stage - 1] : String(n.growth - t.growth)) + ' → ' + n.growth + '%', 'Tươi tốt ' + t.health + ' → ' + n.health];
n.log = [{ time: e.time, why, change: parts.join(' · ') }, ...t.log];
return n;
}
function newTree(o) { return { stage: 1, growth: 0, health: 100, streak: 0, decorPoints: 0, tasks: {}, done: {}, log: [], ...(o || {}) }; }
class Component extends DCLogic {
state = { tree: newTree(), say: 'Xin chào! Mình rất vui vì được đồng hành cùng bạn!', action: '', href: '../assignments/assignments.html', wave: 1, seq: 0, clock: 0 };
find(status) { return Object.keys(this.state.tree.tasks).find(id => this.state.tree.tasks[id] === status); }
speak(say, action, href, tree, effect) { this.setState({ effect: effect || 'none', say, action: action || '', href: href || '../class-detail/class-detail.html', tree: tree || this.state.tree, wave: this.state.wave + 1 }); }
run(e, say, action, href) {
const minutes = 510 + this.state.clock * 30;
const time = 'Bước ' + (this.state.clock + 1) + ', ' + String(Math.floor(minutes / 60) % 24).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
const old = this.state.tree, tree = applyEvent(old, { ...e, time });
let text = say;
if (tree.stage > old.stage) text = tree.stage === 5 ? 'Chúng mình làm được rồi! Cảm ơn bạn đã chăm sóc mình!' : 'Nhìn kìa! Mình vừa mọc thêm một chiếc lá mới!';
this.setState({ clock: this.state.clock + 1 });
const fx = tree.stage > old.stage ? 'levelup' : tree === old ? 'none' : e.type === 'submit' || e.type === 'practice' ? 'celebrate' : e.type === 'grade' && e.score >= 8 ? 'water' : 'none';
this.speak(text, action, href, tree, fx);
}
none(msg) { this.speak(msg, ''); }
assign() { const id = 'bai' + (this.state.seq + 1); this.setState({ seq: this.state.seq + 1 }); this.run({ type: 'assign', id }, 'Bạn ơi! Có bài tập mới từ cô giáo rồi đấy!', 'Xem bài tập', '../assignments/assignments.html'); }
dueSoon() { if (this.find('pending')) this.speak('Bài tập của chúng mình sắp đến hạn rồi, cùng hoàn thành nhé!', 'Làm bài ngay', '../do-assignment/do-assignment.html'); else this.none('Chưa có bài nào đang chờ. Hãy bấm “Cô giao bài mới” trước.'); }
submit() { const p = this.find('pending'), id = p || this.find('missed'); if (!id) return this.none('Chưa có bài để nộp.'); this.run({ type: 'submit', id }, 'Yeah! Mình vừa có thêm nước rồi! Cảm ơn bạn!', 'Xem hành trình'); }
grade(score) { const id = this.find('submitted'); if (!id) return this.none('Chưa có bài chờ chấm.'); this.run({ type: 'grade', id, score }, score >= 8 ? 'Bạn giỏi quá! Mình tự hào về bạn!' : 'Không sao đâu! Sai là cơ hội để chúng mình học thêm mà!', 'Xem hành trình'); }
miss() { const id = this.find('pending'); if (!id) return this.none('Chưa có bài đang chờ để bỏ lỡ.'); this.run({ type: 'miss', id }, 'Mình vẫn ở đây chờ bạn nhé! Khi nào sẵn sàng, chúng mình học tiếp!', 'Xem bài tập', '../assignments/assignments.html'); }
practice() { const n = this.state.clock; this.run({ type: 'practice', id: 'luyen' + n }, 'Yeah! Mình vừa có thêm nước rồi! Cảm ơn bạn!', 'Xem hành trình'); }
noTask() { if (this.find('pending') || this.find('missed')) this.speak('Mình còn bài đang chờ. Khi sẵn sàng, chúng mình làm từng bài nhé!', 'Xem bài tập', '../assignments/assignments.html'); else this.speak('Hôm nay không còn bài cần làm. Bạn ôn lại một chút hoặc nghỉ ngơi nhé!', ''); }
checkHealth() {
const h = healthState(this.state.tree.health);
const m = { good: 'Tuyệt vời! Mình đang phát triển rất tốt!', care: 'Bạn ơi, chúng mình cùng hoàn thành bài tập tiếp theo nhé!', thirsty: 'Mình đang khát nước rồi! Bạn hoàn thành một bài tập nhé, mình sẽ được tưới nước!', wilt: 'Bạn ơi, mình sắp héo rồi! 🌱 Hãy giúp mình bằng cách hoàn thành một bài tập nhé. Mình tin chúng mình sẽ cùng xanh tốt trở lại!' };
this.speak(m[h], h === 'good' ? 'Xem hành trình' : 'Làm bài ngay', h === 'good' ? '../class-detail/class-detail.html' : '../do-assignment/do-assignment.html');
}
demo() { this.setState({ tree: newTree({ stage: 3, growth: 94, log: [] }), clock: 0 }); this.speak('Chúng mình đang lớn lên từng ngày đấy!', ''); }
renderVals() {
const t = this.state.tree, h = healthState(t.health), ids = Object.values(t.tasks);
const list = [['Cô giao bài mới', () => this.assign()], ['Bài sắp đến hạn', () => this.dueSoon()], ['Nộp bài (đúng hạn, hoặc nộp bù)', () => this.submit()], ['Chấm 9 điểm', () => this.grade(9)], ['Chấm 8 điểm', () => this.grade(8)], ['Chấm 4 điểm (sai nhiều)', () => this.grade(4)], ['Làm một bài tự luyện', () => this.practice()], ['Để bài quá hạn', () => this.miss()], ['Hỏi cây đang thế nào', () => this.checkHealth()], ['Kiểm tra khi hết bài', () => this.noTask()], ['Nhảy tới cây sắp lên giai đoạn', () => this.demo()], ['Làm lại: học sinh mới', () => { this.setState({ tree: newTree(), clock: 0, seq: 0 }); this.speak('Xin chào! Mình rất vui vì được đồng hành cùng bạn!', ''); }]];
return { buttons: list.map(([label, go]) => ({ label, go })), say: this.state.say, action: this.state.action, href: this.state.href, wave: this.state.wave, effect: this.state.effect || 'none', stage: t.stage, size: 240, tone: h,
stageName: NAMES[t.stage - 1], healthName: { good: 'Khỏe mạnh', care: 'Cần chăm sóc', thirsty: 'Đang khát nước', wilt: 'Đang héo' }[h], growth: t.growth, health: t.health,
pending: ids.filter(x => x === 'pending').length, missed: ids.filter(x => x === 'missed').length, decor: Math.floor(t.decorPoints / RULES.decorEvery), log: t.log };
}
}

Learnova.mount(Component, 'page-template');
