class Component extends DCLogic {
id=new URLSearchParams(location.search).get('id')||'multiply-six';
state={exporting:false,error:''};
componentDidMount(){if(Learnova.resultStore.get(this.id)){try{sessionStorage.setItem('learnova.lastReview',this.id);}catch{}Learnova.refresh();}}
async exportPDF(){
 if(this.state.exporting)return;
 this.setState({exporting:true,error:''});
 try{const record=Learnova.resultStore.get(this.id),bytes=await Learnova.exportReviewPDF(record);const blob=new Blob([bytes],{type:'application/pdf'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`Learnova-Bai-lam-${record.id}.pdf`;link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);}
 catch{this.setState({error:'Chưa xuất được PDF. Vui lòng kiểm tra việc tải font và thử lại.'});}
 finally{this.setState({exporting:false});}
}
renderVals(){
 const r=Learnova.resultStore.get(this.id);if(!r)return{missing:true};
 document.title=r.name+' · Bài làm chi tiết · Learnova';
 const fmt=Learnova.resultStore.scoreText;
 return{ready:true,title:r.name,teacher:r.teacher,student:Learnova.studentProfile().name,status:r.status,cls:r.cls,duration:Learnova.resultStore.durationText(r.elapsed),submittedAt:new Date(r.submittedAt).toLocaleString('vi-VN'),score:r.graded?fmt(r.score)+' / 10':'Chờ chấm',note:r.note,total:r.questions.length,answered:r.questions.filter(q=>q.answerText!=='Chưa trả lời').length,sourceLabel:r.source==='sample'?'Bài chấm mẫu':'Bài đã nộp trên trình duyệt',hasPassage:!!r.passage,passage:r.passage,
 questions:r.questions.map((q,index)=>({...q,number:index+1,pending:!q.graded,isChoice:!!q.options,scoreLabel:q.graded?fmt(q.points)+' / '+fmt(q.max)+' điểm':'Chờ chấm · '+fmt(q.max)+' điểm',answerCss:'review-answer'+(!q.graded?'':q.correct?' is-correct':' is-incorrect'),options:(q.options||[]).map((label,i)=>{const chosen=q.answer===String(i),correct=q.graded&&q.right===String(i);return{label:String.fromCharCode(65+i)+'. '+label,css:'review-option'+(correct?' is-correct':chosen&&q.graded?' is-incorrect':chosen?' is-selected':''),note:chosen&&correct?'Đã chọn · Đúng':correct?'Đáp án đúng':chosen?'Đã chọn':''};})})),
 exporting:this.state.exporting,exportLabel:this.state.exporting?'Đang tạo PDF…':'↓ Xuất PDF',hasError:!!this.state.error,error:this.state.error,exportPDF:()=>this.exportPDF()};
}
}
Learnova.mount(Component,'page-template');
