/* Dùng chung hồ sơ giáo viên từ nhánh Ngoc, điều chỉnh theo tài khoản học sinh. */
class Component extends DCLogic {
  renderVals(){return {};}
  async componentDidMount(){
    if(location.hash==='#settings'){location.replace('../settings/settings.html');return;}
    const root=document.getElementById('student-profile-root');
    try{
      const response=await fetch('../../teacher/profile/profile.html');if(!response.ok)throw new Error();
      root.innerHTML=await response.text();
      root.querySelector('#pf-new').closest('.pf-grid').insertAdjacentHTML('beforeend','<div class="field"><label for="pf-confirm">Xác nhận mật khẩu mới</label><input class="input" id="pf-confirm" type="password" autocomplete="new-password"></div>');
      const password=root.querySelector('#pf-new');password.placeholder='Nhập mật khẩu mới';
      password.setAttribute('aria-describedby','student-password-hint');
      root.querySelector('#pf-confirm').setAttribute('aria-describedby','student-password-hint');
      password.closest('.pf-grid').insertAdjacentHTML('afterend','<p class="card-sub" id="student-password-hint">Mật khẩu tối thiểu 8 ký tự, gồm chữ, số và ký tự đặc biệt.</p>');
      const profile=await import('../../teacher/profile/profile.js');profile.init(root);
      const parent=await import('./parent-card.js');parent.initParentCard(root);
    }catch{root.textContent='Không tải được hồ sơ. Vui lòng tải lại trang.';}
  }
}
Learnova.mount(Component,'page-template');
