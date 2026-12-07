const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function setup(){const values=new Map(),ctx={Learnova:{studentProfile:()=>({name:'Trần Minh Anh'})},localStorage:{getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value)},Date,console};for(const name of ['assignment-store','result-store','analytics-data'])vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/'+name+'.js'),'utf8'),ctx);return ctx.Learnova;}
test('Chỉ bài đã chấm tham gia biểu đồ điểm, tuần và môn khớp dữ liệu gốc',()=>{const app=setup(),data=app.analyticsData();assert.equal(data.gradedCount,7);assert.equal(data.completed,8);assert.equal(data.completion,67);assert.equal(data.subjects.find(s=>s.name==='Khoa học').value,null);assert.equal(data.subjects.find(s=>s.name==='Tiếng Anh').value,9.3);assert.equal(data.weeks.map(w=>w.value).join(','),'8.3,7.8,9.3');assert.equal(data.axisMin,6);});
test('Bài mới nộp cập nhật hoàn thành, chưa được cộng vào biểu đồ điểm',()=>{const app=setup(),item=app.assignmentStore.get('school'),attempt=app.assignmentStore.begin(item);app.assignmentStore.submit(item,attempt);const data=app.analyticsData();assert.equal(data.completed,9);assert.equal(data.gradedCount,7);assert.equal(data.completion,75);assert.equal(data.pending,2);});
test('Chủ đề lấy số câu và số câu đạt đủ điểm từ bài đã chấm, dưới 8 câu chưa đánh giá',()=>{
 const app=setup(),data=app.analyticsData({subject:'Toán',topic:'Phép nhân'}),topic=data.groups[0].items[0];
 const questions=app.resultStore.get('multiply-six').questions;
 assert.equal(topic.name,'Phép nhân');assert.equal(topic.n,questions.length);assert.equal(topic.ok,questions.filter(q=>q.correct).length);
 assert.equal(topic.enough,false);assert.equal(topic.label,'Chưa đủ dữ liệu');assert.equal(data.insights.length,3);
});

test('Bộ lọc môn và chủ đề áp dụng cho cả điểm, tỷ lệ hoàn thành và thống kê chủ đề',()=>{
 const app=setup(),math=app.analyticsData({subject:'Toán'});
 assert.equal(math.total,4);assert.equal(math.completed,3);assert.equal(math.gradedCount,3);assert.equal(math.completion,75);assert.equal(math.average,'8,0');
 assert.equal(math.subjects.length,1);assert.equal(math.subjects[0].name,'Toán');assert.equal(math.groups.length,1);
 assert(math.topicOptions.some(t=>t.name==='Phép nhân'));assert(!math.topicOptions.some(t=>t.name==='Gia đình'));
 const multiplication=app.analyticsData({subject:'Toán',topic:'Phép nhân'});
 assert.equal(multiplication.total,2);assert.equal(multiplication.completed,1);assert.equal(multiplication.average,'9,0');assert.equal(multiplication.completion,50);
 assert.equal(multiplication.groups[0].items.length,1);assert(multiplication.scopeLabel.includes('Phép nhân'));
});

test('Lọc thời gian gồm trọn ngày đầu/cuối và phối hợp cùng môn, chủ đề',()=>{
 const app=setup(),data=app.analyticsData({from:'2026-11-17',to:'2026-11-19'});
 assert.equal(data.total,3);assert.equal(data.completed,3);assert.equal(data.gradedCount,3);assert.equal(data.completion,100);assert.equal(data.weeks.length,1);assert.equal(data.weeks[0].value,7.8);
 const spelling=app.analyticsData({from:'2026-11-19',to:'2026-11-19',subject:'Tiếng Việt',topic:'Chính tả'});
 assert.equal(spelling.total,1);assert.equal(spelling.average,'7,5');assert.equal(spelling.groups[0].items[0].name,'Chính tả');
 assert.equal(app.analyticsData({to:'2026-11-12'}).gradedCount,2);
 assert.equal(app.analyticsData({from:'2026-11-25'}).gradedCount,1);
});

test('Khoảng rỗng, ngày sai và ngày đảo chiều không có số liệu giả hoặc NaN',()=>{
 const app=setup();
 for(const filters of [{from:'2028-01-01',to:'2028-01-31'},{subject:'Khoa học',topic:'Phép nhân'},{from:'2026-11-30',to:'2026-11-01'},{from:'2026-02-30'}]){
  const data=app.analyticsData(filters);assert.equal(data.total,0);assert.equal(data.completed,0);assert.equal(data.completion,0);assert.equal(data.average,'—');assert.equal(data.weekCount,0);assert.equal(data.points,'');assert.equal(data.noGradedData,true);assert.equal(data.groups.length,0);
 }
 assert.match(app.analyticsData({from:'2026-11-30',to:'2026-11-01'}).filterError,/Ngày kết thúc/);
 assert.match(app.analyticsData({from:'2026-02-30'}).filterError,/ngày hợp lệ/);
});

test('Bài chờ chấm không vào điểm hoặc đánh giá chủ đề; bài mới nộp lọc theo ngày nộp',()=>{
 const app=setup(),pending=app.analyticsData({from:'2026-11-25',to:'2026-11-25',subject:'Tiếng Việt',topic:'Đọc hiểu'});
 assert.equal(pending.completed,1);assert.equal(pending.pending,1);assert.equal(pending.gradedCount,0);assert.equal(pending.groups[0].items[0].n,0);
 const item=app.assignmentStore.get('school'),at=new Date(2026,10,19,23,59,59,999).getTime(),attempt=app.assignmentStore.begin(item,at-60000);
 app.assignmentStore.submit(item,attempt,false,at);
 const data=app.analyticsData({from:'2026-11-19',to:'2026-11-19',subject:'Tiếng Anh',topic:'Đồ dùng học tập'});
 assert.equal(data.completed,1);assert.equal(data.total,1);assert.equal(data.pending,1);assert.equal(data.gradedCount,0);
});
