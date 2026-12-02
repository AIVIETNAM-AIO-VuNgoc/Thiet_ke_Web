/* Luồng thông tin bài → làm bài có thời gian → xác nhận → đã nộp. */
class Component extends DCLogic {
item=Learnova.assignmentStore.get(new URLSearchParams(location.search).get('id')||'multiply');
state={view:'info',attempt:null,confirm:false,error:'',saved:false,now:Date.now()};
componentDidMount(){
 if(!this.item)return;
 try{const attempt=Learnova.assignmentStore.load(this.item.id);if(attempt){this.setState({attempt,view:attempt.status==='submitted'?'submitted':'working'});if(attempt.status==='working'&&!Learnova.assignmentStore.remaining(attempt))this.finish(true,attempt);}}catch{this.setState({view:'error',error:'Không đọc được bài làm đã lưu. Dữ liệu được giữ nguyên, vui lòng kiểm tra bộ nhớ trình duyệt.'});}
 this.timer=setInterval(()=>{if(this.state.view!=='working')return;if(!Learnova.assignmentStore.remaining(this.state.attempt))this.finish(true);else this.setState({now:Date.now()});},1000);
 this.keydown=e=>{if(!this.state.confirm)return;if(e.key==='Escape'){e.preventDefault();this.cancel();}if(e.key==='Tab'){const buttons=[...document.querySelectorAll('.exam-modal button')];if(!buttons.length)return;const first=buttons[0],last=buttons[buttons.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}};
 document.addEventListener('keydown',this.keydown);
}
componentWillUnmount(){clearInterval(this.timer);document.removeEventListener('keydown',this.keydown);}
start(){try{const attempt=Learnova.assignmentStore.begin(this.item);this.setState({attempt,view:attempt.status==='submitted'?'submitted':'working',error:'',now:Date.now()});if(attempt.status==='working'&&!Learnova.assignmentStore.remaining(attempt))this.finish(true,attempt);}catch{this.setState({error:'Chưa lưu được bài làm. Hãy cho phép trình duyệt lưu dữ liệu rồi thử lại.'});}}
persist(attempt){let error='';try{Learnova.assignmentStore.save(this.item.id,attempt);}catch{error='Chưa lưu được thay đổi. Đừng đóng trang; hãy kiểm tra bộ nhớ trình duyệt và thử lưu lại.';}this.setState({attempt,error,saved:!error});}
answer(value){if(this.state.attempt?.status!=='working')return;if(!Learnova.assignmentStore.remaining(this.state.attempt))return this.finish(true);const attempt=this.state.attempt;this.persist({...attempt,answers:{...attempt.answers,[attempt.current]:String(value).slice(0,500)}});}
go(index){if(!Learnova.assignmentStore.remaining(this.state.attempt))return this.finish(true);this.persist({...this.state.attempt,current:index});requestAnimationFrame(()=>document.querySelector('#exam-question-heading')?.focus());}
ask(){if(!Learnova.assignmentStore.remaining(this.state.attempt))return this.finish(true);this.setState({confirm:true});requestAnimationFrame(()=>document.querySelector('#exam-cancel')?.focus());}
cancel(){this.setState({confirm:false});requestAnimationFrame(()=>document.querySelector('#exam-submit')?.focus());}
finish(automatic=false,attempt=this.state.attempt){if(!attempt)return;try{const result=Learnova.assignmentStore.submit(this.item,attempt,automatic);this.setState({attempt:result,view:'submitted',confirm:false,error:''});requestAnimationFrame(()=>document.querySelector('#exam-success-title')?.focus());}catch{this.setState({error:'Chưa nộp được bài vì không lưu được dữ liệu. Câu trả lời vẫn còn trên trang. Hãy thử nộp lại.'});}}
renderVals(){
 const s=this.state,item=this.item;if(!item)return{fatal:true,error:'Bài tập không tồn tại. Vui lòng quay lại danh sách bài tập.',heading:'Không tìm thấy bài'};
 const store=Learnova.assignmentStore,attempt=s.attempt,total=item.questions.length,index=Math.max(0,Math.min(total-1,Number(attempt?.current)||0)),q=item.questions[index],answers=attempt?.answers||{};
 const has=i=>store.answered(item.questions[i],answers[i]);const answered=item.questions.filter((_,i)=>has(i)).length;const missing=item.questions.map((_,i)=>i+1).filter(n=>!has(n-1));
 const seconds=attempt?store.remaining(attempt,s.now):item.durationMinutes*60;
 const heading=s.view==='info'?'Thông tin bài':s.view==='submitted'?'Đã nộp bài':'Làm bài tập';
 document.title=heading+' · '+item.name+' · Learnova';
 return{heading,title:item.name,meta:item.cls+' · '+item.teacher,description:item.description,total,duration:item.durationMinutes,due:item.due,
 info:s.view==='info',working:s.view==='working',submitted:s.view==='submitted',fatal:s.view==='error',error:s.error,hasError:!!s.error,start:()=>this.start(),
 clock:String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0'),urgent:seconds<=60,answered,percent:Math.round(answered/total*100),saveLabel:s.saved?'Đã lưu trên trình duyệt':'Tự động lưu khi trả lời',
 number:index+1,kind:q.label,prompt:q.prompt,isChoice:!!q.options,isShort:q.type==='short',text:typeof answers[index]==='string'?answers[index]:'',onText:e=>this.answer(e.target.value),
 options:(q.options||[]).map((label,i)=>({label:String.fromCharCode(65+i)+'. '+label,on:answers[index]===String(i),css:'exam-option'+(answers[index]===String(i)?' is-selected':''),pick:()=>this.answer(i)})),
 prev:()=>this.go(Math.max(0,index-1)),next:()=>this.go(Math.min(total-1,index+1)),first:index===0,last:index===total-1,
 nav:item.questions.map((_,i)=>({label:i+1,css:'exam-number'+(has(i)?' is-answered':'')+(i===index?' is-current':''),current:i===index?'step':null,aria:'Câu '+(i+1)+(has(i)?', đã trả lời':', chưa trả lời'),go:()=>this.go(i)})),
 left:missing.length,hasMissing:!!missing.length,missingList:missing.join(', '),ask:()=>this.ask(),confirm:s.confirm,cancel:()=>this.cancel(),submit:()=>this.finish(),retry:()=>this.finish(true),expired:s.view==='working'&&seconds===0,
 confirmTitle:missing.length?'Còn '+missing.length+' câu chưa trả lời':'Bạn chắc chắn muốn nộp bài?',confirmText:missing.length?'Câu chưa làm: '+missing.join(', ')+'. Bạn vẫn muốn nộp bài?':'Bạn đã trả lời đủ '+total+' câu. Hãy kiểm tra lại trước khi xác nhận.',
 submittedAt:attempt?.submittedAt?new Date(attempt.submittedAt).toLocaleString('vi-VN'):'',automatic:!!attempt?.automatic,
 };
}
}
Learnova.mount(Component,'page-template');
