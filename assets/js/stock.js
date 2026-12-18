/* 출고 재고문의 filters: search + class chips + year chips + colour chips. No data leaves the page. */
(function () {
  var list = document.getElementById('stock-list'); if (!list) return;
  var q = document.getElementById('stock-q');
  var empty = document.getElementById('stock-empty');
  var state = { cls: '', col: '', my: '' };
  function norm(s) { return (s || '').toLowerCase().replace(/\s+/g, ''); }
  function chipGroup(id, key, attr) {
    var g = document.getElementById(id); if (!g) return;
    g.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || b.disabled) return;
      g.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
      b.classList.add('on'); b.setAttribute('aria-pressed', 'true');
      state[key] = b.getAttribute(attr) || ''; apply();
    });
  }
  function apply() {
    var term = norm(q && q.value), nm = 0;
    list.querySelectorAll('.scard').forEach(function (card) {
      var okCls = !state.cls || (' ' + card.getAttribute('data-classes') + ' ').indexOf(' ' + state.cls + ' ') >= 0;
      var okMy = !state.my || card.getAttribute('data-my') === state.my;
      var okTerm = !term || norm(card.getAttribute('data-search')).indexOf(term) >= 0;
      var vis = 0;
      card.querySelectorAll('.srow').forEach(function (r) {
        var show = okCls && okMy && okTerm && (!state.col || r.getAttribute('data-color') === state.col);
        if (show && term && norm(card.querySelector('h3').textContent).indexOf(term) < 0) show = norm(r.textContent).indexOf(term) >= 0;
        r.hidden = !show; if (show) vis++;
      });
      card.hidden = vis === 0; if (vis) nm++;
    });
    if (empty) empty.classList.toggle('hide', nm > 0);
  }
  chipGroup('stock-cls', 'cls', 'data-cls');
  chipGroup('stock-my', 'my', 'data-my');
  chipGroup('stock-col', 'col', 'data-col');
  var params = new URLSearchParams(location.search);
  var pre = params.get('q');
  if (pre && q) q.value = pre;
  var preMy = (params.get('my') || '').toUpperCase();
  if (preMy) {
    var mb = document.querySelector('#stock-my button[data-my="' + preMy + '"]');
    if (mb && !mb.disabled) {
      document.querySelectorAll('#stock-my button').forEach(function (x) { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
      mb.classList.add('on'); mb.setAttribute('aria-pressed', 'true');
      state.my = preMy;
    }
  }
  if (pre || preMy) apply();
  if (q) q.addEventListener('input', apply);
})();

/* 2026-12-18 모바일 강제 다크모드 색 반전 차단: 자동 재고 빌드가 다시 <span>/<i> 단색 스와치를 내보내더라도
   1×1 단색 PNG <img> 로 바꿔 삼성 인터넷·Android Chrome 다크모드가 블랙을 흰색으로 뒤집지 못하게 한다. */
(function () {
  var cache = {};
  function crc32(buf) { var c, t = [], n; for (n = 0; n < 256; n++) { c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } var crc = 0xffffffff; for (var i = 0; i < buf.length; i++) crc = t[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8); return (crc ^ 0xffffffff) >>> 0; }
  function png(hex) {
    if (cache[hex]) return cache[hex];
    var rgb = [parseInt(hex.substr(0, 2), 16), parseInt(hex.substr(2, 2), 16), parseInt(hex.substr(4, 2), 16)];
    function chunk(type, data) { var out = [], len = data.length, i; out.push((len >>> 24) & 255, (len >>> 16) & 255, (len >>> 8) & 255, len & 255); var td = []; for (i = 0; i < 4; i++) td.push(type.charCodeAt(i)); for (i = 0; i < len; i++) td.push(data[i]); var c = crc32(td); out = out.concat(td); out.push((c >>> 24) & 255, (c >>> 16) & 255, (c >>> 8) & 255, c & 255); return out; }
    var ihdr = [0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0];
    var raw = [0, rgb[0], rgb[1], rgb[2]];
    // zlib stored block
    var z = [0x78, 0x01, 0x01, raw.length & 255, (raw.length >> 8) & 255, (~raw.length) & 255, ((~raw.length) >> 8) & 255].concat(raw);
    var a = 1, b = 0; for (var j = 0; j < raw.length; j++) { a = (a + raw[j]) % 65521; b = (b + a) % 65521; }
    var ad = ((b << 16) | a) >>> 0; z.push((ad >>> 24) & 255, (ad >>> 16) & 255, (ad >>> 8) & 255, ad & 255);
    var bytes = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].concat(chunk('IHDR', ihdr)).concat(chunk('IDAT', z)).concat(chunk('IEND', []));
    var s = ''; for (var q = 0; q < bytes.length; q++) s += String.fromCharCode(bytes[q]);
    return (cache[hex] = 'data:image/png;base64,' + btoa(s));
  }
  function fix() {
    var els = document.querySelectorAll('span.sw, i.sw, i.sint-c');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], m = /background(?:-color)?\s*:\s*(#[0-9a-fA-F]{6})/.exec(el.getAttribute('style') || '');
      if (!m) continue;
      var hex = m[1].toLowerCase(), img = document.createElement('img');
      img.className = el.className; img.src = png(hex.slice(1)); img.alt = ''; img.setAttribute('aria-hidden', 'true'); img.setAttribute('data-hex', hex);
      el.parentNode.replaceChild(img, el);
    }
  }
  try { fix(); } catch (e) {}
})();
