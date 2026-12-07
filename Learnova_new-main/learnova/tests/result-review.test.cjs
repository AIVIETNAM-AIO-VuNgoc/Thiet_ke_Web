const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function setup(){const saved=new Map(),ctx={Learnova:{studentProfile:()=>({name:'Trần Minh Anh',user:'minhanh.3a'})},localStorage:{getItem:key=>saved.get(key)||null,setItem:(key,value)=>saved.set(key,value)},Date,console};for(const file of ['assignment-store','result-store'])vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/'+file+'.js'),'utf8'),ctx);return ctx.Learnova;}
test('Bài chấm có đủ câu, tổng điểm từng câu khớp điểm toàn bài',()=>{
 const app=setup(),rows=app.resultStore.list();assert.equal(rows.length,8);
 for(const row of rows){assert.equal(row.questions.length,6);assert.equal(row.questions.reduce((sum,q)=>sum+q.max,0),10);if(row.graded){assert.equal(row.questions.reduce((sum,q)=>sum+q.points,0),row.score);assert(row.questions.every(q=>q.explanation&&q.comment));}}
 const math=app.resultStore.get('multiply-six');assert.equal(math.score,9);assert.equal(math.questions[1].answerText,'56');assert.equal(math.questions[1].correctText,'54');assert.equal(math.questions[1].points,0);
});
test('Bài mới nộp giữ đúng đáp án, chưa công bố điểm hoặc lời giải',()=>{
 const app=setup(),item=app.assignmentStore.get('school'),attempt=app.assignmentStore.begin(item,1000);attempt.answers[0]='2';attempt.answers[4]='my';app.assignmentStore.submit(item,attempt,false,101000);
 const review=app.resultStore.get('school');assert.equal(review.status,'Chờ chấm');assert.equal(review.graded,false);assert.equal(review.score,null);assert.equal(review.elapsed,100);assert.equal(review.questions[0].answerText,item.questions[0].options[2]);assert.equal(review.questions[4].answerText,'my');assert.equal(review.questions[5].answerText,'Chưa trả lời');assert(review.questions.every(q=>q.points===null&&!q.needsCorrection));assert.equal(app.resultStore.list().length,9);
});
test('Không tạo bài làm chi tiết cho bài chưa nộp hoặc mã không có',()=>{
 const app=setup();assert.equal(app.resultStore.get('school'),null);assert.equal(app.resultStore.get('missing'),null);
});
