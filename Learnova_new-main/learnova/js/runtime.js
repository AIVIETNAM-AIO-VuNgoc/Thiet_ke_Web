/* Learnova – bộ chạy giao diện dùng chung (không cần thư viện ngoài).
   Mỗi trang gồm: mẫu HTML (<template id="page-template">) + một lớp logic có renderVals().
   - {{ten}} trong HTML được thay bằng giá trị renderVals() trả về.
   - <template data-if="x">  hiển thị khi x đúng.
   - <template data-each="danh_sach" data-as="muc">  lặp.
   - <template data-component="Tree" ...>  chèn một thành phần dùng chung (js/components/).
   - onClick="{{ham}}" gắn sự kiện. Khi gọi setState(), trang được vẽ lại và chỉ cập nhật phần thay đổi. */
(function (global) {
  'use strict';
  var authUrl = new URL('../assets/js/auth.js', document.currentScript.src).href;
  var auth = null, enrollment = null, preferences = null, studentSession = null, toastTimer = null;
  var enrollmentUrl = new URL('../assets/js/enrollment.js', document.currentScript.src).href;
  var preferencesUrl = new URL('../assets/js/student-settings.js', document.currentScript.src).href;
  var joinUrl = new URL('../student/join/join.html', document.currentScript.src).href;
  var joinToken = location.pathname.endsWith('/join/join.html') ? new URLSearchParams(location.search).get('token') : null;
  if(joinToken)try{sessionStorage.setItem('learnova.pendingJoin',joinToken);}catch{}
  var HTML_NS = 'http://www.w3.org/1999/xhtml';
  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  var WHOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;
  var HAS_HOLE = /\{\{/;
  var PAGES = {
    Main: 'overview', Classes: 'classes', ClassDetail: 'class-detail', Assignments: 'assignments',
    DoAssignment: 'do-assignment', Results: 'results', Analytics: 'analytics',
    Notifications: 'notifications', Profile: 'profile', Settings: 'settings', Review: 'result-detail'
  };
  var registry = {}, store = {}, rootInst = null, host = null, queued = false, booted = false;

  class DCLogic {
    constructor(props) { this.props = props || {}; }
    setState(patch) {
      var next = typeof patch === 'function' ? patch(this.state || {}) : patch;
      this.state = Object.assign({}, this.state, next);
      schedule();
    }
    forceUpdate() { schedule(); }
  }

  function lookup(expr, scope) {
    expr = expr.trim();
    if (expr === 'true') return true;
    if (expr === 'false') return false;
    if (expr === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);
    var parts = expr.split('.'), v = scope[parts[0]];
    for (var i = 1; i < parts.length && v != null; i++) v = v[parts[i]];
    return v;
  }
  function interp(str, scope) {
    return str.replace(HOLE, function (m, e) { var v = lookup(e, scope); return v == null || v === false ? '' : String(v); });
  }
  function bindHandlers(e) {
    if (!e.__h) return;
    e.__l = e.__l || {};
    Object.keys(e.__h).forEach(function (t) {
      if (e.__l[t]) return;
      e.__l[t] = true;
      e.addEventListener(t, function (ev) { var f = e.__h && e.__h[t]; if (f) f.call(e, ev); });
    });
  }

  function buildChildren(parent, scope, ctx) {
    var out = [];
    for (var n = parent.firstChild; n; n = n.nextSibling) buildNode(n, scope, ctx, out);
    return out;
  }
  function buildNode(n, scope, ctx, out) {
    if (n.nodeType === 3) { out.push(document.createTextNode(interp(n.data, scope))); return; }
    if (n.nodeType !== 1) return;
    if (n.localName === 'template') {
      if (n.hasAttribute('data-if')) {
        if (lookup(n.getAttribute('data-if'), scope)) push(out, buildChildren(n.content || n, scope, ctx));
        return;
      }
      if (n.hasAttribute('data-each')) {
        var list = lookup(n.getAttribute('data-each'), scope) || [], as = n.getAttribute('data-as');
        for (var i = 0; i < list.length; i++) {
          var s = Object.create(scope); s[as] = list[i]; s.$index = i;
          push(out, buildChildren(n.content || n, s, ctx));
        }
        return;
      }
      if (n.hasAttribute('data-component')) { push(out, buildComponent(n, scope, ctx)); return; }
    }
    out.push(buildElement(n, scope, ctx));
  }
  function push(arr, items) { for (var i = 0; i < items.length; i++) arr.push(items[i]); }

  function buildElement(n, scope, ctx) {
    var ns = n.namespaceURI;
    var e = ns === HTML_NS ? document.createElement(n.localName) : document.createElementNS(ns, n.localName);
    var isFile = n.getAttribute('type') === 'file';
    for (var i = 0; i < n.attributes.length; i++) {
      var a = n.attributes[i], name = a.name, raw = a.value, m = WHOLE.exec(raw), v;
      if (name.length > 2 && name.indexOf('on') === 0) {
        if (m) { var f = lookup(m[1], scope); if (typeof f === 'function') (e.__h = e.__h || {})[name.slice(2).toLowerCase()] = f; }
        continue;
      }
      v = m ? lookup(m[1], scope) : (HAS_HOLE.test(raw) ? interp(raw, scope) : raw);
      if (m && name === 'value' && !isFile && /^(input|textarea|select)$/.test(e.localName)) {
        (e.__p = e.__p || {}).value = v == null ? '' : String(v); continue;
      }
      if (v == null || v === false) { if (m && v === false && /^(aria|data)-/.test(name)) e.setAttribute(name, 'false'); continue; }
      if (v === true) v = /^(aria|data)-/.test(name) ? 'true' : '';
      e.setAttribute(name, String(v));
    }
    var kids = buildChildren(n, scope, ctx);
    for (var k = 0; k < kids.length; k++) e.appendChild(kids[k]);
    if (e.__p && 'value' in e.__p) e.value = e.__p.value;
    bindHandlers(e);
    return e;
  }

  function buildComponent(n, scope, ctx) {
    var name = n.getAttribute('data-component'), def = registry[name];
    if (!def) throw new Error('Chưa đăng ký thành phần ' + name);
    var props = {};
    for (var i = 0; i < n.attributes.length; i++) {
      var a = n.attributes[i];
      if (a.name === 'data-component') continue;
      var m = WHOLE.exec(a.value), key = a.name.replace(/-([a-z])/g, function (x, c) { return c.toUpperCase(); });
      props[key] = m ? lookup(m[1], scope) : (HAS_HOLE.test(a.value) ? interp(a.value, scope) : a.value);
    }
    ctx.count[name] = (ctx.count[name] || 0) + 1;
    var k = ctx.key + '>' + name + '#' + ctx.count[name], inst = store[k];
    if (!inst) {
      inst = new def.Logic(props); inst.__tpl = def.tpl; store[k] = inst; ctx.frame.mounted.push(inst);
    } else {
      var prev = inst.props; inst.props = props; ctx.frame.updated.push([inst, prev]);
    }
    ctx.frame.used[k] = true;
    return renderInstance(inst, k, ctx.frame);
  }
  function renderInstance(inst, key, frame) {
    var vals = inst.renderVals ? inst.renderVals() : {};
    return buildChildren(inst.__tpl.content, vals, { key: key, count: {}, frame: frame });
  }

  /* Cập nhật DOM hiện có theo DOM mới (giữ nguyên phần tử cũ để hiệu ứng chuyển động mượt). */
  function same(o, n) { return o.nodeType === n.nodeType && o.nodeName === n.nodeName && o.namespaceURI === n.namespaceURI; }
  function patchChildren(parent, nodes) {
    for (var i = 0; i < nodes.length; i++) {
      var o = parent.childNodes[i], nn = nodes[i];
      if (!o) parent.appendChild(nn);
      else if (same(o, nn)) patchNode(o, nn);
      else parent.replaceChild(nn, o);
    }
    while (parent.childNodes.length > nodes.length) parent.removeChild(parent.lastChild);
  }
  function patchNode(o, n) {
    if (o.nodeType === 3) { if (o.data !== n.data) o.data = n.data; return; }
    var i, a;
    for (i = o.attributes.length - 1; i >= 0; i--) if (!n.hasAttribute(o.attributes[i].name)) o.removeAttribute(o.attributes[i].name);
    for (i = 0; i < n.attributes.length; i++) { a = n.attributes[i]; if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value); }
    if (!o.hasAttribute('data-external')) patchChildren(o, Array.prototype.slice.call(n.childNodes));
    o.__h = n.__h; bindHandlers(o);
    if (n.__p && 'value' in n.__p && o.value !== n.__p.value) o.value = n.__p.value;
    if (o.localName === 'input' && /^(checkbox|radio)$/.test(o.type)) o.checked = n.hasAttribute('checked');
  }

  function renderAll() {
    var frame = { used: { root: true }, mounted: [], updated: [] };
    if (!booted) { frame.mounted.push(rootInst); booted = true; }
    patchChildren(host, renderInstance(rootInst, 'root', frame));
    Object.keys(store).forEach(function (k) {
      if (!frame.used[k]) { var i = store[k]; if (i.componentWillUnmount) i.componentWillUnmount(); delete store[k]; }
    });
    frame.mounted.forEach(function (i) { if (i.componentDidMount) i.componentDidMount(); });
    frame.updated.forEach(function (p) { if (p[0].componentDidUpdate) p[0].componentDidUpdate(p[1]); });
  }
  function schedule() {
    if (queued) return;
    queued = true;
    Promise.resolve().then(function () { queued = false; if (rootInst) renderAll(); });
  }

  global.DCLogic = DCLogic;
  global.Learnova = {
    DCLogic: DCLogic,
    pageUrl: function (name) { var s = PAGES[name]; return '../' + s + '/' + s + '.html'; },
    studentStorageKey: function (part) { return 'learnova.student.'+part+':'+(studentSession?.email||'anonymous'); },
    isDemo: function () { return !!studentSession?.isDemo; },
    enrollment: function () { return enrollment; },
    settings: function () { return preferences; },
    toast: function (message) {
      var el=document.getElementById('student-toast');
      if(!el){el=document.createElement('div');el.id='student-toast';el.setAttribute('role','status');el.style.cssText='position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:9999;max-width:calc(100% - 32px);padding:14px 20px;border-radius:12px;background:#215c42;color:white;box-shadow:0 4px 16px #0002';document.body.append(el);}
      el.textContent=message;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(function(){el.hidden=true;},4000);
    },
    studentProfile: function () {
      var base = {name:studentSession?.name||'Học sinh',email:studentSession?.email||'',user:studentSession?.email||''};
      try { Object.assign(base,JSON.parse(localStorage.getItem(Learnova.studentStorageKey('profile'))||'{}')); } catch {}
      if(auth)Object.assign(base,auth.readProfile());
      base.user=studentSession?.email||base.user;
      base.email=studentSession?.email||base.email;
      return base;
    },
    signOut: function () { if(auth){auth.signOut();location.replace(auth.LOGIN_PAGE+'?role=student');} },
    refresh: schedule,
    register: function (name, html, Logic) {
      var t = document.createElement('template'); t.innerHTML = html;
      registry[name] = { tpl: t, Logic: Logic };
    },
    mount: function (Logic, templateId) {
      ready.then(function(authorized){
      if(!authorized)return;
      host = document.getElementById('app');
      rootInst = new Logic({});
      rootInst.__tpl = document.getElementById(templateId);
      var shell = rootInst.__tpl.content.querySelector('.app-shell');
      if (shell && !shell.querySelector('.app-footer')) {
        var footer = document.createElement('footer'); footer.className='app-footer';
        footer.innerHTML='<template data-component="Footer"></template>'; shell.appendChild(footer);
      }
      store.root = rootInst;
      renderAll();
      });
    }
  };

  const notices = [
    ['Bài tập mới','28/11','Khoa học 3A giao bài mới','Quan sát lá cây quanh em · Hạn 04/12'],
    ['Sắp đến hạn','28/11','Luyện tập bảng nhân 7','Hạn ngày mai, 20:00. Em còn 3 câu.'],
    ['Chấm bài','27/11','Bảng nhân 6: 9,0 điểm','Thưởng thành tích: cây Toán 3A +5%.'],
    ['Nhận xét','27/11','Cô Nguyễn Thu Lan nhận xét','Em tính đúng và trình bày gọn gàng.'],
    ['Lớp học','27/11','Thông báo từ Tiếng Anh 3C','Nhớ mang thẻ từ vựng vào thứ Ba.'],
    ['Lớp học','27/11','Thông báo từ Toán 3A','Ôn bảng nhân trước thứ Hai.'],
    ['Cột mốc cây','25/11','Cây Tiếng Anh 3C đã nở hoa','Thành quả của sự chăm chỉ đều đặn.']
  ];
  let read = {3:true,4:true,5:true,6:true};
  global.Learnova.notifications = {
    all:()=>[
      ...(enrollment ? enrollment.studentInvitations().map(i=>({id:'invite:'+i.id,invitationId:i.id,type:'Lời mời vào lớp',time:new Date(i.createdAt).toLocaleDateString('vi-VN'),title:'Lời mời tham gia '+i.className,body:i.teacherName+' mời em vào lớp '+i.className+'.',pending:i.status==='pending',accepted:i.status==='accepted',declined:i.status==='declined',read:!!read['invite:'+i.id] || i.status!=='pending'})) : []),
      ...(studentSession?.isDemo ? notices.map(([type,time,title,body],id)=>({id,type,time,title,body,read:!!read[id]})) : [])
    ],
    forBell:function(){return this.all().filter(n=>!preferences || preferences.isStudentNoticeEnabled(n.type));},
    mark:function(id){read[id]=true;this.save();},
    markAll:function(){this.all().forEach(n=>read[n.id]=true);this.save();},
    save:function(){try{localStorage.setItem(Learnova.studentStorageKey('readNotifications'),JSON.stringify(read));}catch{}schedule();}
  };
  const ready=import(authUrl).then(async function(module){
    auth=module;studentSession=auth.getStudentSession();
    if(!studentSession){location.replace(auth.LOGIN_PAGE+'?role=student');return false;}
    var pending;try{pending=sessionStorage.getItem('learnova.pendingJoin');}catch{}
    if(pending && !location.pathname.endsWith('/join/join.html')){location.replace(joinUrl+'?token='+encodeURIComponent(pending));return false;}
    enrollment = await import(enrollmentUrl);
    preferences = await import(preferencesUrl); preferences.applyStudentSettings();
    if(location.pathname.endsWith('/join/join.html'))try{sessionStorage.removeItem('learnova.pendingJoin');}catch{}
    try{read=Object.assign(read,JSON.parse(localStorage.getItem(Learnova.studentStorageKey('readNotifications'))||'{}'));}catch{}
    const check=()=>{if(!auth.getStudentSession())location.replace(auth.LOGIN_PAGE+'?role=student');else {preferences.applyStudentSettings();schedule();}};
    window.addEventListener('pageshow',check);window.addEventListener('storage',check);
    window.addEventListener('learnova:enrollment',schedule);
    window.addEventListener('learnova:student-settings',schedule);
    document.addEventListener('learnova:profile-changed',schedule);
    return true;
  }).catch(function(){document.getElementById('app').textContent='Không tải được phiên đăng nhập. Vui lòng tải lại trang.';return false;});
})(window);
