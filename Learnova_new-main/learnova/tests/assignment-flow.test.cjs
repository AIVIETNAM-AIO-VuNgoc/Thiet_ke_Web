const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../js/assignment-store.js'),'utf8');
function setup(storage=new Map()) {
  const context={Learnova:{studentProfile:()=>({user:'student-one'})},localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)},Date,console};
  vm.runInNewContext(source,context);
  return {store:context.Learnova.assignmentStore,context,storage};
}
test('Bắt đầu mới tạo giờ hết hạn; tải lại giữ câu trả lời và thời gian',()=>{
  const {store,storage}=setup();const item=store.get('school');
  assert.equal(store.load(item.id),null);
  const attempt=store.begin(item,100000);
  assert.equal(attempt.expiresAt,1300000);
  attempt.answers[0]='1';attempt.answers[4]='my';store.save(item.id,attempt);
  const reopened=setup(storage).store;
  assert.equal(reopened.begin(item,200000).expiresAt,attempt.expiresAt);
  assert.equal(reopened.load(item.id).answers[4],'my');
  assert.equal(reopened.remaining(attempt,160000),1140);
  assert.equal(reopened.list().find(x=>x.id==='school').status,'Đang làm');
  assert.equal(reopened.load('leaves'),null);
});
test('Nộp bài giữ đáp án, chuyển Chờ chấm, không nộp lại hoặc ghi đè kết quả',()=>{
  const {store}=setup();const item=store.get('leaves');const attempt=store.begin(item,1000);
  attempt.answers[0]='0';const result=store.submit(item,attempt,false,2000);
  attempt.answers[0]='2';
  assert.equal(result.answers[0],'0');
  assert.equal(store.list().find(x=>x.id===item.id).status,'Chờ chấm');
  assert.equal(store.submit(item,attempt,false,3000).submittedAt,2000);
  assert.equal(store.begin(item,4000).status,'submitted');
});
test('Hết giờ không âm và bài tự nộp được đánh dấu',()=>{
  const {store}=setup();const item=store.get('multiply');const attempt=store.begin(item,1000);
  assert.equal(store.remaining(attempt,attempt.expiresAt+100),0);
  assert.equal(store.submit(item,attempt,false,attempt.expiresAt+100).automatic,true);
});
test('Đếm đủ ba dạng câu; đáp án rỗng hoặc chọn ngoài lựa chọn không tính là đã làm',()=>{
  const {store}=setup();const qs=store.get('school').questions;
  assert.equal(new Set(qs.map(q=>q.type)).size,3);
  assert.equal(store.answered(qs[0],'0'),true);
  assert.equal(store.answered(qs[0],'100'),false);
  assert.equal(store.answered(qs[4],'   '),false);
  assert.equal(store.answered(qs[4],'my'),true);
});
test('Lỗi lưu không được báo nộp thành công; dữ liệu hỏng không bị ghi đè',()=>{
  const {store,context,storage}=setup();const item=store.get('school');const attempt=store.begin(item,1000);
  context.localStorage.setItem=()=>{throw Error('quota');};
  assert.throws(()=>store.submit(item,attempt));
  assert.equal(store.load(item.id).status,'working');
  const key=[...storage.keys()][0];storage.set(key,'{broken');
  assert.throws(()=>store.begin(item));assert.equal(storage.get(key),'{broken');
});
