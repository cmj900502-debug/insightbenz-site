/* 포커스 모델 (focus.html) — benefit selector: highlights applicable benefit sections. No price calculation. */
(function () {
  var box = document.getElementById('benefit-selector'); if (!box) return;
  var out = document.getElementById('benefit-out');
  var MSG = {
    car: { benz: '현재 벤츠 차량을 운행 중이시라면 차종별로 1~2%의 재구매 우대가 더해지며, 마이바흐 S 680·GLS 600은 최대 9%까지 적용됩니다. 타시던 벤츠를 인증중고차로 정리하시면 1%를 추가로 챙기실 수 있어요.',
           other: '다른 프리미엄 수입차나 국산 프리미엄 차량을 보유 중이시라면 GLC·GLE 구매 시 1%, 마이바흐 S 680·GLS 600은 7%의 브랜드 전환 우대가 준비되어 있습니다.',
           none: '기존 보유 차량 조건에 해당하지 않으셔도 차종별 기본 혜택과 이달 조건이 좋아진 추천 모델 혜택을 그대로 받아보실 수 있습니다.' },
    pay: { cash: '현금 구매를 고려 중이시라면 1월에 적용되는 차종별 현금 혜택과 보유 차량에 따른 추가 우대를 함께 비교해 보세요.',
           fin: '벤츠 파이낸셜을 활용하시면 추가 혜택이 한 번 더 더해지고, 대상 차종은 24개월 또는 24·36개월 무이자 할부로 월 부담을 낮추실 수 있습니다.',
           rent: '장기렌트로 진행하시면 차종별 최대 6%의 렌트 전용 추가 혜택과 전기차 충전 바우처까지 함께 안내해 드립니다.' }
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

/* 이달의 포커스 모델(#focus-guide): 안내 카드 아래 고정 바로가기 칩 · S-Class 포스터 더보기 접기.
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
