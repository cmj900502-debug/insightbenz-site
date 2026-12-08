/* 포커스 모델 (focus.html) — benefit selector: highlights applicable benefit sections. No price calculation. */
(function () {
  var box = document.getElementById('benefit-selector'); if (!box) return;
  var out = document.getElementById('benefit-out');
  var MSG = {
    car: { benz: '지금 메르세데스-벤츠를 타고 계시면 ‘메르세데스-벤츠 재구매 할인’(차종별 +1% 또는 +2%, 마이바흐 S 680·GLS 600 최대 +9%) 대상일 수 있습니다. 타시던 메르세데스-벤츠를 인증중고차로 파시면 +1% 추가.',
           other: '타 프리미엄 브랜드를 타고 계시면 GLC·GLE ‘타 브랜드 보유 할인’ +1%, 마이바흐 S 680·GLS 600 은 +7% 대상일 수 있습니다.',
           none: '보유 차량 조건 없이도 차종별 현금 할인과 이달 상향된 할인을 받으실 수 있습니다.' },
    pay: { cash: '현금 구매: 모델별 현금 할인과 골든타임 사은품(계약 후 7일 이내 완납 시)을 확인하세요.',
           fin: '금융 구매: 모델별 ‘메르세데스-벤츠 금융 이용 시 추가 할인’과 무이자 할부(24개월 또는 24·36개월, 대상 모델)를 확인하세요.',
           rent: '장기렌트: 모델별 장기렌트 추가 할인(최대 +6%)과 전기차 충전 바우처를 확인하세요.' }
  };
  function val(n) { var r = box.querySelector('input[name="' + n + '"]:checked'); return r ? r.value : ''; }
  function apply() {
    var car = val('car'), pay = val('pay');
    document.querySelectorAll('.case[data-case]').forEach(function (c) {
      var on = (car === 'benz' && (c.dataset.case === 'benz' || c.dataset.case === 'tradein')) || (car === 'other' && c.dataset.case === 'other');
      c.classList.toggle('on', on); c.classList.toggle('dim', car !== 'none' && !on);
    });
    document.querySelectorAll('[data-pay]').forEach(function (s) { s.classList.toggle('pay-on', s.dataset.pay === pay); });
    if (out) out.textContent = MSG.car[car] + ' ' + MSG.pay[pay];
  }
  box.addEventListener('change', apply); apply();
})();

/* 이달의 포커스 할인(#focus-guide): 안내 카드 아래 고정 바로가기 칩 · S-Class 포스터 더보기 접기.
   JS가 없으면 칩은 숨고 포스터는 전체가 보임(접힘은 .fg-js 에서만). 포스터를 바꾸면 build/focus_overview.py 의 FOLD 를 같이 고친다. */
(function () {
  var list = document.querySelector('#focus-guide .fp-list'); if (!list) return;
  var root = document.documentElement; root.classList.add('fg-js');
  var quick = list.querySelector('.fg-quick'), stick = list.querySelector('.fg-stick');
  var clip = document.getElementById('fg-sclass-clip');
  var btn = clip && clip.parentNode.querySelector('.fg-more button');
  function px(name, d) { var v = parseFloat(getComputedStyle(root).getPropertyValue(name)); return isNaN(v) ? d : v; }
  /* S-Class 더보기 */
  if (clip && btn) {
    var ratio = (parseFloat(clip.getAttribute('data-fold')) || 0) / (parseFloat(clip.getAttribute('data-w')) || 1);
    var fig = clip.closest('figure');
    var collapse = function () { clip.classList.add('is-collapsed'); clip.style.maxHeight = Math.round(clip.clientWidth * ratio) + 'px'; btn.textContent = 'S-Class 안내 더보기 ↓'; btn.setAttribute('aria-expanded', 'false'); };
    var expand = function () { clip.classList.remove('is-collapsed'); clip.style.maxHeight = ''; btn.textContent = '접기 ↑'; btn.setAttribute('aria-expanded', 'true'); };
    if (ratio > 0) {
      collapse();
      btn.addEventListener('click', function () {
        if (clip.classList.contains('is-collapsed')) expand();
        else { collapse(); if (fig) fig.scrollIntoView({ block: 'start' }); }
      });
      window.addEventListener('resize', function () { if (clip.classList.contains('is-collapsed')) collapse(); });
    }
  }
  /* 고정 칩: 카드가 헤더 밑으로 사라지면 표시, 지금 보는 항목 강조, 칩 높이를 anchor 여백(--fg-chip)에 반영 */
  if (!quick || !stick) return;
  var chips = stick.querySelector('.fg-chips');
  var links = [].slice.call(stick.querySelectorAll('a'));
  var ids = links.map(function (a) { return a.getAttribute('href').slice(1); });
  function update() {
    var hh = px('--hh', 104);
    stick.classList.toggle('is-show', quick.getBoundingClientRect().bottom <= hh + 4);
    var h = chips.offsetHeight; if (h) root.style.setProperty('--fg-chip', h + 'px');
    var best = null, line = hh + (h || 66) + 44;
    ids.forEach(function (id) { var el = document.getElementById(id); if (el && el.getBoundingClientRect().top <= line) best = id; });
    links.forEach(function (a) { a.classList.toggle('is-on', a.getAttribute('href') === '#' + best); });
  }
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
})();
