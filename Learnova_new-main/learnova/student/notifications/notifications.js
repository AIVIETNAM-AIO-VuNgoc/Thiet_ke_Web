/* Thông báo dùng cùng nguồn và trạng thái đọc với chuông trên topbar. */
class Component extends DCLogic {
state={type:'Tất cả',message:''};
renderVals(){const all=Learnova.notifications.all(),s=this.state;
const respond=(n,accept)=>{try{Learnova.enrollment().respondToInvitation(n.invitationId,accept);Learnova.notifications.mark(n.id);this.setState({message:accept?'Đã tham gia lớp. Em có thể xem lớp trong mục Lớp học.':'Đã từ chối lời mời.'});}catch(e){this.setState({message:e.message});}};
const list=all.filter(n=>s.type==='Tất cả'||n.type===s.type).map(n=>({...n,flag:n.read?'':'· Chưa đọc',bg:n.read?'#fcf9f2':'#e4efe5',border:n.read?'#e6dfcc':'#b9d3bf',read:()=>Learnova.notifications.mark(n.id),accept:()=>respond(n,true),decline:()=>respond(n,false)}));
return{message:s.message,list,empty:!list.length,unread:all.filter(n=>!n.read).length,readAll:()=>Learnova.notifications.markAll(),chips:['Tất cả',...new Set(all.map(n=>n.type))].map(label=>({label,on:label===s.type,bg:label===s.type?'#2d6a4a':'#fcf9f2',fg:label===s.type?'#ffffff':'#1f2a24',pick:()=>this.setState({type:label})}))};}
}
Learnova.mount(Component,'page-template');
