/* Logic của trang: Hệ thống giao diện */
class Component extends DCLogic {
renderVals() {
const colors = [['#286B4E','Thương hiệu, nút chính'],['#E3EEE4','Nền phụ, tích cực'],['#F2EDDF','Nền tổng thể'],['#FCFAF4','Nền thẻ'],['#E9E2CF','Thành phần phụ, menu'],['#E9C58A','Điểm nhấn, chậu cây'],['#26372E','Chữ chính']].map(([hex,use]) => ({ hex, use }));
const stages = [[1,'Hạt giống','Giai đoạn 1'],[2,'Mầm non','Giai đoạn 2'],[3,'Cây non','Giai đoạn 3'],[4,'Trưởng thành','Giai đoạn 4'],[5,'Nở hoa','Giai đoạn cuối, mở trang trí']].map(([n,name,range], i) => ({ n, name, range, size: 150, hello: ['Chào bạn! Chúng mình cùng bắt đầu hành trình học tập nhé!','Mình đã có những chiếc lá đầu tiên rồi! Cùng học thêm nhé!','Chúng mình đang lớn lên từng ngày đấy!','Bạn học chăm chỉ quá! Mình ngày càng xanh tốt rồi!','Hoa đã nở rùi! Tặng bạn bông vì sự nỗ lực to bự nhe!'][i] }));
const states = [['good','Khỏe mạnh','Tuyệt vời! Mình đang phát triển rất tốt!'],['care','Cần chăm sóc','Bạn ơi, chúng mình cùng hoàn thành bài tập tiếp theo nhé!'],['thirsty','Đang khát nước','Mình đang khát nước rồi! Bạn hoàn thành một bài tập nhé, mình sẽ được tưới nước!'],['wilt','Đang héo','Bạn ơi, mình sắp héo rồi! 🌱 Hãy giúp mình bằng cách hoàn thành một bài tập nhé. Mình tin chúng mình sẽ cùng xanh tốt trở lại!']].map(([tone,label,text]) => ({ tone, label, text, none: '' }));
return { colors, stages, states, four: 4, small: 130, big: 180, n1: 1, n2: 2, n3: 3, n4: 4, n5: 5, plays: (this.state && this.state.plays) || 0, replay: () => this.setState({ plays: ((this.state && this.state.plays) || 0) + 1 }) };
}
}

Learnova.mount(Component, 'page-template');
