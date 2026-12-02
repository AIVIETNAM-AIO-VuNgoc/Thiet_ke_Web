class Component extends DCLogic {
  state={message:'',joined:false};
  renderVals(){
    const enrollment=Learnova.enrollment(), params=new URLSearchParams(location.search), token=params.get('token');
    try {
      const info=token ? enrollment.sharedClass(token) : enrollment.joinedClasses().find(c=>c.id===params.get('classId'));
      if(!info)throw new Error('Không tìm thấy lớp đã tham gia.');
      const member=enrollment.joinedClasses().some(c=>c.id===(info.classId || info.id));
      if(member)try{sessionStorage.removeItem('learnova.pendingJoin');}catch{}
      return {name:info.name,details:`Mã lớp: ${info.code}. Giáo viên: ${info.teacherName || info.teacher || 'Giáo viên'}.`,message:this.state.message || (member?'Em đã tham gia lớp này.':'Xác nhận để tham gia lớp học.'),canJoin:!!token&&!member,join:()=>{
        try{enrollment.joinSharedClass(token);try{sessionStorage.removeItem('learnova.pendingJoin');}catch{}this.setState({joined:true,message:'Tham gia lớp thành công!'});}
        catch(error){this.setState({message:error.message});}
      }};
    }catch(error){try{sessionStorage.removeItem('learnova.pendingJoin');}catch{}return {name:'Không thể tham gia lớp',message:error.message,canJoin:false};}
  }
}
Learnova.mount(Component,'page-template');
