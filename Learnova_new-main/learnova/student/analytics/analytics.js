class Component extends DCLogic {
state={exporting:false,error:''};
async exportPDF(){
 if(this.state.exporting)return;
 this.setState({exporting:true,error:''});
 try{const data=Learnova.analyticsData(),bytes=await Learnova.exportAnalyticsPDF(data),url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})),link=document.createElement('a');link.href=url;link.download='Learnova-Phan-tich-hoc-tap.pdf';link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);}
 catch{this.setState({error:'Chưa xuất được PDF. Vui lòng kiểm tra việc tải font và thử lại.'});}
 finally{this.setState({exporting:false});}
}
renderVals(){return{...Learnova.analyticsData(),exporting:this.state.exporting,exportLabel:this.state.exporting?'Đang tạo PDF…':'↓ Xuất báo cáo PDF',hasError:!!this.state.error,error:this.state.error,exportPDF:()=>this.exportPDF()};}
}
Learnova.mount(Component,'page-template');
