(function () {
  const won = (n) => Number(n).toLocaleString('ko-KR') + '원';
  const pct = (r) => (Math.round(Number(r) * 1000) / 10).toFixed(1) + '%';
  const $ = (id) => document.getElementById(id);
  const IMG = 'assets/img/models/';
  let data = null;

  function currentModel() {
    return data.models.find((m) => m.id === $('model').value) || data.models[0];
  }

  function findQuote(model) {
    const term = Number($('term').value);
    const km = Number($('km').value);
    const deposit_pct = Number($('deposit').value);
    const prepay_pct = Number($('prepay').value);
    return model.quotes.find(
      (q) => q.term === term && q.km === km && q.deposit_pct === deposit_pct && q.prepay_pct === prepay_pct
    ) || null;
  }

  function selectModel(id) {
    $('model').value = id;
    document.querySelectorAll('.llq-card').forEach((c) => {
      c.setAttribute('aria-pressed', c.dataset.id === id ? 'true' : 'false');
    });
    render();
    const dash = document.getElementById('llq-dash');
    if (dash && window.matchMedia('(max-width:900px)').matches) {
      dash.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  }

  function renderCards() {
    const box = $('llq-cards');
    box.innerHTML = '';
    data.models.forEach((m) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'llq-card';
      btn.dataset.id = m.id;
      btn.setAttribute('aria-pressed', m.id === $('model').value ? 'true' : 'false');
      btn.innerHTML =
        '<img src="' + IMG + m.image + '-560.webp" alt="">' +
        '<div class="b"><p class="my">' + m.my + '</p><h3>' + m.name + '</h3>' +
        '<p class="price"><s>' + won(m.list_price) + '</s>' + won(m.sale_price) + '</p>' +
        '<p class="from">월 ' + Number(m.min_monthly).toLocaleString('ko-KR') + '원~</p></div>';
      btn.addEventListener('click', () => selectModel(m.id));
      box.appendChild(btn);
    });
  }

  function render() {
    if (!data) return;
    const m = currentModel();
    $('car-name').textContent = m.name;
    $('car-meta').textContent = m.my + ' · ' + m.fuel;
    $('car-ko').textContent = m.name_ko + ' · 당사명의';
    const img = $('car-img');
    img.src = IMG + m.image + '-560.webp';
    img.alt = m.name_ko + ' 외관';

    $('term-val').textContent = $('term').value + '개월';
    $('km-val').textContent = Number($('km').value).toLocaleString('ko-KR') + ' km';
    $('dep-val').textContent = $('deposit').value + '%';
    $('pre-val').textContent = $('prepay').value + '%';

    const ratePct = Math.round(m.discount_rate * 1000) / 10;
    $('list-price').innerHTML = '<span class="was">' + won(m.list_price) + '</span>' + won(m.sale_price);
    $('sale-price').textContent = won(m.sale_price);
    $('disc-line').textContent =
      'KB·하나캐피탈 고잔가 전용 현금 ' + ratePct + '%(' + won(m.discount_amount) + ')가 이미 반영된 금액입니다. 정가 ' +
      won(m.list_price) + ' → 판매가 ' + won(m.sale_price) + '.';

    document.querySelectorAll('.llq-card').forEach((c) => {
      c.setAttribute('aria-pressed', c.dataset.id === m.id ? 'true' : 'false');
    });

    const q = findQuote(m);
    const box = $('result');
    if (!q) {
      box.classList.add('is-empty');
      $('monthly').innerHTML = '이 조합은 한도를 넘어 견적을 낼 수 없습니다';
      $('monthly').className = 'pay';
      $('monthly-note').textContent = '보증금·선납금 비율을 낮추면 월 납입료를 확인할 수 있습니다. 숫자를 추정하지 않습니다.';
      $('rv-amt').textContent = '—';
      $('rv-rate').textContent = '—';
      return;
    }
    box.classList.remove('is-empty');
    $('monthly').className = 'pay num';
    $('monthly').innerHTML = Number(q.monthly).toLocaleString('ko-KR') + '<small>원 / 월</small>';
    $('monthly-note').textContent = '월 리스료와 동일 · 자동차세 미포함 · 할인 반영 기준';
    $('rv-amt').textContent = won(q.residual);
    $('rv-rate').textContent = pct(q.residual_rate);
  }

  fetch('data/lowest-lease-quotes.json?v=e9f7117771', { cache: 'no-store' })
    .then((r) => r.json())
    .then((d) => {
      data = d;
      const sel = $('model');
      d.models.forEach((m) => {
        const o = document.createElement('option');
        o.value = m.id;
        o.textContent = m.my + ' ' + m.name + ' · 월 ' + Number(m.min_monthly).toLocaleString('ko-KR') + '원~';
        sel.appendChild(o);
      });
      sel.value = 'e300-4matic-exclusive-27my';
      renderCards();
      ['model', 'term', 'km', 'deposit', 'prepay'].forEach((id) => $(id).addEventListener('input', render));
      render();
    })
    .catch(() => {
      $('monthly').textContent = '견적 자료를 불러오지 못했습니다';
    });
})();
