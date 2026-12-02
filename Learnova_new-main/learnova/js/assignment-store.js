/* Dữ liệu và bài làm dùng chung cho danh sách bài và màn hình làm bài. */
(function () {
  const catalog = [
    ['story','Viết đoạn văn kể về người thân','Tiếng Việt 3A','20/11','26/11, 21:00',1126,'Quá hạn'],
    ['multiply','Luyện tập bảng nhân 7','Toán 3A','26/11','29/11, 20:00',1129,'Đang làm'],
    ['school','Unit 6: My school things','Tiếng Anh 3C','27/11','01/12, 20:00',1201,'Chưa làm'],
    ['leaves','Quan sát lá cây quanh em','Khoa học 3A','28/11','04/12, 20:00',1204,'Chưa làm'],
    ['bamboo','Đọc hiểu: Cây tre Việt Nam','Tiếng Việt 3A','23/11','27/11',1127,'Chờ chấm'],
    ['multiply-six','Bảng nhân 6','Toán 3A','23/11','25/11',1125,'Đã chấm'],
    ['quiz-five','Unit 5 Quiz','Tiếng Anh 3C','22/11','24/11',1124,'Đã chấm'],
    ['autumn','Chính tả: Mùa thu của em','Tiếng Việt 3A','15/11','18/11',1118,'Đã chấm'],
    ['word-problems','Giải toán có lời văn – tuần 11','Toán 3A','15/11','18/11',1118,'Đã chấm'],
    ['family','Vocabulary: Family','Tiếng Anh 3C','14/11','17/11',1117,'Đã chấm'],
    ['friend','Đọc hiểu: Người bạn nhỏ','Tiếng Việt 3A','09/11','12/11',1112,'Đã chấm'],
    ['subtraction','Phép trừ có nhớ','Toán 3A','09/11','11/11',1111,'Đã chấm'],
  ].map(([id,name,cls,given,due,key,status])=>({id,name,cls,given,due,key,status}));
  const teachers = {'Toán 3A':'Cô Nguyễn Thu Lan','Tiếng Việt 3A':'Thầy Lê Quốc Bảo','Tiếng Anh 3C':'Cô Phạm Hà My','Khoa học 3A':'Thầy Đỗ Minh Khang'};
  const topics = {
    story:'Viết đoạn văn', multiply:'Phép nhân', school:'Đồ dùng học tập', leaves:'Thực vật',
    bamboo:'Đọc hiểu', 'multiply-six':'Phép nhân', 'quiz-five':'Lớp học', autumn:'Chính tả',
    'word-problems':'Giải toán có lời văn', family:'Gia đình', friend:'Đọc hiểu', subtraction:'Phép trừ',
  };
  const choice=(prompt,options)=>({type:'choice',label:'Trắc nghiệm',prompt,options});
  const tf=prompt=>({type:'boolean',label:'Đúng / Sai',prompt,options:['Đúng','Sai']});
  const short=prompt=>({type:'short',label:'Trả lời ngắn · Điền vào chỗ trống',prompt});
  const banks = {
    math:[choice('7 × 4 bằng bao nhiêu?',['24','28','32','35']),choice('Phép tính nào có kết quả bằng 42?',['7 × 6','7 × 5','8 × 5','7 × 8']),tf('7 × 8 = 56.'),tf('7 × 3 = 24.'),short('Điền số thích hợp: 7 × … = 63.'),short('Mỗi tuần có 7 ngày. 5 tuần có tất cả … ngày.')],
    english:[choice('Chọn từ có nghĩa là “bút chì”.',['Pen','Pencil','Book','Bag']),choice('Chọn từ phù hợp: This is my … (cái thước).',['ruler','chair','door','window']),tf('“School bag” có nghĩa là “cặp sách”.'),tf('“Eraser” có nghĩa là “quyển vở”.'),short('Điền từ còn thiếu: This is … book. (Đây là quyển sách của tôi.)'),short('Viết từ tiếng Anh có nghĩa là “quyển vở”: …')],
    science:[choice('Bộ phận nào của cây thường có màu xanh?',['Rễ','Lá','Hạt','Thân gỗ']),choice('Cây cần gì để phát triển?',['Nước và ánh sáng','Chỉ cần đất khô','Chỉ cần bóng tối','Không cần gì']),tf('Lá cây có thể có nhiều hình dạng khác nhau.'),tf('Tất cả lá cây đều có cùng kích thước.'),short('Điền bộ phận thích hợp: … giúp cây hút nước từ đất.'),short('Viết tên một loại cây có lá mà em đã quan sát: …')],
    vietnamese:[choice('Khi kể về người thân, em nên giới thiệu điều gì trước?',['Người đó là ai','Kết thúc câu chuyện','Một phép tính','Một món đồ chơi']),choice('Từ nào thể hiện tình cảm với người thân?',['Yêu thương','Bàn ghế','Con đường','Bầu trời']),tf('Đoạn văn cần có các câu liên quan đến chủ đề.'),tf('Khi viết, em không cần dùng dấu câu.'),short('Điền từ thích hợp: Em rất … người thân của mình.'),short('Viết một câu ngắn giới thiệu người thân của em: …')],
  };
  function get(id) {
    const item=catalog.find(item=>item.id===id);
    if(!item)return null;
    const subject=item.cls.replace(/ 3[AC]$/,'');
    const bank=subject==='Tiếng Anh'?'english':subject==='Khoa học'?'science':subject==='Tiếng Việt'?'vietnamese':'math';
    return {...item,subject,topic:topics[item.id],dueAt:new Date(2026,Math.floor(item.key/100)-1,item.key%100,23,59,59,999).getTime(),teacher:teachers[item.cls],durationMinutes:20,questions:banks[bank],description:`Hoàn thành các câu hỏi trong bài “${item.name}”. Đọc kỹ yêu cầu của từng câu trước khi trả lời.`};
  }
  function storageKey(id) {return `learnova.attempt:${Learnova.studentProfile().user||'minhanh.3a'}:${id}`;}
  function load(id) {
    const raw=localStorage.getItem(storageKey(id));
    if(!raw)return null;
    const attempt=JSON.parse(raw);
    if(!attempt||!['working','submitted'].includes(attempt.status)||!Number.isFinite(attempt.expiresAt)||!Number.isFinite(attempt.startedAt)||!attempt.answers||typeof attempt.answers!=='object'||Array.isArray(attempt.answers))throw new Error('Dữ liệu bài làm không hợp lệ.');
    return attempt;
  }
  function save(id,attempt) {localStorage.setItem(storageKey(id),JSON.stringify(attempt));}
  function answered(question,value) {return question.options?typeof value==='string'&&question.options.some((_,index)=>String(index)===value):typeof value==='string'&&!!value.trim();}
  function remaining(attempt,now=Date.now()) {return Math.max(0,Math.ceil((attempt.expiresAt-now)/1000));}
  function begin(item,now=Date.now()) {
    const existing=load(item.id);
    if(existing)return existing;
    const attempt={status:'working',startedAt:now,expiresAt:now+item.durationMinutes*60000,answers:{},current:0,marks:{}};
    save(item.id,attempt);return attempt;
  }
  function submit(item,attempt,automatic=false,now=Date.now()) {
    const existing=load(item.id);
    if(existing?.status==='submitted')return existing;
    const result={...attempt,status:'submitted',submittedAt:now,automatic:automatic||remaining(attempt,now)===0,answers:{...attempt.answers}};
    save(item.id,result);return result;
  }
  function list() {return catalog.map(item=>{
    let attempt=null;
    try{attempt=load(item.id);}catch{/* Không ghi đè dữ liệu bài làm hỏng. */}
    return {...get(item.id),status:attempt?.status==='submitted'?'Chờ chấm':attempt?.status==='working'?'Đang làm':item.status,hasSubmission:attempt?.status==='submitted'};
  });}
  Learnova.assignmentStore={get,list,load,save,begin,submit,answered,remaining};
})();
