/* 월 할인 menu label — keeps "<M>월 할인" on the current Asia/Seoul month even before the next rebuild.
   The build (build/site.py) writes the correct label into the static HTML; this only rolls it over on the 1st (KST). */
(function(){
  'use strict';
  function kstParts(){
    try {
      var d = new Date();
      var mo = parseInt(new Intl.DateTimeFormat('en-US', {timeZone: 'Asia/Seoul', month: 'numeric'}).format(d), 10);
      var yr = parseInt(new Intl.DateTimeFormat('en-US', {timeZone: 'Asia/Seoul', year: 'numeric'}).format(d), 10);
      return {y: yr, m: mo};
    } catch (e) {
      var x = new Date(Date.now() + 9 * 3600e3);
      return {y: x.getUTCFullYear(), m: x.getUTCMonth() + 1};
    }
  }
  function apply(){
    var p = kstParts(); if (!(p.m >= 1 && p.m <= 12)) return;
    // 표시 메뉴는 고정: focus.html '이달의 혜택', offers.html '이달의 할인표'. 기존 월별 처리는 SEO 제목·메타에만 유지.
    // 본문의 '12월 …' 기간·조건 문구는 data-month-label 밖이므로 그대로.
    var offers, focus;
    if ((p.y === 2026 && p.m === 12) || (p.y === 2027 && p.m === 1)) {
      offers = p.m + '월 할인표';
      focus = '이달의 포커스 모델';
    } else {
      offers = p.m + '월 할인';
      focus = p.m + '월 포커스 모델';
    }
    function kindOf(el){
      var n = el;
      while (n && n !== document && n !== document.documentElement) {
        if (n.tagName === 'A') {
          var href = n.getAttribute('href') || '';
          if (/focus\.html/.test(href)) return 'focus';
          if (/offers\.html/.test(href)) return 'offers';
          break;
        }
        n = n.parentNode;
      }
      var path = (location.pathname || '').split('/').pop();
      if (path === 'focus.html') return 'focus';
      if (path === 'offers.html') return 'offers';
      return 'offers';
    }
    function sub(s, kind, seo){
      if (!seo) {
        var fixed = (kind === 'focus') ? '이달의 혜택' : '이달의 할인표';
        return String(s)
          .replace(/이달의 포커스\s*(?:할인|모델)|이달의 혜택/g, (kind === 'focus') ? fixed : '$&')
          .replace(/\d{1,2}(?:~\d{1,2})?월 포커스\s*(?:할인|모델)/g, (kind === 'focus') ? fixed : '$&')
          .replace(/\d{1,2}(?:~\d{1,2})?월 할인표|이달의 할인표/g, (kind === 'offers') ? fixed : '$&')
          .replace(/\d{1,2}(?:~\d{1,2})?월 할인(?!표)/g, (kind === 'offers') ? fixed : '$&');
      }
      var label = (kind === 'focus') ? focus : offers;
      return String(s)
        .replace(/이달의 포커스\s*(?:할인|모델)/g, label)
        .replace(/\d{1,2}(?:~\d{1,2})?월 포커스\s*(?:할인|모델)/g, label)
        .replace(/\d{1,2}(?:~\d{1,2})?월 할인표/g, label)
        .replace(/\d{1,2}(?:~\d{1,2})?월 할인(?!표)/g, label);
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-month-label]'), function(el){
      var kind = kindOf(el);
      var at = el.getAttribute('data-month-label');
      if (at) { var v = el.getAttribute(at); if (v != null) el.setAttribute(at, sub(v, kind, el.tagName === 'META')); }
      else if (el.tagName === 'TITLE') document.title = sub(document.title, kind, true);
      else if (!el.children.length) el.textContent = sub(el.textContent, kind);
    });
  }
  apply();
  // tab left open across midnight KST: re-apply shortly after the next KST midnight
  var now = Date.now(), k = new Date(now + 9 * 3600e3);
  var msToMidnight = 864e5 - ((k.getUTCHours() * 60 + k.getUTCMinutes()) * 60 + k.getUTCSeconds()) * 1e3 - k.getUTCMilliseconds();
  setTimeout(apply, msToMidnight + 2000);
})();
(function(){
  'use strict';
  var C = window.SITE_CONFIG || {};
  var root = document.documentElement.getAttribute('data-root') || '';
  // 1) fill placeholders
  document.querySelectorAll('[data-ph]').forEach(function(el){
    var v = C[el.getAttribute('data-ph')];
    if (v) { el.textContent = v; el.classList.remove('ph'); }
  });
  document.querySelectorAll('[data-href]').forEach(function(el){
    var key = el.getAttribute('data-href'), v = C[key];
    if (!v) return;
    if (key === 'phone') v = 'tel:' + v.replace(/[^0-9+]/g,'');
    else if (key === 'email') v = 'mailto:' + v;
    el.setAttribute('href', v);
    if (/^https?:/.test(v)) { el.setAttribute('target','_blank'); el.setAttribute('rel','noopener'); }
  });
  // optional links: hide when the config value is empty (build already omits them; this covers edited config.js)
  document.querySelectorAll('[data-optional]').forEach(function(el){
    if (!C[el.getAttribute('data-optional')]) el.hidden = true;
  });
  // profile photo: replace the initials avatar when config.photo is set
  if (C.photo) document.querySelectorAll('[data-photo-slot]').forEach(function(slot){
    var img = document.createElement('img');
    img.src = /^https?:|^\//.test(C.photo) ? C.photo : root + C.photo;
    img.alt = (C.name || '') + ' ' + (C.title || '') + ' 프로필 사진';
    img.width = 400; img.height = 500; img.className = 'profile-img';
    slot.innerHTML = ''; slot.appendChild(img); slot.classList.add('has-photo');
  });
  if (C.siteName) document.title = document.title.replace(/\[사이트 이름\]/g, C.siteName);

  // 2) top menu strip (mobile): keep the current item in view
  var menu = document.querySelector('.sh .menu');
  if (menu && menu.scrollWidth > menu.clientWidth) {
    var curA = menu.querySelector('a[aria-current]');
    if (curA && curA.offsetLeft + curA.offsetWidth > menu.clientWidth - 24) menu.scrollLeft = Math.max(0, curA.offsetLeft - 48);
  }
  // 2b) legacy mobile menu
  var btn = document.querySelector('.menu-btn'), nav = document.getElementById('mnav');
  if (btn && nav) btn.addEventListener('click', function(){
    var open = nav.classList.toggle('open'); btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  // 3) generic text filter: <input data-filter="#list"> filters children having data-search
  document.querySelectorAll('input[data-filter]').forEach(function(inp){
    var list = document.querySelector(inp.getAttribute('data-filter'));
    var counter = document.querySelector(inp.getAttribute('data-count') || '#none');
    var norm = function(s){ return (s||'').toLowerCase().replace(/[\s·\-()㈜]/g,''); };
    var run = function(){
      var q = norm(inp.value), n = 0, cat = list.getAttribute('data-cat') || '전체';
      list.querySelectorAll('[data-search]').forEach(function(it){
        var okQ = !q || norm(it.getAttribute('data-search')).indexOf(q) > -1;
        var cats = it.getAttribute('data-cats');
        var okC = cat === '전체' || !cats || cats.split('|').indexOf(cat) > -1;
        var show = okQ && okC; it.classList.toggle('hide', !show); if (show) n++;
      });
      list.querySelectorAll('[data-group]').forEach(function(g){
        g.classList.toggle('hide', !g.querySelector('[data-search]:not(.hide)'));
      });
      if (counter) counter.textContent = n;
      var empty = document.querySelector(inp.getAttribute('data-empty') || '#none');
      if (empty) empty.classList.toggle('hide', n > 0);
    };
    inp.addEventListener('input', run);
    document.querySelectorAll('[data-cat-for="' + inp.getAttribute('data-filter') + '"] [data-cat]').forEach(function(b){
      b.addEventListener('click', function(){
        list.setAttribute('data-cat', b.getAttribute('data-cat'));
        b.parentNode.querySelectorAll('[data-cat]').forEach(function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        run();
      });
    });
    run();
  });

  // 4) trim selector (guide pages)
  var trims = document.querySelectorAll('.trim[data-trim]');
  if (trims.length) {
    var select = function(id){
      trims.forEach(function(t){ t.setAttribute('aria-pressed', t.getAttribute('data-trim') === id ? 'true' : 'false'); });
      document.querySelectorAll('.trim-panel').forEach(function(p){ p.hidden = p.id !== 'panel-' + id; });
    };
    trims.forEach(function(t){ t.addEventListener('click', function(){
      select(t.getAttribute('data-trim'));
      var d = document.getElementById('detail'); if (d) d.scrollIntoView({behavior:'smooth', block:'start'});
    }); });
    document.querySelectorAll('[data-year]').forEach(function(b){
      b.addEventListener('click', function(){
        var y = b.getAttribute('data-year');
        document.querySelectorAll('[data-year]').forEach(function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        trims.forEach(function(t){ t.classList.toggle('hide', y !== '전체' && t.getAttribute('data-y') !== y); });
      });
    });
    select(trims[0].getAttribute('data-trim'));
    // deep link #t-<year>-<trim> (전국 재고 모델명 → this trim's 옵션·제원 panel): open that panel, then scroll to it
    var openHash = function(){
      var h = decodeURIComponent((location.hash || '').slice(1));
      if (!/^t-/.test(h)) return;
      var a = document.getElementById(h), p = a && a.closest('.trim-panel');
      if (!p) return;
      var id = p.id.replace('panel-', '');
      var allY = document.querySelector('[data-year="전체"]'); if (allY) allY.click();
      select(id);
      // colour deep link (#t-…-c<code>, from 전국 재고 색상 조합 rows): highlight that 외장 컬러 and bring it into view
      document.querySelectorAll('.opt.opt-hit').forEach(function(o){ o.classList.remove('opt-hit'); o.removeAttribute('aria-current'); });
      var hit = a.classList.contains('opt') ? a : null;
      if (hit) { hit.classList.add('opt-hit'); hit.setAttribute('aria-current', 'true'); }
      var go = function(){
        var d = document.getElementById('detail'); if (d) d.scrollIntoView({block: 'start', behavior: 'instant'});
        // keep the trim title in view when the colour also fits; otherwise centre the colour
        if (hit) { var r = hit.getBoundingClientRect(); if (r.bottom > innerHeight - 24 || r.top < 0) hit.scrollIntoView({block: 'center', behavior: 'instant'}); }
      };
      go(); setTimeout(go, 120);
      if (document.readyState !== 'complete') window.addEventListener('load', function(){ setTimeout(go, 0); }, {once: true});
    };
    openHash(); window.addEventListener('hashchange', openHash);
  }

  // 5) contact form (static: no backend)
  var form = document.getElementById('consult-form');
  if (form) {
    if (C.formUrl) { var ext = document.getElementById('ext-form'); if (ext) ext.classList.remove('hide'); }
    var pre = new URLSearchParams(location.search).get('model');
    if (pre && form.model) {
      var found = Array.prototype.some.call(form.model.options, function(o){ return o.value === pre; });
      if (found) form.model.value = pre;
    }
    form.addEventListener('submit', function(e){
      e.preventDefault();
      if (!form.reportValidity()) return;
      var data = new FormData(form), lines = [];
      data.forEach(function(v,k){ if (k !== 'agree') lines.push(k + ': ' + v); });
      var msg = document.getElementById('form-msg');
      if (C.email) {
        location.href = 'mailto:' + C.email + '?subject=' + encodeURIComponent('[상담 신청] ' + (data.get('model')||'')) + '&body=' + encodeURIComponent(lines.join('\n'));
        msg.textContent = '메일 앱이 열립니다. 전송을 완료해 주세요.';
        msg.classList.add('show');
      } else {
        // no backend/email configured: hand the summary to SMS or KakaoTalk
        var text = '[상담 신청]\n' + lines.join('\n');
        msg.innerHTML = '';
        var p = document.createElement('p'); p.textContent = '작성하신 내용을 정리했습니다. 아래 버튼으로 바로 보내 주세요.'; msg.appendChild(p);
        var pre = document.createElement('pre'); pre.className = 'form-summary'; pre.textContent = text; msg.appendChild(pre);
        var box = document.createElement('div'); box.className = 'btns';
        if (C.phone) {
          var sms = document.createElement('a'); sms.className = 'btn btn-dark';
          sms.href = 'sms:' + C.phone.replace(/[^0-9+]/g,'') + '?body=' + encodeURIComponent(text); sms.textContent = '문자로 보내기';
          box.appendChild(sms);
        }
        if (C.kakaoUrl) {
          var kk = document.createElement('a'); kk.className = 'btn btn-line'; kk.href = C.kakaoUrl; kk.target = '_blank'; kk.rel = 'noopener';
          kk.textContent = '내용 복사 후 카카오톡 열기';
          kk.addEventListener('click', function(){ if (navigator.clipboard) navigator.clipboard.writeText(text).catch(function(){}); });
          box.appendChild(kk);
        }
        msg.appendChild(box);
        msg.classList.add('show');
      }
    });
  }
  var y = document.getElementById('year'); if (y) y.textContent = new Date().getFullYear();
})();
/* 이달의 신차 영상: 화면에 보일 때만 재생 (모션 줄이기 설정이면 컨트롤만 표시) */
(function(){
  var vs = document.querySelectorAll('video[data-autoplay]'); if (!vs.length) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  vs.forEach(function(v){ v.muted = true;
    v.addEventListener('click', function(){ if (v.paused) { v.play().catch(function(){}); } else { v.pause(); } });
    if (reduce || !('IntersectionObserver' in window)) { v.controls = true; v.preload = 'metadata'; } });
  if (reduce || !('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function(es){ es.forEach(function(e){ var v = e.target;
    if (e.isIntersecting) { v.play().catch(function(){ v.controls = true; }); } else { v.pause(); } }); }, {threshold: 0.35});
  vs.forEach(function(v){ io.observe(v); });
})();
/* 차량찾기 옵션 사진: 외장 컬러 · 실내 시트 · 장비 행(.opt-ph) → 공식 이미지 대화상자. 이전/다음 = 같은 목록 안에서 이동 (←/→ 키) */
(function(){
  var btns = document.querySelectorAll('.opt-ph[data-ph]'); if (!btns.length) return;
  var dlg = document.createElement('dialog');
  dlg.className = 'ph-dlg'; dlg.setAttribute('aria-labelledby', 'ph-title');
  dlg.innerHTML = '<div class="ph-head"><h2 class="ph-title" id="ph-title"></h2><button type="button" class="ph-x" aria-label="닫기">×</button></div>' +
    '<figure><div class="ph-frame"><img alt="" decoding="async"></div><figcaption><span class="ph-cap"></span></figcaption></figure>' +
    '<div class="ph-nav"><button type="button" class="ph-prev">← 이전</button><span class="ph-pos" aria-live="polite"></span><button type="button" class="ph-next">다음 →</button></div>' +
    '<p class="ph-src">이미지 출처: 메르세데스-벤츠 코리아 공식 컨피규레이터 (mercedes-benz.co.kr). 실제 차량 색상·사양은 전시장 실차와 견적서로 확인해 주세요.</p>';
  document.body.appendChild(dlg);
  var img = dlg.querySelector('.ph-frame img'), title = dlg.querySelector('.ph-title'), cap = dlg.querySelector('.ph-cap'),
      fc = dlg.querySelector('figcaption'), prev = dlg.querySelector('.ph-prev'), next = dlg.querySelector('.ph-next'), pos = dlg.querySelector('.ph-pos');
  var cur = null, group = [], opener = null;
  var KIND = {ext: '외장 컬러', int: '실내 시트·소재', eq: '장비 구성'};
  function show(b){
    cur = b;
    var list = b.closest('.opt-list');
    group = list ? Array.prototype.slice.call(list.querySelectorAll('.opt-ph[data-ph]')) : [b];
    var i = group.indexOf(b), k = b.getAttribute('data-pk') || '';
    var panel = b.closest('.trim-panel'), tn = panel && panel.querySelector('h2');
    title.innerHTML = '';
    var sm = document.createElement('small'); sm.textContent = (KIND[k] || '') + (tn ? ' · ' + tn.textContent : ''); title.appendChild(sm);
    title.appendChild(document.createTextNode(b.getAttribute('data-pt') || ''));
    dlg.setAttribute('data-k', k);
    var swOnly = /\/sw-[^/]+$/.test(b.getAttribute('data-ph'));
    if (swOnly) dlg.setAttribute('data-sw-only', ''); else dlg.removeAttribute('data-sw-only');
    img.removeAttribute('src');
    img.width = +b.getAttribute('data-pw') || 800; img.height = +b.getAttribute('data-phh') || 450;
    img.alt = (b.getAttribute('data-pt') || '') + ' — 공식 이미지';
    img.src = b.getAttribute('data-ph');
    var pc = b.getAttribute('data-pc') || '', ref = b.hasAttribute('data-pref');
    cap.textContent = swOnly ? '공식 컬러 칩 · ' + pc + ' (차량 렌더링 없음)'
      : k === 'ext' ? '공식 컨피규레이터 렌더링 · ' + pc + (ref ? ' — 색상 참고용 (선택하신 트림과 휠·범퍼·그릴 디자인이 다를 수 있습니다)' : '')
      : k === 'int' ? '공식 컨피규레이터 실내 렌더링 · ' + pc + (ref ? ' — 시트 색상·소재 참고용 (대시보드 트림·스티어링 휠은 트림별로 다릅니다)' : '')
      : '공식 컨피규레이터 사양 이미지 · ' + pc + ' — 같은 모델 시리즈 공통 이미지, 실제 적용 여부는 트림 표 기준';
    var old = fc.querySelector('img'); if (old) old.remove();
    var sw = b.getAttribute('data-psw');
    if (sw) { var s = document.createElement('img'); s.src = sw; s.alt = ''; s.width = 32; s.height = 32; fc.insertBefore(s, cap); }
    prev.disabled = i <= 0; next.disabled = i < 0 || i >= group.length - 1;
    pos.textContent = group.length > 1 ? (i + 1) + ' / ' + group.length : '';
  }
  function open(b){
    opener = b; show(b);
    if (typeof dlg.showModal === 'function') { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute('open', '');
    dlg.querySelector('.ph-x').focus();
  }
  function close(){ if (typeof dlg.close === 'function' && dlg.open) dlg.close(); else dlg.removeAttribute('open'); }
  function step(d){ var i = group.indexOf(cur) + d; if (i >= 0 && i < group.length) { show(group[i]); opener = group[i]; } }
  btns.forEach(function(b){ b.addEventListener('click', function(){ open(b); }); });
  dlg.querySelector('.ph-x').addEventListener('click', close);
  prev.addEventListener('click', function(){ step(-1); }); next.addEventListener('click', function(){ step(1); });
  dlg.addEventListener('click', function(e){ if (e.target === dlg) close(); });   // backdrop
  dlg.addEventListener('keydown', function(e){
    if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); } else if (e.key === 'ArrowRight') { step(1); e.preventDefault(); }
    else if (e.key === 'Escape' && !dlg.showModal) close();
  });
  dlg.addEventListener('close', function(){ if (opener && document.contains(opener)) opener.focus(); });
  img.addEventListener('error', function(){ if (img.getAttribute('src')) { img.removeAttribute('src'); cap.textContent = '이미지를 불러오지 못했습니다.'; } });
})();
/* 명함 크게 보기 (advisor.html): JS 없으면 링크로 이미지 열림 */
(function(){
  var a = document.querySelector('a[data-bizcard]'); if (!a || typeof HTMLDialogElement !== 'function') return;
  var d = document.createElement('dialog'); d.className = 'bc-dlg';
  d.innerHTML = '<img alt="" decoding="async"><button type="button" aria-label="닫기">×</button>';
  document.body.appendChild(d);
  var im = d.querySelector('img'); im.alt = (a.querySelector('img') || {}).alt || '';
  d.querySelector('button').addEventListener('click', function(){ d.close(); });
  d.addEventListener('click', function(e){ if (e.target === d) d.close(); });
  a.addEventListener('click', function(e){ e.preventDefault(); im.src = a.getAttribute('href'); d.showModal(); });
})();
/* 홈 무이자 할부 블록 (build/nointerest.py compact): 휴대폰(≤768px)에서 그룹별 앞 2개 차종만 보이고 나머지·유의사항은 "전체 차종 보기"로 펼침. JS 없으면 전부 보임 */
(function(){
  var box = document.querySelector('.ni-home'), b = box && box.querySelector('.ni-tgl'); if (!b) return;
  b.hidden = false; box.classList.add('ni-c');
  b.addEventListener('click', function(){
    var open = box.classList.toggle('ni-c') === false; b.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (!open) { var r = box.getBoundingClientRect(); if (r.top < 0) box.scrollIntoView({block: 'start'}); }
  });
})();

/* S클래스·E 300 공식 사진 가로 슬라이더: 화살표·점·스와이프·키보드. JS 없어도 첫 사진과 네이티브 스크롤은 동작. */
(function () {
  document.querySelectorAll('[data-fp-slider]').forEach(function (root) {
    var vp = root.querySelector('.fp-slider-viewport');
    var slides = Array.prototype.slice.call(root.querySelectorAll('.fp-slider-slide'));
    var dots = Array.prototype.slice.call(root.querySelectorAll('.fp-slider-dot'));
    var countEl = root.querySelector('.fp-slider-count');
    var capEl = root.querySelector('.fp-slider-cap');
    var prev = root.querySelector('.fp-slider-prev');
    var next = root.querySelector('.fp-slider-next');
    if (!vp || !slides.length) return;
    var n = slides.length, i = 0, ticking = false;

    function go(to, smooth) {
      i = (to + n) % n;
      vp.scrollTo({ left: slides[i].offsetLeft, behavior: smooth === false ? 'auto' : 'smooth' });
      sync();
    }
    function sync() {
      dots.forEach(function (d, k) {
        d.classList.toggle('is-on', k === i);
        if (k === i) d.setAttribute('aria-current', 'true');
        else d.removeAttribute('aria-current');
      });
      if (countEl) countEl.textContent = (i + 1) + ' / ' + n;
      if (capEl) {
        var cap = slides[i] && slides[i].getAttribute('data-cap');
        if (cap) capEl.textContent = cap;
      }
    }
    function fromScroll() {
      var mid = vp.scrollLeft + vp.clientWidth / 2, best = 0, dist = Infinity;
      slides.forEach(function (s, k) {
        var c = s.offsetLeft + s.offsetWidth / 2, d = Math.abs(c - mid);
        if (d < dist) { dist = d; best = k; }
      });
      if (best !== i) { i = best; sync(); }
    }
    vp.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { fromScroll(); ticking = false; });
    }, { passive: true });
    if (prev) prev.addEventListener('click', function () { go(i - 1); });
    if (next) next.addEventListener('click', function () { go(i + 1); });
    dots.forEach(function (d, k) { d.addEventListener('click', function () { go(k); }); });
    vp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); }
    });
    window.addEventListener('resize', function () { go(i, false); });
    sync();
  });
})();
