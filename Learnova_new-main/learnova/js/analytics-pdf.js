/* Báo cáo A4: thông tin học sinh và ba nhóm biểu đồ vector, không chụp màn hình. */
(function(){
const root=new URL('../',document.currentScript.src);let assets;
async function resources(){return assets||(assets=Promise.all(['assets/fonts/Inter-PDF-Regular.ttf','assets/fonts/Inter-PDF-Bold.ttf','assets/logo.png'].map(async path=>{const response=await fetch(new URL(path,root));if(!response.ok)throw Error('Không tải được tài nguyên PDF');return response.arrayBuffer();})).catch(error=>{assets=null;throw error;}));}
Learnova.exportAnalyticsPDF=async function(data){
 const {PDFDocument,rgb}=PDFLib,doc=await PDFDocument.create();doc.registerFontkit(fontkit);
 const [normalBytes,boldBytes,logoBytes]=await resources(),normal=await doc.embedFont(normalBytes),bold=await doc.embedFont(boldBytes),logo=await doc.embedPng(logoBytes);
 const color=hex=>rgb(parseInt(hex.slice(1,3),16)/255,parseInt(hex.slice(3,5),16)/255,parseInt(hex.slice(5,7),16)/255);
 const green=color('#235540'),ink=color('#26372e'),muted=color('#657167'),line=color('#dce2d6'),pale=color('#eff5ee'),amber=color('#b49a72');
 const W=595.28,H=841.89,M=44,CW=W-M*2;let page,y;
 const supported=new Set(normal.getCharacterSet()),clean=text=>Array.from(String(text??'').normalize('NFC')).map(char=>char==='\n'||supported.has(char.codePointAt(0))?char:'?').join('');
 function wrap(text,font,size,width){const lines=[];for(const paragraph of clean(text).split('\n')){let row='';for(const word of paragraph.split(/\s+/).filter(Boolean)){if(font.widthOfTextAtSize(word,size)>width){if(row){lines.push(row);row='';}for(const char of word){if(font.widthOfTextAtSize(row+char,size)>width){lines.push(row);row='';}row+=char;}}else if(row&&font.widthOfTextAtSize(row+' '+word,size)>width){lines.push(row);row=word;}else row+=(row?' ':'')+word;}lines.push(row);}return lines;}
 function draw(text,x,at,size=10,font=normal,tone=ink){page.drawText(clean(text),{x,y:at,size,font,color:tone});}
 function newPage(){page=doc.addPage([W,H]);const scale=Math.min(110/logo.width,32/logo.height);page.drawImage(logo,{x:M,y:H-59,width:logo.width*scale,height:logo.height*scale});const label='BÁO CÁO HỌC TẬP';draw(label,W-M-bold.widthOfTextAtSize(label,9),H-43,9,bold,green);page.drawLine({start:{x:M,y:H-70},end:{x:W-M,y:H-70},color:line,thickness:.7});y=H-96;}
 function paragraph(text,{size=10,font=normal,tone=ink,leading=14,gap=8,width=CW,x=M}={}){for(const row of wrap(text,font,size,width)){if(y-leading<50)newPage();draw(row,x,y,size,font,tone);y-=leading;}y-=gap;}
 function chartFrame(title,height){if(y-height<54)newPage();const top=y;page.drawRectangle({x:M,y:top-height,width:CW,height,color:rgb(1,1,1),borderColor:line,borderWidth:.7});draw(title,M+14,top-23,11,bold,green);return top;}
 newPage();doc.setTitle('Phân tích học tập - '+data.profile.name);doc.setAuthor('Learnova');doc.setSubject('Thông tin học sinh, biểu đồ và định hướng học tập');
 paragraph('PHÂN TÍCH CHUYÊN SÂU',{size:18,font:bold,tone:green,leading:24,gap:7});
 if(data.scopeLabel)paragraph('Bộ lọc: '+data.scopeLabel,{size:9,tone:muted,leading:13,gap:7});
 paragraph('Dữ liệu bài đã chấm: '+data.period,{size:9,tone:muted,gap:10});
 const studentLines=[{text:'Học sinh: '+data.profile.name,font:bold},{text:'Tài khoản: '+(data.profile.user||'minhanh.3a')+'   |   Email: '+(data.profile.email||'Chưa cập nhật')},{text:'Lớp tham gia: '+data.classes.join(' · ')},{text:'Ngày xuất báo cáo: '+new Date().toLocaleDateString('vi-VN')}];
 const studentHeight=22+studentLines.reduce((sum,item)=>sum+wrap(item.text,item.font||normal,10,CW-28).length*15+4,0),studentTop=y;
 page.drawRectangle({x:M,y:y-studentHeight,width:CW,height:studentHeight,color:pale,borderColor:line,borderWidth:.7});y-=18;
 studentLines.forEach(item=>paragraph(item.text,{font:item.font||normal,size:10,width:CW-28,x:M+14,leading:15,gap:4}));y=studentTop-studentHeight-14;
 const metrics=[['ĐIỂM TRUNG BÌNH',data.average],['BÀI ĐÃ CHẤM',String(data.gradedCount)],['HOÀN THÀNH',data.completed+'/'+data.total+' ('+data.completion+'%)']];
 const mw=(CW-20)/3,mt=y;metrics.forEach(([label,value],index)=>{const x=M+index*(mw+10);page.drawRectangle({x,y:mt-53,width:mw,height:53,color:rgb(1,1,1),borderColor:line,borderWidth:.7});draw(label,x+12,mt-16,8,normal,muted);draw(value,x+12,mt-38,15,bold,green);});y=mt-67;
 const avgHeight=Math.max(76,49+data.subjects.length*27),avgTop=chartFrame('ĐIỂM TRUNG BÌNH THEO MÔN',avgHeight),barX=M+124,barW=CW-202;
 data.subjects.forEach((subject,index)=>{const at=avgTop-51-index*27;draw(subject.name,M+14,at,10);page.drawRectangle({x:barX,y:at-1,width:barW,height:9,color:pale});if(subject.hasData)page.drawRectangle({x:barX,y:at-1,width:barW*subject.value/10,height:9,color:green});draw(subject.hasData?subject.valueText+' ('+subject.count+' bài)':'Chưa đủ dữ liệu',barX+barW+8,at,subject.hasData?9:7.5,normal,subject.hasData?ink:muted);});y=avgTop-avgHeight-14;
 const trendTop=chartFrame('XU HƯỚNG ĐIỂM THEO TUẦN',169),plotLeft=M+38,plotRight=W-M-24,plotTop=trendTop-47,plotBottom=trendTop-130;
 for(const tick of [data.axisMin,(data.axisMin+10)/2,10]){const at=plotBottom+(tick-data.axisMin)/(10-data.axisMin)*(plotTop-plotBottom);page.drawLine({start:{x:plotLeft,y:at},end:{x:plotRight,y:at},color:line,thickness:.5});draw(String(tick),M+14,at-3,8,normal,muted);}
 const points=data.weeks.map((week,index)=>({x:data.weeks.length===1?(plotLeft+plotRight)/2:plotLeft+26+(plotRight-plotLeft-52)*index/(data.weeks.length-1),y:plotBottom+(week.value-data.axisMin)/(10-data.axisMin)*(plotTop-plotBottom),week}));
 points.forEach((point,index)=>{if(index)page.drawLine({start:points[index-1],end:point,color:green,thickness:2});page.drawCircle({x:point.x,y:point.y,size:3,color:green});draw(point.week.valueText,point.x-10,point.y+9,9,bold);const width=normal.widthOfTextAtSize(point.week.label,8);draw(point.week.label,point.x-width/2,plotBottom-16,8,normal,muted);});
 if(!points.length)draw('Chưa có bài đã chấm trong phạm vi đã chọn.',plotLeft,plotTop-30,10,normal,muted);
 y=trendTop-181;paragraph(data.trend,{size:9,tone:muted,leading:13,gap:2});paragraph('Trục điểm bắt đầu từ '+data.axisMin+'. Số bài mỗi tuần còn ít; kết quả dùng để tham khảo tiến bộ.',{size:8,tone:muted,leading:12,gap:0});
 newPage();paragraph('THEO CHỦ ĐỀ VÀ DẠNG BÀI',{size:16,font:bold,tone:green,leading:23,gap:6});paragraph('Tỷ lệ câu đạt đủ điểm trong các bài đã chấm: từ 80% làm tốt; 70–79% khá; 60–69% cần luyện thêm; dưới 60% cần cải thiện. Dưới 8 câu: chưa đánh giá.',{size:9,tone:muted,leading:13,gap:12});
 if(!data.groups.length)paragraph('Không có chủ đề phù hợp với bộ lọc.',{size:10,tone:muted});
 data.groups.forEach(group=>{if(y<115)newPage();paragraph(group.title.toUpperCase(),{font:bold,size:11,tone:green,leading:16,gap:7});group.items.forEach(item=>{if(y<80)newPage();const at=y;draw(item.name+' '+item.count,M,at,9);page.drawRectangle({x:M+217,y:at-1,width:192,height:8,color:pale});if(item.enough)page.drawRectangle({x:M+217,y:at-1,width:192*item.pct/100,height:8,color:item.pct>=70?green:amber});draw(item.enough?item.pct+'%':'Chưa đủ dữ liệu',M+420,at,8,normal,item.enough?ink:muted);y-=27;});y-=7;});
 data.insights.forEach((insight,index)=>{const body=insight.lines.flatMap(text=>wrap(text,normal,9.5,CW-28)),height=43+body.length*14;if(y-height<54)newPage();const top=y;page.drawRectangle({x:M,y:top-height,width:CW,height,color:rgb(1,1,1),borderColor:line,borderWidth:.7});page.drawRectangle({x:M,y:top-height,width:3,height,color:index===1?amber:green});draw(insight.title.toUpperCase(),M+14,top-20,10,bold,green);body.forEach((text,i)=>draw(text,M+14,top-39-i*14,9.5));y=top-height-12;});
 paragraph('Nguồn: dữ liệu bài chấm và luyện tập mẫu đang hiển thị trên Learnova.',{size:8,tone:muted,leading:12,gap:0});
 const pages=doc.getPages();pages.forEach((p,index)=>{p.drawLine({start:{x:M,y:36},end:{x:W-M,y:36},color:line,thickness:.7});p.drawText(clean('Learnova · '+data.profile.name),{x:M,y:23,font:normal,size:8,color:muted});const label='Trang '+(index+1)+' / '+pages.length;p.drawText(label,{x:W-M-normal.widthOfTextAtSize(label,8),y:23,font:normal,size:8,color:muted});});
 return doc.save();
};
})();
