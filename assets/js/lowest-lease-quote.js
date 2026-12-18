(function () {
  const JSON_URL = "data/lowest-lease-quotes.json?v=a33622f84a";
  const won = (n) => Number(n).toLocaleString("ko-KR") + "원";
  const wonN = (n) => Number(n).toLocaleString("ko-KR");
  const pct = (r) => (Math.round(Number(r) * 1000) / 10).toFixed(1) + "%";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));


  /** 데이터 my만 사용. "26MY" → "MY26" (사이트 표기와 동일). 없으면 빈 문자열. */
  function myLabel(m) {
    const raw = (m && m.my != null) ? String(m.my).trim() : "";
    if (!raw) return "";
    const a = raw.match(/^(\d{2})MY$/i);
    if (a) return a[1] + "년식";
    const b = raw.match(/^MY\s*(\d{2})$/i);
    if (b) return b[1] + "년식";
    return raw;
  }

  /* 보증금·선납금: 차량판매금액(할인 반영가) × 비율, 1,000원 단위 올림. 0%는 0원. */
  function excelRoundupThousand(x) {
    if (x <= 0) return 0;
    return Math.ceil(x / 1000 - 1e-12) * 1000;
  }
  function saleShare(sale, pct) {
    if (!pct) return 0;
    return excelRoundupThousand(sale * (pct / 100));
  }
  const approx = (n) => "≈ " + won(n);

  const seriesOf = (m) => {
    const s = (m.name + " " + m.name_ko).toUpperCase();
    if (s.includes("S-클래스") || s.includes("S 63") || m.image === "s-class") return "S";
    if (s.includes("GLS")) return "GLS";
    if (s.includes("GLE")) return "GLE";
    if (s.includes("GLC")) return "GLC";
    if (s.includes("GLB")) return "GLB";
    if (s.includes("E-클래스") || /\bE \d/.test(m.name) || s.includes("E 53")) return "E";
    return "기타";
  };

  function findQuote(model, term, km, dep, pre) {
    return model.quotes.find(
      (q) => q.term === term && q.km === km && q.deposit_pct === dep && q.prepay_pct === pre
    ) || null;
  }

  const DEFAULT_TERM = 60;
  const DEFAULT_KM = 10000;
  const DEFAULT_DEP = 20;
  const DEFAULT_PRE = 0;

  let data = null;
  let series = "전체";
  let term = DEFAULT_TERM;
  let km = DEFAULT_KM;
  let openId = null;
  let dep = DEFAULT_DEP;
  let pre = DEFAULT_PRE;

  function chipRow(rowId, values, format, current, onpick) {
    const box = document.querySelector("#" + rowId + " .chips");
    box.innerHTML = "";
    values.forEach((v) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = format(v);
      b.setAttribute("aria-pressed", v === current ? "true" : "false");
      b.addEventListener("click", () => onpick(v));
      box.appendChild(b);
    });
  }

  function detailSegs(m, q) {
    const depAmt = saleShare(m.sale_price, dep);
    const preAmt = saleShare(m.sale_price, pre);
    const mk = (label, values, current, kind) => {
      const wrap = document.createElement("div");
      wrap.className = "llq-dseg";
      const b = document.createElement("b");
      b.textContent = label;
      wrap.appendChild(b);
      const steps = m.pct_steps || [0, 10, 20, 30];
      values.forEach((v) => {
        const amt = saleShare(m.sale_price, v);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.setAttribute("aria-pressed", v === current ? "true" : "false");
        if (steps.indexOf(v) < 0) {
          btn.disabled = true;
          btn.className = "is-off";
          btn.setAttribute("aria-label", label + " " + v + "% 견적 미제공");
          btn.innerHTML = '<span class="pct">' + v + '%</span><span class="amt">미제공</span>';
          wrap.appendChild(btn);
          return;
        }
        const otherQ = kind === "dep" ? findQuote(m, term, km, v, pre) : findQuote(m, term, km, dep, v);
        if (!otherQ) btn.className = "is-over";
        btn.setAttribute("aria-label", label + " " + v + "% " + approx(amt) + (otherQ ? "" : " (현재 조합은 한도 초과)"));
        btn.innerHTML = '<span class="pct">' + v + '%</span><span class="amt">' + approx(amt) + '</span>';
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (kind === "dep") dep = v;
          else pre = v;
          renderList();
        });
        wrap.appendChild(btn);
      });
      return wrap;
    };
    const box = document.createElement("div");
    box.className = "llq-detail is-open" + (q ? "" : " is-empty");
    box.setAttribute("role", "region");
    const my = myLabel(m);
    box.setAttribute("aria-label", m.name + (my ? " " + my : "") + " 견적 상세");

    const pay = document.createElement("p");
    pay.className = "pay num";
    if (!q) {
      pay.textContent = "한도 초과";
    } else {
      pay.innerHTML = wonN(q.monthly) + "<small>원 / 월</small>";
    }
    box.appendChild(pay);

    const note = document.createElement("p");
    note.className = "note";
    note.style.margin = "0";
    if (!q) {
      note.textContent = "선택한 보증금·선납금 조합은 한도를 초과해 견적이 제공되지 않습니다. 비율을 낮춰 주세요.";
    } else {
      const ratePct = Math.round(m.discount_rate * 1000) / 10;
      note.textContent =
        "잔가 " + won(q.residual) + " (" + pct(q.residual_rate) + ") · 정가 " + won(m.list_price) +
        " → 할인 " + won(m.discount_amount) + " → 판매가 " + won(m.sale_price) +
        " (고잔가 전용 현금 " + ratePct + "% 반영)";
    }
    box.appendChild(note);

    const cond = document.createElement("p");
    cond.className = "note";
    cond.style.margin = "4px 0 0";
    cond.textContent = term + "개월 · 연 " + Number(km).toLocaleString("ko-KR") + " km · 자동차세 미포함 · " +
      (m.bond_included ? "등록세·취득세·공채 포함" : "등록세·취득세 포함 · 공채 불포함");
    box.appendChild(cond);

    box.appendChild(mk("보증금", data.deposit_pcts, dep, "dep"));
    box.appendChild(mk("선납금", data.prepay_pcts, pre, "pre"));
    if ((m.pct_steps || []).indexOf(5) < 0) {
      const stepNote = document.createElement("p");
      stepNote.className = "note";
      stepNote.style.margin = "8px 0 0";
      stepNote.textContent = "이 트림은 보증금·선납금을 0·10·20·30% 단위로만 안내합니다(5% 단위 견적 미제공).";
      box.appendChild(stepNote);
    }

    const sum = document.createElement("p");
    sum.className = "llq-sum";
    sum.textContent = "보증금 " + dep + "% · " + approx(depAmt) + " + 선납금 " + pre + "% · " + approx(preAmt) + " = 합계 " + approx(depAmt + preAmt) + " (판매가 기준)";
    box.appendChild(sum);

    const partner = document.createElement("p");
    partner.className = "note";
    partner.style.margin = "10px 0 0";
    partner.textContent = "메르세데스 공식파트너 차민재 팀장 · KB캐피탈 운용리스";
    box.appendChild(partner);

    const cta = document.createElement("a");
    cta.className = "btn";
    cta.href = "consult.html";
    cta.textContent = "상담 신청";
    box.appendChild(cta);
    return box;
  }

  function renderList() {
    const models = data.models.filter((m) => series === "전체" || seriesOf(m) === series);
    const rows = models.map((m) => {
      const q = findQuote(m, term, km, dep, pre);
      return { m, q, monthly: q ? q.monthly : Infinity };
    }).sort((a, b) => a.monthly - b.monthly);

    const box = document.getElementById("llq-list");
    box.innerHTML = "";
    if (!rows.length) {
      box.innerHTML = '<li class="llq-empty" style="padding:16px 0">해당 차종이 없습니다.</li>';
      return;
    }

    rows.forEach((row, i) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("aria-expanded", row.m.id === openId ? "true" : "false");
      const listPay = row.q
        ? '<span class="llq-pay">' + wonN(row.q.monthly) + "<small>원</small></span>"
        : '<span class="llq-empty">한도 초과</span>';
      const my = myLabel(row.m);
      let sub = esc(row.m.name_ko) + " · 판매가 " + won(row.m.sale_price);
      if (row.m.id === openId) {
        const dAmt = saleShare(row.m.sale_price, dep);
        const pAmt = saleShare(row.m.sale_price, pre);
        sub += " · 보증금 " + dep + "% " + approx(dAmt) + " · 선납금 " + pre + "% " + approx(pAmt);
      }
      btn.innerHTML =
        '<span class="llq-rank">' + (i + 1) + "</span>" +
        "<span><span class=\"llq-name\">" + esc(row.m.name) +
        (my ? ' <span class="llq-my">' + esc(my) + "</span>" : "") +
        "</span>" +
        '<p class="llq-sub">' + sub + "</p></span>" + listPay;
      btn.addEventListener("click", () => {
        if (openId === row.m.id) {
          openId = null;
        } else {
          openId = row.m.id;
        }
        renderList();
      });
      li.appendChild(btn);
      if (openId === row.m.id) li.appendChild(detailSegs(row.m, row.q));
      box.appendChild(li);
    });
  }

  function renderBar() {
    chipRow("row-series", ["전체", "E", "GLB", "GLC", "GLE", "GLS", "S"], (v) => v, series, (v) => {
      series = v; openId = null; dep = DEFAULT_DEP; pre = DEFAULT_PRE; renderBar(); renderList();
    });
    chipRow("row-term", data.terms, (v) => v + "개월", term, (v) => {
      term = v; openId = null; dep = DEFAULT_DEP; pre = DEFAULT_PRE; renderBar(); renderList();
    });
    chipRow("row-km", data.kms, (v) => (v / 10000) + "만", km, (v) => {
      km = v; openId = null; dep = DEFAULT_DEP; pre = DEFAULT_PRE; renderBar(); renderList();
    });
  }

  fetch(JSON_URL, { cache: "no-store" })
    .then((r) => {
      if (!r.ok) throw new Error("load");
      return r.json();
    })
    .then((d) => {
      data = d;
      renderBar();
      renderList();
    })
    .catch(() => {
      const box = document.getElementById("llq-list");
      if (box) box.textContent = "견적 자료를 불러오지 못했습니다.";
    });
})();
