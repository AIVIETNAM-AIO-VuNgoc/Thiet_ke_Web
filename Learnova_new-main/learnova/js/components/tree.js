/* Thành phần dùng chung: Nhân vật cây Learnova */
(function () {
// Nhân vật tách từ bộ tham chiếu: hướng dương, cây xanh lá, sen đá.
var ART = {
xanh: ['../../assets/trees/xanh1.png', '../../assets/trees/xanh2.png', '../../assets/trees/xanh3.png', '../../assets/trees/xanh4.png', '../../assets/trees/xanh5.png'],
duong: ['../../assets/trees/duong1.png', '../../assets/trees/duong2.png', '../../assets/trees/duong3.png', '../../assets/trees/duong4.png', '../../assets/trees/duong5.png'],
sen: ['../../assets/trees/sen1.png', '../../assets/trees/sen2.png', '../../assets/trees/sen3.png', '../../assets/trees/sen4.png', '../../assets/trees/sen5.png']
};
var STATE_ART = { care: '../../assets/trees/st_care.png', thirsty: '../../assets/trees/st_thirsty.png', wilt: '../../assets/trees/st_wilt.png' };
var SPECIES = { toan: 'duong', viet: 'sen', anh: 'xanh', khoahoc: 'xanh' };
class Component extends DCLogic {
state = { beat: 0, hop: -1, fx: -1 };
componentDidMount() {
this.calm = typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (this.calm) return;
this.idle = setInterval(() => this.setState({ beat: 1 - this.state.beat }), 1700);
if (Number(this.props.wave) > 0) this.react();
}
componentDidUpdate(prev) { if (!this.calm && (this.props.wave !== prev.wave || this.props.effect !== prev.effect) && Number(this.props.wave) > 0) this.react(); }
componentWillUnmount() { clearInterval(this.idle); clearInterval(this.hopTimer); clearInterval(this.fxTimer); }
react() { this.greetNow(); if (this.props.effect && this.props.effect !== 'none') this.playEffect(); }
greetNow() {
if (this.calm) return;
clearInterval(this.hopTimer); let i = 0; this.setState({ hop: 0 });
this.hopTimer = setInterval(() => { i += 1; if (i >= 6) { clearInterval(this.hopTimer); this.setState({ hop: -1 }); } else this.setState({ hop: i }); }, 160);
}
playEffect() {
clearInterval(this.fxTimer); let i = 0; this.setState({ fx: 0 });
this.fxTimer = setInterval(() => { i += 1; if (i > 16) { clearInterval(this.fxTimer); this.setState({ fx: -1 }); } else this.setState({ fx: i }); }, 120);
}
renderVals() {
const s = Math.min(5, Math.max(1, Number(this.props.stage ?? 3))), w = Number(this.props.size ?? 160), h = this.props.health ?? 'good';
const sp = SPECIES[this.props.variant ?? 'toan'] ?? 'duong';
const useState = h !== 'good' && s >= 3;
const src = useState ? STATE_ART[h] : ART[sp][s - 1];
const filter = !useState && h !== 'good' ? { care: 'saturate(.8)', thirsty: 'saturate(.65) sepia(.2)', wilt: 'saturate(.5) sepia(.35)' }[h] : 'none';
const sad = h === 'thirsty' || h === 'wilt', b = this.state.beat ? 1 : -1;
// Chuyển động chờ riêng cho từng loại cây; cây thiếu nước chuyển động chậm và nhẹ hơn.
let idle = sp === 'duong' ? 'rotate(' + (b * 2.5) + 'deg)' : sp === 'sen' ? 'scale(' + (1 + b * 0.018) + ',' + (1 - b * 0.018) + ')' : 'rotate(' + (b * 1.2) + 'deg) scale(' + (1 + b * 0.012) + ')';
if (s === 1) idle = 'rotate(' + (b * 2) + 'deg)';
if (sad) idle = 'rotate(' + (b * 0.8) + 'deg)';
const hops = ['scale(1.08,.9)', 'translateY(-9%) rotate(-6deg)', 'translateY(0) rotate(5deg) scale(1.05,.95)', 'translateY(-5%) rotate(-5deg)', 'rotate(4deg)', 'rotate(-2deg)'];
const f = this.state.fx, on = f >= 0, e = this.props.effect ?? 'none';
const names = ['hạt giống', 'mầm non', 'cây non', 'cây trưởng thành', 'cây nở hoa'];
return { w, h: Math.round(w * 7 / 6), imgW: useState ? '140%' : '112%', imgLeft: useState ? '-20%' : '-6%', src, filter, alt: 'Nhân vật ' + names[s - 1] + (h === 'good' ? '' : ', đang cần được chăm sóc'),
motion: this.state.hop >= 0 ? hops[this.state.hop] : idle, speed: this.state.hop >= 0 ? '.16s' : '1.7s', greet: () => { if (this.state.hop < 0) this.greetNow(); },
party: on && e === 'celebrate' ? Math.max(0, 1 - f / 17) : 0, partyT: 'translate(' + (60 - 60 * (0.8 + f * 0.025)) + ' ' + (60 - 60 * (0.8 + f * 0.025) + f) + ') scale(' + (0.8 + f * 0.025) + ')',
water: on && e === 'water' ? 1 : 0, canT: 'translate(98 24) rotate(' + (f > 1 && f < 14 ? -18 : 0) + ')', dropT: 'translate(4 ' + ((f % 4) * 9 - 4) + ')',
glow: on && e === 'levelup' ? Math.max(0, 1 - f / 17) : 0, glowT: 'translate(60 80) scale(' + (0.5 + f * 0.05) + ')',
sparkle: on && (e === 'levelup' || e === 'celebrate') ? (f % 4 < 2 ? 1 : 0.55) : 0 };
}
}

Learnova.register('Tree', `<div onPointerDown="{{greet}}" onMouseEnter="{{greet}}" style="position: relative; width: {{w}}px; height: {{h}}px; flex: none">
<svg class="c-tree-1" viewBox="0 0 120 140" width="100%" height="100%" aria-hidden="true">
<g opacity="{{glow}}" transform="{{glowT}}"><circle cx="0" cy="0" r="56" fill="#FFE9A3" opacity="0.55"/><circle cx="0" cy="0" r="40" fill="#FFF4C9"/><path d="M0-68v10M0 58v10M-68 0h10M58 0h10M-48-48l8 8M40 40l8 8M48-48l-8 8M-40 40l-8 8" stroke="#F4C443" stroke-width="3" stroke-linecap="round"/></g>
</svg>
<img src="{{src}}" alt="{{alt}}" draggable="false" style="position: absolute; left: {{imgLeft}}; bottom: 4%; width: {{imgW}}; height: auto; transform: {{motion}}; transform-origin: 50% 94%; transition: transform {{speed}} ease-in-out; filter: {{filter}}">
<svg class="c-tree-2" viewBox="0 0 120 140" width="100%" height="100%" aria-hidden="true">
<g opacity="{{party}}" transform="{{partyT}}"><circle cx="18" cy="38" r="3.500" fill="#F08C9B"/><circle cx="102" cy="34" r="3" fill="#5FA8D3"/><path d="M34 18l7 3-3 6zM86 16l8-2-2 8z" fill="#F7C948"/><path d="M10 66l8 4M104 62l9-5M60 6v9" stroke="#72BF6A" stroke-width="3.500" stroke-linecap="round"/><circle cx="46" cy="30" r="2.500" fill="#C3AEDB"/><circle cx="78" cy="30" r="2.500" fill="#E99A7B"/></g>
<g opacity="{{water}}"><g transform="{{canT}}"><path d="M-12-10h24v22h-24z" fill="#8FA6D8" stroke="#5F78B0" stroke-width="2" stroke-linejoin="round"/><path d="M-12 0l-18-12-4 5 22 17zM12-6q14 2 10 12t-10 6M-6-10q6-9 14 0" fill="none" stroke="#5F78B0" stroke-width="3" stroke-linecap="round"/></g><g transform="{{dropT}}" fill="#5FA8D3"><path d="M52 28q6 8 0 11-6-3 0-11zM62 40q5 7 0 10-5-3 0-10zM44 44q5 7 0 10-5-3 0-10z"/></g></g>
<g opacity="{{sparkle}}" fill="#F7C948"><path d="M14 24l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM104 18l2.500 7 7 2.500-7 2.500-2.500 7-2.500-7-7-2.500 7-2.500zM108 78l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g>
</svg>
</div>`, Component);
})();
