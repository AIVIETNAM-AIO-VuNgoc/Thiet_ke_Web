/* Thành phần dùng chung: Menu học sinh */
(function () {
class Component extends DCLogic {
renderVals() {
const on = this.props.active ?? 'home';
const list = [['home','Tổng quan','Main',''],['classes','Lớp học của tôi','Classes',''],['tasks','Bài tập','Assignments','4'],['results','Kết quả học tập','Results',''],['analytics','Phân tích học tập','Analytics',''],['notify','Thông báo','Notifications','3'],['profile','Cá nhân & cài đặt','Profile','']];
return { items: list.map(([id,label,f,count]) => ({ label, count, href: Learnova.pageUrl(f), bg: id===on ? '#286B4E' : 'transparent', fg: id===on ? '#FCFAF4' : '#26372E' })) };
}
}

Learnova.register('Sidebar', `<nav class="c-sidebar-3" aria-label="Menu chính">
<div class="c-sidebar-4">
<img class="c-sidebar-logo" src="../../assets/logo.png" alt="Learnova – Learn. Track. Grow" draggable="false">
</div>
<template data-each="items" data-as="it">
<a href="{{it.href}}" style="display: flex; align-items: center; justify-content: space-between; min-height: 44px; padding: 0 14px; border-radius: 10px; text-decoration: none; font-size: 15px; font-weight: 500; background: {{it.bg}}; color: {{it.fg}}"><span>{{it.label}}</span><span class="c-sidebar-7">{{it.count}}</span></a>
</template>
<p class="c-sidebar-8">Mỗi bài học là một hạt giống. Mỗi nỗ lực là một lần tưới nước.</p>
</nav>`, Component);
})();
