/* Thành phần dùng chung: Bong bóng thoại của cây */
(function () {
class Component extends DCLogic {
renderVals() {
const t = { good: ['#E3EEE4','#9DBFA6'], care: ['#FBF3D5','#DDC675'], thirsty: ['#E2F0F6','#93C1D8'], wilt: ['#FBE7DA','#E0A98A'] }[this.props.tone ?? 'good'] ?? ['#E3EEE4','#9DBFA6'];
const action = this.props.action ?? '';
return { text: this.props.text ?? 'Chúng mình đang lớn lên từng ngày đấy!', action, hasAction: action !== '', href: this.props.href ?? '../class-detail/class-detail.html', bg: t[0], border: t[1] };
}
}

Learnova.register('Bubble', `<div role="status" style="font-family: 'Be Vietnam Pro', sans-serif; color: #26372E; box-sizing: border-box; width: 100%; padding: 14px 16px; border-radius: 18px; background: {{bg}}; border: 2px solid {{border}}; font-size: 14px; line-height: 1.6">
<div>{{text}}</div>
<template data-if="hasAction"><a class="c-bubble-38" href="{{href}}">{{action}}</a></template>
</div>`, Component);
})();
