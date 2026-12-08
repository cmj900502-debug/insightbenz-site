/* 전 페이지 겨울 배경: 오로라 밤하늘·별 장면(뒤) + 3겹 눈(앞) — 외부 라이브러리·이미지 없이 canvas로 직접 그림.
   - build/site.py emit() 이 모든 공개 페이지에 로드(mockups 제외). <html>에 wb-on 클래스를 달아 CSS(style.css 의 'wb-' 블록)를 켠다.
   - 히어로 사진 마스크는 홈(.home-hero .hh-bg img)에만 적용된다.
   - pointer-events:none, prefers-reduced-motion 이면 정지 화면, 탭이 숨겨지면 멈춤, 모바일은 30fps·DPR 1·입자 절반. */
(function () {
  var doc = document.documentElement;
  var rm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function mk(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  var bg = mk(1, 1); bg.className = 'wb-canvas'; bg.setAttribute('aria-hidden', 'true');
  var fg = mk(1, 1); fg.className = 'wb-snow'; fg.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(bg, document.body.firstChild);
  document.body.appendChild(fg);
  doc.classList.add('wb-on');
  var bx = bg.getContext('2d'), fx = fg.getContext('2d');
  var W = 0, H = 0, DP = 1, MOB = false, lastW = 0, lastH = 0;

  function sprite(rgb, size, ring) {
    var s = mk(size, size), g = s.getContext('2d'), h = size / 2, q = g.createRadialGradient(h, h, 0, h, h, h);
    if (ring) { q.addColorStop(0, 'rgba(' + rgb + ',.35)'); q.addColorStop(0.78, 'rgba(' + rgb + ',.55)'); q.addColorStop(0.9, 'rgba(' + rgb + ',.95)'); q.addColorStop(1, 'rgba(' + rgb + ',0)'); }
    else { q.addColorStop(0, 'rgba(' + rgb + ',1)'); q.addColorStop(0.35, 'rgba(' + rgb + ',.55)'); q.addColorStop(0.7, 'rgba(' + rgb + ',.12)'); q.addColorStop(1, 'rgba(' + rgb + ',0)'); }
    g.fillStyle = q; g.fillRect(0, 0, size, size); return s;
  }
  var SOFT = sprite('226,236,248', 64);

  /* ---------- 뒤: 밤하늘 + 반짝이는 별 + 오로라 커튼 (겨울 배경 시안 1) — 이 장면에는 자체 작은 눈이 없고, 눈은 앞쪽 3겹 눈만 쓴다 ---------- */
  var stars = [], lw = 0, lh = 0, lo = null, lx = null, COLS = [];
  function initScene() {
    var n = MOB ? 70 : 150; stars = [];
    for (var i = 0; i < n; i++) stars.push({ x: rnd(0, W), y: rnd(0, H * 0.75), r: rnd(0.4, 1.4), p: rnd(0, 6.28), f: rnd(0.4, 1.4) });
    lw = MOB ? 120 : 220; lh = Math.round(lw * H / W); lo = mk(lw, lh); lx = lo.getContext('2d');
    function col(r, g, b) {
      var c = mk(1, 64), q = c.getContext('2d'), gr = q.createLinearGradient(0, 0, 0, 64);
      gr.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',0)'); gr.addColorStop(0.55, 'rgba(' + r + ',' + g + ',' + b + ',.35)');
      gr.addColorStop(0.88, 'rgba(' + r + ',' + g + ',' + b + ',.95)'); gr.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)');
      q.fillStyle = gr; q.fillRect(0, 0, 1, 64); return c;
    }
    COLS = [col(70, 255, 170), col(60, 200, 230), col(150, 110, 255)];
  }
  function drawScene(t, dt) {
    var g = bx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#020611'); g.addColorStop(0.55, '#06142a'); g.addColorStop(1, '#0b2236'); bx.fillStyle = g; bx.fillRect(0, 0, W, H);
    for (var i = 0; i < stars.length; i++) { var st = stars[i]; bx.globalAlpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(st.p + t * st.f)); bx.fillStyle = '#e9f0ff'; bx.fillRect(st.x, st.y, st.r, st.r); }
    bx.globalAlpha = 1;
    lx.clearRect(0, 0, lw, lh); lx.globalCompositeOperation = 'lighter';
    for (var k = 0; k < 3; k++) {
      var spr = COLS[k];
      for (var c = 0; c < lw; c++) {
        var u = c / lw;
        var y0 = lh * (0.3 + 0.1 * k) + Math.sin(u * 4.2 + t * 0.2 + k * 2) * lh * 0.09 + Math.sin(u * 9.5 - t * 0.31 + k) * lh * 0.035;
        var hh = lh * (0.36 + 0.14 * Math.sin(u * 3 + t * 0.22 + k * 1.7));
        var a = 0.5 + 0.5 * Math.sin(u * 7 + t * 0.4 + k * 3); a = a * a * (0.8 - k * 0.12);
        lx.globalAlpha = a; lx.drawImage(spr, 0, 0, 1, 64, c, y0 - hh, 1.3, hh * 1.06);
      }
    }
    lx.globalAlpha = 1; lx.globalCompositeOperation = 'source-over';
    bx.globalCompositeOperation = 'lighter'; bx.globalAlpha = 0.9; bx.imageSmoothingEnabled = true; bx.imageSmoothingQuality = 'high';
    bx.drawImage(lo, 0, 0, W, H); bx.globalCompositeOperation = 'source-over'; bx.globalAlpha = 1;
  }

  /* ---------- 앞: 3겹 눈 (먼 층 · 중간 층 · 가까운 층) ---------- */
  var flakes = [];
  function spawn(kind, init) {
    var o = { k: kind, bx: rnd(-40, W + 40), y: init ? rnd(-20, H) : rnd(-30, -5), p: rnd(0, 6.28) };
    if (kind === 'far') { o.r = rnd(0.6, 1.3); o.vy = rnd(12, 22); o.a = rnd(0.25, 0.45); o.sw = rnd(3, 7); o.f = rnd(0.3, 0.6); }
    else if (kind === 'mid') { o.r = rnd(1.6, 2.6); o.vy = rnd(28, 44); o.a = rnd(0.45, 0.7); o.sw = rnd(6, 14); o.f = rnd(0.25, 0.5); }
    else { o.r = rnd(6, 12); o.vy = rnd(55, 85); o.a = rnd(0.34, 0.55); o.sw = rnd(10, 22); o.f = rnd(0.2, 0.4); }
    return o;
  }
  function initSnow() {
    var n = MOB ? 64 : 110, i; flakes = [];
    for (i = 0; i < Math.round(n * 0.55); i++) flakes.push(spawn('far', true));
    for (i = 0; i < Math.round(n * 0.32); i++) flakes.push(spawn('mid', true));
    for (i = 0; i < Math.round(n * 0.13); i++) flakes.push(spawn('near', true));
  }
  function drawSnow(dt) {
    fx.clearRect(0, 0, W, H);
    for (var i = 0; i < flakes.length; i++) {
      var o = flakes[i]; o.p += dt * o.f; o.y += o.vy * dt;
      if (o.y > H + 30) { flakes[i] = o = spawn(o.k, false); }
      if (o.bx < -60) o.bx = W + 50; else if (o.bx > W + 60) o.bx = -50;
      var px = o.bx + Math.sin(o.p) * o.sw;
      if (o.k === 'near') { var d = o.r * 2.6; fx.globalAlpha = o.a; fx.drawImage(SOFT, px - d / 2, o.y - d / 2, d, d); }
      else { fx.globalAlpha = 1; fx.beginPath(); fx.arc(px, o.y, o.r, 0, 6.283); fx.fillStyle = 'rgba(255,255,255,' + o.a + ')'; fx.fill(); }
    }
    fx.globalAlpha = 1;
  }

  /* ---------- 히어로 사진 가장자리를 부드럽게(사진 자체는 그대로, 마스크만) ---------- */
  function feather() {
    var img = document.querySelector('.home-hero .hh-bg img'); if (!img || !img.naturalWidth) return;
    var cs = getComputedStyle(img);
    if (cs.objectFit !== 'contain') { img.style.webkitMaskImage = img.style.maskImage = ''; return; }
    var r = img.getBoundingClientRect(), nw = img.naturalWidth, nh = img.naturalHeight, k = Math.min(r.width / nw, r.height / nh), dw = nw * k, dh = nh * k;
    var pp = cs.objectPosition.split(' '), fxp = parseFloat(pp[0]) / 100, fyp = parseFloat(pp[1]) / 100;
    var ox = (r.width - dw) * (isNaN(fxp) ? 0.5 : fxp), oy = (r.height - dh) * (isNaN(fyp) ? 0.5 : fyp);
    var m = 'linear-gradient(90deg,transparent,#000 14%,#000 97%,transparent),linear-gradient(180deg,transparent,#000 20%,#000 90%,transparent)';
    img.style.webkitMaskImage = img.style.maskImage = m;
    img.style.webkitMaskSize = img.style.maskSize = dw + 'px ' + dh + 'px';
    img.style.webkitMaskPosition = img.style.maskPosition = ox + 'px ' + oy + 'px';
    img.style.webkitMaskRepeat = img.style.maskRepeat = 'no-repeat';
    img.style.webkitMaskComposite = 'source-in'; img.style.maskComposite = 'intersect';
  }
  var himg = document.querySelector('.home-hero .hh-bg img');
  if (himg) { himg.addEventListener('load', feather); addEventListener('load', feather); addEventListener('resize', feather); feather(); }

  /* ---------- 크기 · 루프 ---------- */
  function size(force) {
    var w = innerWidth, h = innerHeight;
    if (!force && MOB && w === lastW && Math.abs(h - lastH) < 140) return false;   /* 모바일 주소창 높이 변화는 무시 */
    lastW = w; lastH = h; W = w; H = h; MOB = w < 700; DP = MOB ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    [bg, fg].forEach(function (c) { c.width = Math.round(W * DP); c.height = Math.round(H * DP); });
    bx.setTransform(DP, 0, 0, DP, 0, 0); fx.setTransform(DP, 0, 0, DP, 0, 0); return true;
  }
  var T = 0, last = 0, raf = 0, running = true;
  function setup() { size(true); initScene(); initSnow(); if (rm) { drawScene(14, 0); drawSnow(0); } }
  function frame(ts) {
    if (!running) return; raf = requestAnimationFrame(frame);
    var now = ts / 1000, el = now - last; if (MOB && el < 0.031) return; last = now;
    var dt = Math.min(el, 0.05); T += dt; drawScene(T, dt); drawSnow(dt);
  }
  setup();
  var tid; addEventListener('resize', function () { clearTimeout(tid); tid = setTimeout(function () { if (size(false) !== false) { initScene(); initSnow(); if (rm) { drawScene(14, 0); drawSnow(0); } } }, 180); });
  document.addEventListener('visibilitychange', function () { if (rm) return; if (document.hidden) { running = false; cancelAnimationFrame(raf); } else { running = true; last = 0; raf = requestAnimationFrame(frame); } });
  if (!rm) raf = requestAnimationFrame(frame);
})();
