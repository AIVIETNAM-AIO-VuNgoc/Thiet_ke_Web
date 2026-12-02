class Component extends DCLogic {
state={exporting:false,error:'',filters:{from:'',to:'',subject:'',topic:''}};
changeFilter(key,value){
 const filters={...this.state.filters,[key]:value};
 if(key==='subject'&&!Learnova.analyticsData({subject:value}).topicOptions.some(item=>item.name===filters.topic))filters.topic='';
 this.setState({filters,error:''});
}
async exportPDF(){
 if(this.state.exporting)return;
 const data=Learnova.analyticsData(this.state.filters);
 if(data.filterError)return this.setState({error:data.filterError});
 this.setState({exporting:true,error:''});
 try{const bytes=await Learnova.exportAnalyticsPDF(data),url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})),link=document.createElement('a');link.href=url;link.download='Learnova-Phan-tich-hoc-tap.pdf';link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);}
 catch{this.setState({error:'Chưa xuất được PDF. Vui lòng kiểm tra việc tải font và thử lại.'});}
 finally{this.setState({exporting:false});}
}
renderVals(){
 const data=Learnova.analyticsData(this.state.filters);
 return{...data,exporting:this.state.exporting,exportDisabled:this.state.exporting||!!data.filterError,exportLabel:this.state.exporting?'Đang tạo PDF…':'Xuất báo cáo PDF',hasError:!!this.state.error,error:this.state.error,hasFilterError:!!data.filterError,
 onFrom:e=>this.changeFilter('from',e.target.value),onTo:e=>this.changeFilter('to',e.target.value),onSubject:e=>this.changeFilter('subject',e.target.value),onTopic:e=>this.changeFilter('topic',e.target.value),
 reset:()=>this.setState({filters:{from:'',to:'',subject:'',topic:''},error:''}),exportPDF:()=>this.exportPDF()};
}
}
Learnova.mount(Component,'page-template');
