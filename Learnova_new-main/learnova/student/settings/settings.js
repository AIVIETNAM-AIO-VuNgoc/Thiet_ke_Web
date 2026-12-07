class Component extends DCLogic {
  renderVals(){return {};}
  componentDidMount(){
    const settings=Learnova.settings(), root=document.getElementById('student-settings-root'), form=root.querySelector('form'), status=root.querySelector('#student-settings-status'),error=root.querySelector('#student-settings-error');
    root.querySelector('#student-notify-options').innerHTML=settings.STUDENT_NOTIFICATIONS.map(n=>`<li class="st-row"><div class="st-row-text"><label class="st-row-title" for="notify-${n.key}">${n.label}</label><small>${n.desc}</small></div><span class="switch"><input id="notify-${n.key}" data-notification="${n.key}" type="checkbox" role="switch"><span class="switch-track" aria-hidden="true"></span></span></li>`).join('');
    root.querySelector('#student-font-options').innerHTML=settings.STUDENT_FONT_SIZES.map(f=>`<label><input type="radio" name="fontSize" value="${f.value}"><span>${f.label}</span></label>`).join('');
    const preview=()=>{const value=form.elements.fontSize.value;root.querySelector('#student-font-preview').style.fontSize=settings.STUDENT_FONT_SIZES.find(f=>f.value===value).base+'px';};
    function fill(value){form.querySelectorAll('[data-notification]').forEach(el=>el.checked=value.notifications[el.dataset.notification]);form.elements.fontSize.value=value.fontSize;root.querySelector('#student-reduce-motion').checked=value.reduceMotion;preview();}
    fill(settings.getStudentSettings());
    form.addEventListener('change',()=>{status.textContent='Có thay đổi chưa lưu';preview();});
    form.addEventListener('submit',event=>{event.preventDefault();error.hidden=true;try{settings.saveStudentSettings({fontSize:form.elements.fontSize.value,reduceMotion:root.querySelector('#student-reduce-motion').checked,notifications:Object.fromEntries([...form.querySelectorAll('[data-notification]')].map(el=>[el.dataset.notification,el.checked]))});status.textContent='Đã lưu cài đặt.';}catch(e){error.hidden=false;error.textContent=e.message;}});
    root.querySelector('#student-settings-reset').onclick=()=>{fill(settings.defaultStudentSettings());status.textContent='Đã khôi phục lựa chọn mặc định. Nhấn Lưu cài đặt để áp dụng.';};
  }
}
Learnova.mount(Component,'page-template');
