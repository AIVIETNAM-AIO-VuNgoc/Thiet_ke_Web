/* Logic của trang: Bài tập của tôi */
class Component extends DCLogic {
state = { q: '', cls: '', subject: '', st: '', phase: 'active' };
componentDidMount() { if(new URLSearchParams(location.search).get('phase')==='past')this.setState({phase:'past'}); try { const m = decodeURIComponent(window.location.hash || '').match(/lop=([^&]+)/); if (m) this.setState({ cls: m[1] }); } catch (e) {} }
renderVals() {
const s = this.state;
const col={'Đang làm':['#F7E7C8','#704708'],'Chưa làm':['#E9E2CF','#26372E'],'Đã chấm':['#E3EEE4','#1F573F'],'Chờ chấm':['#F7E7C8','#704708'],'Quá hạn':['#F6E1D6','#8A3A20']};
const allItems=Learnova.assignmentStore.list().map(item=>{const status=item.status;return {...item,bg:col[status][0],fg:col[status][1],
cta:item.hasSubmission?'Xem bài nộp':status==='Đã chấm'?'Xem kết quả':status==='Chờ chấm'?'Xem bài nộp':status==='Đang làm'?'Làm tiếp':status==='Quá hạn'?'Nộp muộn':'Bắt đầu làm',
href:item.hasSubmission||!['Đã chấm','Chờ chấm'].includes(status)?'../do-assignment/do-assignment.html?id='+encodeURIComponent(item.id):'../results/results.html',btnBg:status==='Đang làm'?'#286B4E':'#FCFAF4',btnFg:status==='Đang làm'?'#FCFAF4':'#1F573F'};});
const done = a => ['Đã chấm','Chờ chấm','Quá hạn'].includes(a.status);
const priority={'Đang làm':0,'Chưa làm':1,'Đã chấm':0,'Chờ chấm':1,'Quá hạn':2};
const items=allItems.filter(a=>(s.phase==='past'?done(a):!done(a))&&a.name.toLowerCase().includes(s.q.trim().toLowerCase())&&(!s.cls||a.cls===s.cls)&&(!s.subject||a.subject===s.subject)&&(!s.st||a.status===s.st)).sort((a,b)=>priority[a.status]-priority[b.status]||a.key-b.key);
const phases=[['active','Đang diễn ra'],['past','Đã diễn ra']];
const pick=phase=>this.setState({phase,st:''});
const tabs=phases.map(([phase,title],index)=>({title,id:'assignment-tab-'+phase,active:s.phase===phase,tabIndex:s.phase===phase?'0':'-1',css:'assignment-tab'+(s.phase===phase?' is-active':''),count:allItems.filter(a=>phase==='past'?done(a):!done(a)).length,pick:()=>pick(phase),keydown:e=>{
 const next={ArrowRight:(index+1)%2,ArrowLeft:(index+1)%2,Home:0,End:1}[e.key];
 if(next===undefined)return;e.preventDefault();pick(phases[next][0]);requestAnimationFrame(()=>document.getElementById('assignment-tab-'+phases[next][0])?.focus());
}}));
return {q:s.q,cls:s.cls,subject:s.subject,st:s.st,tabs,items,empty:!items.length,activeTab:'assignment-tab-'+s.phase,
statuses:s.phase==='past'?['Đã chấm','Chờ chấm','Quá hạn']:['Đang làm','Chưa làm'],
onQ:e=>this.setState({q:e.target.value}),onCls:e=>this.setState({cls:e.target.value}),onSubject:e=>this.setState({subject:e.target.value}),onSt:e=>this.setState({st:e.target.value})};
}
}

Learnova.mount(Component, 'page-template');
