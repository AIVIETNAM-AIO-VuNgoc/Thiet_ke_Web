(function(){
const format=value=>value.toLocaleString('vi-VN',{minimumFractionDigits:1,maximumFractionDigits:1});
function topic(name,ok,n){
 const enough=n>=8,pct=enough?Math.round(ok/n*100):0,good=pct>=70;
 return{name,ok,n,count:enough?`(${ok}/${n})`:`(${n} câu)`,pct,enough,label:!enough?'Chưa đủ dữ liệu':pct>=80?'Làm tốt':pct>=70?'Khá':pct>=60?'Cần luyện tập thêm':'Cần cải thiện',fg:!enough?'#55655B':good?'#235540':'#8a6741',bar:!enough?'#C9BF9F':good?'#2d6a4a':'#b49a72'};
}
Learnova.analyticsData=function(){
 const rows=Learnova.resultStore.list(),graded=rows.filter(row=>row.graded),total=Learnova.assignmentStore.list().length;
 const subjects=['Tiếng Anh','Toán','Tiếng Việt','Khoa học'].map(name=>{const selected=graded.filter(row=>row.subject===name),value=selected.length?Math.round(selected.reduce((sum,row)=>sum+row.score,0)/selected.length*10)/10:null;return{name,count:selected.length,value,hasData:value!==null,valueText:value===null?'Chưa đủ dữ liệu':format(value),width:value===null?'0%':value*10+'%'};});
 const buckets=new Map();
 graded.forEach(row=>{const date=new Date(row.submittedAt);date.setHours(0,0,0,0);date.setDate(date.getDate()-((date.getDay()+6)%7));const key=date.getTime();if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(row.score);});
 const weeks=[...buckets].sort((a,b)=>a[0]-b[0]).map(([date,values])=>{const start=new Date(date),end=new Date(date);end.setDate(end.getDate()+6);const label=String(start.getDate()).padStart(2,'0')+'–'+String(end.getDate()).padStart(2,'0')+'/'+String(end.getMonth()+1).padStart(2,'0');const value=Math.round(values.reduce((a,b)=>a+b,0)/values.length*10)/10;return{label,value,valueText:format(value),count:values.length};});
 const axisMin=weeks.length?Math.min(6,Math.floor(Math.min(...weeks.map(w=>w.value)))):0;
 weeks.forEach((week,index)=>{week.x=weeks.length===1?215:75+280*index/(weeks.length-1);week.y=160-(week.value-axisMin)/(10-axisMin)*140;week.labelX=week.x-30;week.valueX=week.x-11;week.valueY=week.y-12;});
 const difference=weeks.length>1?Math.round((weeks[weeks.length-1].value-weeks[0].value)*10)/10:0;
 const dates=graded.map(row=>row.submittedAt),period=dates.length?new Date(Math.min(...dates)).toLocaleDateString('vi-VN')+' – '+new Date(Math.max(...dates)).toLocaleDateString('vi-VN'):'Chưa có bài đã chấm';
 return{profile:Learnova.studentProfile(),classes:[...new Set(Learnova.assignmentStore.list().map(item=>item.cls))],period,subjects,weeks,axisMin,axisMid:(10+axisMin)/2,points:weeks.map(w=>w.x+','+w.y).join(' '),chartLabel:'Điểm trung bình theo tuần: '+weeks.map(w=>w.valueText).join('; '),trend:weeks.length<2?'Cần thêm dữ liệu để so sánh theo tuần.':difference===0?'Điểm trung bình ổn định so với tuần đầu.':`Tuần gần nhất ${difference>0?'cao hơn':'thấp hơn'} tuần đầu ${format(Math.abs(difference))} điểm.`,weekCount:weeks.length,
 average:graded.length?format(graded.reduce((sum,row)=>sum+row.score,0)/graded.length):'—',completed:rows.length,total,completion:Math.round(rows.length/total*100),gradedCount:graded.length,pending:rows.length-graded.length,
 groups:[{title:'Toán',items:[topic('Phép cộng',18,20),topic('Phép trừ',15,20),topic('Phép nhân',11,18),topic('Giải toán có lời văn',5,10),topic('Phép chia',2,3)]},{title:'Tiếng Việt',items:[topic('Đọc hiểu',17,20),topic('Chính tả',11,15),topic('Viết đoạn văn',0,0)]}],
 insights:[{css:'p-26',title:'Điểm mạnh',lines:['Phép cộng: đúng 18/20 câu.','Đọc hiểu: đúng 17/20 câu.']},{css:'p-28',title:'Cần cải thiện',lines:['Toán có lời văn: sai 5/10 câu.','Phép nhân: sai 7/18 câu.']},{css:'p-29',title:'Mục tiêu tuần 30/11 – 06/12',lines:['1. Ôn bảng nhân 6 và 7, đạt đúng ít nhất 7/10 câu.','2. Luyện 5 bài toán có lời văn, đúng ít nhất 3 bài.','3. Xem lại nhận xét bài tuần 11: viết lời giải trước phép tính.']}],
 };
};
})();
