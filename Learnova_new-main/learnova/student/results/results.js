/* Bảng điểm dùng chung dữ liệu với trang chi tiết bài làm. */
class Component extends DCLogic {
state={q:'',cls:'',status:'',sort:'newest'};
renderVals(){
 const s=this.state,all=Learnova.resultStore.list(),graded=all.filter(r=>r.graded),normalize=v=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
 const rows=all.filter(r=>normalize(r.name).includes(normalize(s.q.trim()))&&(!s.cls||r.cls===s.cls)&&(!s.status||(s.status==='graded'?r.graded:!r.graded))).sort((a,b)=>s.sort==='score'?(b.score??-1)-(a.score??-1)||b.submittedAt-a.submittedAt:b.submittedAt-a.submittedAt).map(r=>({...r,date:new Date(r.submittedAt).toLocaleDateString('vi-VN')+(r.late?' (muộn)':''),score:Learnova.resultStore.scoreText(r.score),href:'../result-detail/result-detail.html?id='+encodeURIComponent(r.id)}));
 const average=graded.length?graded.reduce((sum,r)=>sum+r.score,0)/graded.length:null,total=Learnova.assignmentStore.list().length,onTime=all.filter(r=>!r.late).length;
 return{rows,empty:!rows.length,q:s.q,cls:s.cls,status:s.status,sort:s.sort,count:rows.length,average:average===null?'—':average.toLocaleString('vi-VN',{maximumFractionDigits:1}),gradedCount:graded.length,completed:all.length,pending:all.length-graded.length,completion:Math.round(all.length/total*100)+'%',total,onTimeRate:all.length?Math.round(onTime/all.length*100)+'%':'—',onTime,
 onQ:e=>this.setState({q:e.target.value}),onCls:e=>this.setState({cls:e.target.value}),onStatus:e=>this.setState({status:e.target.value}),onSort:e=>this.setState({sort:e.target.value}),reset:()=>this.setState({q:'',cls:'',status:'',sort:'newest'})};
}
}
Learnova.mount(Component,'page-template');
