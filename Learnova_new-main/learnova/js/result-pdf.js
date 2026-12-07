/* Xuất PDF A4 trực tiếp: chữ/vector, font tiếng Việt nhúng, phân trang theo câu. */
(function(){
const root=new URL('../',document.currentScript.src);
async function bytes(path){const response=await fetch(new URL(path,root));if(!response.ok)throw Error('Không tải được tài nguyên PDF');return response.arrayBuffer();}
let assets;
function resources(){return assets||(assets=Promise.all([bytes('assets/fonts/Inter-PDF-Regular.ttf'),bytes('assets/fonts/Inter-PDF-Bold.ttf'),bytes('assets/logo.png')]).catch(error=>{assets=null;throw error;}));}
Learnova.exportReviewPDF=async function(record){
 if(!record)throw Error('Không có bài làm');
 const {PDFDocument,rgb}=PDFLib,doc=await PDFDocument.create();doc.registerFontkit(fontkit);
 const [regularBytes,boldBytes,logoBytes]=await resources();
 // Nhúng font đầy đủ: subset của fontkit với font Inter này gây mất nét chữ khi in.
 const regular=await doc.embedFont(regularBytes),bold=await doc.embedFont(boldBytes),logo=await doc.embedPng(logoBytes);
 const supported=new Set(regular.getCharacterSet()),clean=value=>Array.from(String(value??'').normalize('NFC')).map(char=>char==='\n'||supported.has(char.codePointAt(0))?char:'?').join('');
 const color=hex=>rgb(parseInt(hex.slice(1,3),16)/255,parseInt(hex.slice(3,5),16)/255,parseInt(hex.slice(5,7),16)/255);
 const ink=color('#26372e'),green=color('#235540'),muted=color('#657167'),line=color('#d8dfd5'),pale=color('#eff5ee'),red=color('#813f2e');
 const W=595.28,H=841.89,M=44,CW=W-M*2,BOTTOM=52;let page,y;
 function wrap(text,font,size,width){
   const lines=[];
   for(const paragraph of clean(text).split('\n')){
     let current='';
     for(const word of paragraph.split(/\s+/).filter(Boolean)){
       if(font.widthOfTextAtSize(word,size)>width){
         if(current){lines.push(current);current='';}
         for(const char of word){if(font.widthOfTextAtSize(current+char,size)>width){lines.push(current);current='';}current+=char;}
       }else if(current&&font.widthOfTextAtSize(current+' '+word,size)>width){lines.push(current);current=word;}else current+=(current?' ':'')+word;
     }
     lines.push(current);
   }return lines;
 }
 function newPage(){
   page=doc.addPage([W,H]);const factor=Math.min(110/logo.width,32/logo.height);
   page.drawImage(logo,{x:M,y:H-59,width:logo.width*factor,height:logo.height*factor});
   const label='PHIẾU KẾT QUẢ BÀI LÀM';page.drawText(label,{x:W-M-bold.widthOfTextAtSize(label,9),y:H-43,font:bold,size:9,color:green});
   page.drawLine({start:{x:M,y:H-70},end:{x:W-M,y:H-70},color:line,thickness:.7});y=H-92;
 }
 function ensure(height){if(y-height<BOTTOM)newPage();}
 function paragraph(text,{font=regular,size=10.5,tone=ink,leading=15,gap=9,width=CW,x=M}={}){
   for(const row of wrap(text,font,size,width)){ensure(leading);page.drawText(row,{x,y,font,size,color:tone});y-=leading;}y-=gap;
 }
 newPage();doc.setTitle(record.name+' - Bài làm chi tiết');doc.setAuthor('Learnova');doc.setSubject('Kết quả học tập và nhận xét dành cho học sinh, phụ huynh');
 paragraph(record.name,{font:bold,size:18,tone:green,leading:24,gap:10});
 paragraph('Học sinh: '+Learnova.studentProfile().name,{font:bold,size:11,gap:4});
 paragraph('Giáo viên: '+record.teacher,{size:10,tone:muted,gap:12});
 const fmt=Learnova.resultStore.scoreText;
 const metrics=[['LỚP HỌC',record.cls],['ĐIỂM BÀI LÀM',record.graded?fmt(record.score)+' / 10':'Chờ chấm'],['THỜI GIAN LÀM BÀI',Learnova.resultStore.durationText(record.elapsed)],['NGÀY NỘP',new Date(record.submittedAt).toLocaleString('vi-VN')]];
 ensure(146);const top=y;
 metrics.forEach(([label,value],index)=>{
   const x=M+(index%2)*(CW/2+6),boxTop=top-Math.floor(index/2)*66,bw=CW/2-6;
   page.drawRectangle({x,y:boxTop-58,width:bw,height:58,color:index===1?pale:rgb(1,1,1),borderColor:line,borderWidth:.7});
   page.drawText(label,{x:x+12,y:boxTop-18,font:regular,size:8,color:muted});
   wrap(value,bold,10.5,bw-24).slice(0,2).forEach((text,i)=>page.drawText(text,{x:x+12,y:boxTop-37-i*13,font:bold,size:10.5,color:ink}));
 });y=top-140;
 paragraph('Trạng thái: '+record.status+'   |   '+record.questions.length+' câu   |   Đã trả lời: '+record.questions.filter(q=>q.answerText!=='Chưa trả lời').length+'/'+record.questions.length,{size:9,tone:muted,gap:13});
 paragraph('NHẬN XÉT CỦA GIÁO VIÊN',{font:bold,size:10,tone:green,gap:4});
 paragraph(record.note,{size:10,leading:15,gap:14});
 if(record.passage){paragraph('NGỮ LIỆU ĐỌC HIỂU',{font:bold,size:10,tone:green,gap:4});paragraph(record.passage,{size:10,leading:15,gap:14});}
 record.questions.forEach((q,index)=>{
   const entries=[{text:q.prompt,font:bold,size:10.5}];
   if(q.options)q.options.forEach((option,i)=>entries.push({text:String.fromCharCode(65+i)+'. '+option,size:10}));
   entries.push({text:'Câu trả lời của bạn: '+q.answerText,size:10});
   entries.push({text:'Kết quả: '+q.verdict,size:9,tone:q.graded&&!q.correct?red:green});
   if(q.needsCorrection)entries.push({text:'Đáp án đúng / gợi ý trả lời: '+q.correctText,size:10,tone:green});
   if(q.graded){entries.push({text:'Giải thích: '+q.explanation,size:10});entries.push({text:'Nhận xét: '+q.comment,size:9,tone:muted});}
   else entries.push({text:'Điểm và lời giải chưa công bố. Bài đang chờ giáo viên chấm.',size:9,tone:muted});
   entries.forEach(entry=>{entry.font=entry.font||regular;entry.leading=entry.size===9?13:15;entry.lines=wrap(entry.text,entry.font,entry.size,CW-32);});
   const height=56+entries.reduce((sum,entry)=>sum+entry.lines.length*entry.leading+6,0);
   ensure(height);const top=y;
   page.drawRectangle({x:M,y:top-height,width:CW,height,color:rgb(1,1,1),borderColor:line,borderWidth:.7});
   page.drawRectangle({x:M,y:top-height,width:3,height,color:q.graded&&!q.correct?red:green});
   page.drawText('Câu '+(index+1)+' · '+q.label,{x:M+16,y:top-23,font:bold,size:10,color:green});
   const points=q.graded?fmt(q.points)+' / '+fmt(q.max)+' điểm':'Chờ chấm / '+fmt(q.max)+' điểm';
   page.drawText(points,{x:W-M-16-bold.widthOfTextAtSize(points,9),y:top-23,font:bold,size:9,color:green});
   let rowY=top-46;
   entries.forEach(entry=>{entry.lines.forEach(text=>{page.drawText(text,{x:M+16,y:rowY,font:entry.font,size:entry.size,color:entry.tone||ink});rowY-=entry.leading;});rowY-=6;});
   y=top-height-16;
 });
 if(record.source==='sample')paragraph('Nguồn: dữ liệu bài chấm mẫu của Learnova.',{size:8,tone:muted,gap:0});
 const pages=doc.getPages();pages.forEach((p,index)=>{
   p.drawLine({start:{x:M,y:36},end:{x:W-M,y:36},color:line,thickness:.7});
   const left=clean('Learnova · '+Learnova.studentProfile().name);p.drawText(left,{x:M,y:23,font:regular,size:8,color:muted});
   const right='Trang '+(index+1)+' / '+pages.length;p.drawText(right,{x:W-M-regular.widthOfTextAtSize(right,8),y:23,font:regular,size:8,color:muted});
 });
 return doc.save();
};
})();
