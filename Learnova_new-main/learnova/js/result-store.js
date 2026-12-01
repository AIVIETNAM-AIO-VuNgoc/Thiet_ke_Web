/* Bài chấm mẫu và bài vừa nộp dùng chung cho bảng điểm, trang chi tiết và PDF. */
(function(){
const store=Learnova.assignmentStore;
const choice=(prompt,options,right,explanation)=>({type:'choice',label:'Trắc nghiệm',prompt,options,right:String(right),explanation});
const tf=(prompt,right,explanation)=>({type:'boolean',label:'Đúng / Sai',prompt,options:['Đúng','Sai'],right:String(right),explanation});
const short=(prompt,right,explanation)=>({type:'short',label:'Trả lời ngắn',prompt,right,explanation});
const math=[choice('6 × 7 bằng bao nhiêu?',['36','42','48','54'],1,'6 × 7 = 42. Có thể cộng 7 lần số 6 để kiểm tra.'),short('Điền số còn thiếu: 6 × 9 = …','54','6 × 9 = 6 × 10 − 6 = 60 − 6 = 54.'),tf('6 × 8 = 48.',0,'6 × 8 = 48 nên khẳng định là đúng.'),tf('6 × 9 = 56.',1,'6 × 9 = 54, không phải 56, nên khẳng định là sai.'),short('Điền số thích hợp: 6 × … = 36.','6','Vì 6 × 6 = 36 nên số cần điền là 6.'),short('Mỗi hộp có 6 bút chì. 5 hộp có tất cả … bút chì.','30','5 hộp có 6 × 5 = 30 bút chì.')];
const english=[choice('Choose the word that means “gia đình”.',['School','Family','Class','Friend'],1,'“Family” có nghĩa là gia đình.'),choice('Choose the correct word: This is my … (mẹ).',['father','sister','mother','brother'],2,'“Mother” có nghĩa là mẹ.'),tf('“Brother” means “anh/em trai”.',0,'“Brother” là anh trai hoặc em trai.'),tf('“Sister” means “bố”.',1,'“Sister” là chị gái hoặc em gái; “father” mới là bố.'),short('Complete the sentence: This is … father. (Đây là bố của tôi.)','my','Dùng “my” trước danh từ để thể hiện “của tôi”.'),short('Write a sentence to introduce your family.','This is my family.','Có thể viết “This is my family.” Câu cần đủ chủ ngữ, động từ và dấu chấm.')];
const classroom=[choice('Choose the correct word for “lớp học”.',['Classroom','Kitchen','Garden','Bedroom'],0,'“Classroom” là lớp học.'),choice('There are four … in my bag.',['book','books','a book','an book'],1,'Sau số đếm lớn hơn một, dùng danh từ số nhiều “books”.'),tf('“Library” means “thư viện”.',0,'“Library” có nghĩa là thư viện.'),tf('“Open your book” means “đóng sách lại”.',1,'“Open your book” có nghĩa là mở sách ra.'),short('Complete: This is … pencil. (Đây là bút chì của tôi.)','my','“My pencil” có nghĩa là bút chì của tôi.'),short('Write one sentence about your classroom.','My classroom is big.','Một câu đúng có thể là “My classroom is big.” Nhớ viết hoa đầu câu và dùng dấu chấm.')];
const passage='Giờ ra chơi, An nhìn thấy một bạn mới đứng một mình ở sân trường. An chủ động đến chào, hỏi tên và rủ bạn cùng chơi. Khi bạn chưa hiểu luật, An kiên nhẫn giải thích. Từ hôm đó, hai bạn thường giúp nhau học bài và cùng chăm sóc bồn hoa của lớp.';
const reading=[choice('An gặp bạn mới vào lúc nào?',['Giờ ra chơi','Giờ ăn tối','Buổi tối','Trong kỳ nghỉ'],0,'Đoạn đọc mở đầu bằng chi tiết “Giờ ra chơi”.'),choice('An làm gì khi bạn chưa hiểu luật chơi?',['Bỏ đi','Trêu bạn','Kiên nhẫn giải thích','Không nói gì'],2,'Trong đoạn đọc, An kiên nhẫn giải thích luật chơi cho bạn.'),tf('An chủ động đến chào bạn mới.',0,'Đoạn văn nêu rõ An đến chào, hỏi tên và rủ bạn cùng chơi.'),tf('Sau hôm đó, hai bạn không chơi với nhau nữa.',1,'Hai bạn thường giúp nhau học bài và cùng chăm sóc bồn hoa.'),short('Nêu một việc tốt An đã làm.','An rủ bạn mới cùng chơi.','Có thể nêu: chào hỏi, rủ bạn chơi, giải thích luật hoặc giúp bạn học bài.'),short('Em học được điều gì từ An?','Cần thân thiện và giúp đỡ bạn bè.','Nêu được sự thân thiện, quan tâm hoặc kiên nhẫn giúp đỡ bạn bè là phù hợp.')];
const spelling=[choice('Chọn từ viết đúng chính tả.',['xân trường','sân trường','sân chường','xân chường'],1,'Từ đúng là “sân trường”, viết với s và tr.'),choice('Chọn từ đúng: Những chiếc lá … vàng.',['chuyển','truyển','chuyễn','truyễn'],0,'“Chuyển” viết với ch và dấu hỏi.'),tf('Từ “mùa thu” được viết đúng chính tả.',0,'“Mùa thu” là cách viết đúng.'),tf('“Rực rở” là cách viết đúng.',1,'Cách viết đúng là “rực rỡ”, dùng dấu ngã.'),short('Điền s hoặc x: …ân trường.','s','Từ “sân trường” bắt đầu bằng s.'),short('Viết một câu tả mùa thu, chú ý dấu câu.','Mùa thu, lá cây chuyển màu vàng.','Câu cần diễn đạt rõ ý, viết đúng chính tả, có chữ hoa đầu câu và dấu chấm cuối câu.')];
const word=[choice('Có 4 túi, mỗi túi 6 quả cam. Có tất cả bao nhiêu quả?',['10','20','24','30'],2,'Có 4 × 6 = 24 quả cam.'),choice('35 viên bi chia đều cho 5 bạn. Mỗi bạn có bao nhiêu viên?',['5','6','7','8'],2,'Mỗi bạn có 35 : 5 = 7 viên bi.'),tf('3 hộp, mỗi hộp 8 bút thì có 24 bút.',0,'3 × 8 = 24 nên khẳng định đúng.'),tf('Tìm tổng hai số thì thực hiện phép trừ.',1,'Tìm tổng dùng phép cộng.'),short('Có 18 học sinh nam và 16 học sinh nữ. Lớp có … học sinh.','34','Lớp có 18 + 16 = 34 học sinh.'),short('Lan có 25 nhãn vở, cho bạn 7 chiếc. Viết lời giải và kết quả.','Lan còn lại 25 − 7 = 18 nhãn vở.','Cần nêu lời giải, phép tính 25 − 7 = 18 và đáp số 18 nhãn vở.')];
const subtraction=[choice('72 − 38 bằng bao nhiêu?',['34','44','36','46'],0,'Mượn một chục: 12 − 8 = 4; còn 6 chục, 6 − 3 = 3. Kết quả 34.'),choice('51 − 27 bằng bao nhiêu?',['34','24','26','36'],1,'11 − 7 = 4, 4 − 2 = 2. Kết quả 24.'),tf('63 − 25 = 38.',0,'13 − 5 = 8, 5 − 2 = 3. Kết quả 38.'),tf('80 − 46 = 44.',1,'80 − 46 = 34 nên khẳng định sai.'),short('Điền kết quả: 94 − 57 = …','37','14 − 7 = 7, 8 − 5 = 3. Kết quả 37.'),short('Có 42 quyển vở, đã phát 18 quyển. Viết số vở còn lại.','24 quyển vở','42 − 18 = 24. Cần ghi rõ đơn vị là quyển vở.')];
const bambooPassage='Cây tre gắn bó với làng quê Việt Nam. Tre mọc thành bụi, thân thẳng, có nhiều đốt. Lá tre nhỏ và xanh. Người dân dùng tre làm nhiều đồ dùng trong cuộc sống. Hình ảnh cây tre gợi lên sự chăm chỉ, bền bỉ và đoàn kết.';
const bamboo=[choice('Tre thường mọc như thế nào?',['Thành bụi','Đơn lẻ trên mặt nước','Trong nhà','Dưới biển'],0,'Đoạn đọc nêu tre mọc thành bụi.'),choice('Thân tre có đặc điểm gì?',['Không có đốt','Thẳng và có nhiều đốt','Chỉ có hoa','Rất mềm như lá'],1,'Thân tre thẳng, có nhiều đốt.'),tf('Lá tre nhỏ và xanh.',0,'Đây là chi tiết được nêu trong đoạn đọc.'),tf('Người dân không sử dụng tre trong cuộc sống.',1,'Người dân dùng tre làm nhiều đồ dùng.'),short('Nêu một đặc điểm của lá tre.','Lá tre nhỏ và xanh.','Có thể nêu lá nhỏ hoặc có màu xanh.'),short('Cây tre gợi cho em phẩm chất nào?','Sự bền bỉ và đoàn kết.','Nêu được chăm chỉ, bền bỉ hoặc đoàn kết đều phù hợp.')];
const seeds=[
  ['bamboo',25,null,'Giáo viên chưa chấm.',bamboo,18*60+10],
  ['multiply-six',25,9,'Em tính đúng và trình bày gọn gàng.',math,17*60+42],
  ['quiz-five',24,9.5,'Great work! Em nhớ từ rất tốt.',classroom,16*60+20],
  ['autumn',19,7.5,'Chú ý phân biệt s và x.',spelling,18*60+30],
  ['word-problems',18,7,'Em nhớ viết câu lời giải trước phép tính nhé.',word,19*60+5],
  ['family',17,9,'Phát âm rõ, viết đúng.',english,15*60+40],
  ['friend',12,8.5,'Em hiểu bài và trả lời đủ ý.',reading,17*60+5],
  ['subtraction',11,8,'Làm tốt. Chú ý số nhớ ở hàng chục.',subtraction,18*60+15],
];
const sampleAnswers={
 'quiz-five':{5:'My classroom big.'},
 family:{5:'This my family.'},
 autumn:{0:'0',5:'mùa thu, lá cây chuyển màu vàng'},
 'word-problems':{4:'18 + 16 = 33 học sinh',5:'Lan còn 25 + 7 = 32 nhãn vở.'},
 friend:{5:'An rủ bạn đi chơi.'},
 subtraction:{5:'34 quyển vở'},
};
function seedReview(seed){
  const [id,day,score,note,questions,elapsed]=seed,item=store.get(id),graded=score!==null,submittedAt=new Date(2026,10,day,19,10).getTime();
  const weights=id==='multiply-six'?[1.5,1,1.5,2,2,2]:[2,1,2,1,2,2];
  const losses=Array(6).fill(0);let missing=10-(score??10);
  if(id==='multiply-six')losses[1]=1;
  else if(id==='autumn'){losses[0]=2;losses[5]=.5;}
  else for(const i of [5,4,1]){const loss=Math.min(weights[i],missing);losses[i]=loss;missing-=loss;}
  const details=questions.map((question,i)=>{
    const max=weights[i],points=graded?max-losses[i]:null;
    const answer=sampleAnswers[id]?.[i]??(id==='multiply-six'&&i===1?'56':losses[i]>0?(question.options?String((Number(question.right)+1)%question.options.length):'Chưa trình bày đủ yêu cầu.'):question.right);
    return decorate(question,answer,max,points,graded,graded?(points===max?'Trả lời đúng, đầy đủ yêu cầu.':points>0?'Đã đúng một phần; cần bổ sung theo lời giải.':'Cần xem lại cách làm và đáp án.'):null);
  });
  return {...item,graded,score,note,submittedAt,elapsed,late:id==='autumn',status:graded?'Đã chấm':'Chờ chấm',questions:details,passage:id==='friend'?passage:id==='bamboo'?bambooPassage:'',source:'sample'};
}
function decorate(question,answer,max,points,graded,comment){
  const answered=store.answered(question,answer),correct=graded&&points===max;
  const answerText=answered?(question.options?question.options[Number(answer)]:answer):'Chưa trả lời';
  return {...question,answer,answerText,max,points,graded,correct,needsCorrection:graded&&!correct,correctText:question.options?question.options[Number(question.right)]:question.right,comment,
    verdict:!graded?'Chờ chấm':correct?'Đúng':points>0?'Đúng một phần':'Chưa đúng'};
}
function get(id){
  const item=store.get(id);if(!item)return null;
  let attempt;try{attempt=store.load(id);}catch{return null;}
  if(attempt?.status==='submitted'){
    const date=new Date(2026,Math.floor(item.key/100)-1,item.key%100,23,59,59).getTime();
    return {...item,graded:false,score:null,note:'Bài đã nộp, đang chờ giáo viên chấm và nhận xét.',submittedAt:attempt.submittedAt,elapsed:Math.max(0,Math.round((Math.min(attempt.submittedAt,attempt.expiresAt)-attempt.startedAt)/1000)),late:attempt.submittedAt>date,status:'Chờ chấm',passage:'',source:'submitted',questions:item.questions.map((q,i)=>decorate(q,attempt.answers[i],i<2?2:1.5,null,false,null))};
  }
  const seed=seeds.find(seed=>seed[0]===id);return seed?seedReview(seed):null;
}
function list(){return store.list().map(item=>get(item.id)).filter(Boolean).sort((a,b)=>b.submittedAt-a.submittedAt);}
const scoreText=value=>value===null?'Chờ chấm':value.toLocaleString('vi-VN',{minimumFractionDigits:1,maximumFractionDigits:2});
const durationText=seconds=>`${Math.floor(seconds/60)} phút ${String(seconds%60).padStart(2,'0')} giây`;
Learnova.resultStore={get,list,scoreText,durationText};
})();
