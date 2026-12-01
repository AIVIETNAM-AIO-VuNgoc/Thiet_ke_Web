/* Thông báo dùng cùng nguồn và trạng thái đọc với chuông trên topbar. */
class Component extends DCLogic {
state={type:'Tất cả'};
renderVals(){const all=Learnova.notifications.all(),s=this.state;
const list=all.filter(n=>s.type==='Tất cả'||n.type===s.type).map(n=>({...n,flag:n.read?'':'· Chưa đọc',bg:n.read?'#fcf9f2':'#e4efe5',border:n.read?'#e6dfcc':'#b9d3bf',read:()=>Learnova.notifications.mark(n.id)}));
return{list,empty:!list.length,unread:all.filter(n=>!n.read).length,readAll:()=>Learnova.notifications.markAll(),chips:['Tất cả',...new Set(all.map(n=>n.type))].map(label=>({label,on:label===s.type,bg:label===s.type?'#2d6a4a':'#fcf9f2',fg:label===s.type?'#ffffff':'#1f2a24',pick:()=>this.setState({type:label})}))};}
}
Learnova.mount(Component,'page-template');
