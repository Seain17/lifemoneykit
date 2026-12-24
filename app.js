/*!
 * 생활비 키트 — 화면 동작 (계산기 연결, 탭, 광고·쿠팡파트너스 자리 렌더링)
 * 계산 로직은 calc.js의 window.LifeCalc를 사용합니다.
 */
(function () {
  "use strict";

  var cfg = window.SITE_CONFIG || {};
  var C = window.LifeCalc;
  if (!C) return;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function num(el, fallback) {
    if (!el) return fallback || 0;
    var n = Number(el.value);
    return isFinite(n) ? n : (fallback || 0);
  }
  function fmt(n) {
    var v = Math.round(Number(n) || 0);
    var sign = v < 0 ? "-" : "";
    return sign + String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  function won(n) { return fmt(n) + "원"; }
  function pct(n, digits) {
    var d = digits === undefined ? 2 : digits;
    return ((Number(n) || 0) * 100).toFixed(d) + "%";
  }
  function setText(id, text) {
    var el = typeof id === "string" ? document.getElementById(id) : id;
    if (el) el.textContent = text;
  }
  function setHTML(id, html) {
    var el = typeof id === "string" ? document.getElementById(id) : id;
    if (el) el.innerHTML = html;
  }
  function show(el, visible) {
    if (el) el.hidden = !visible;
  }
  function bindLive(form, handler) {
    if (!form) return;
    var run = function () { try { handler(); } catch (e) { /* 화면 유지 */ } };
    form.addEventListener("input", run);
    form.addEventListener("change", run);
    form.addEventListener("submit", function (e) { e.preventDefault(); run(); });
    run();
  }

  /* =========================================================
   * 탭 (계산기 4종)
   * ========================================================= */
  function initTabs() {
    var tabs = $$(".calc-tab");
    var panels = $$(".calc-panel");
    if (!tabs.length || !panels.length) return;

    function activate(name) {
      var valid = tabs.some(function (t) { return t.getAttribute("data-target") === name; });
      var target = valid ? name : tabs[0].getAttribute("data-target");
      tabs.forEach(function (t) {
        var on = t.getAttribute("data-target") === target;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
      });
      panels.forEach(function (p) {
        var on = p.id === "panel-" + target;
        p.hidden = !on;
      });
    }

    tabs.forEach(function (tab, idx) {
      tab.addEventListener("click", function () {
        var name = tab.getAttribute("data-target");
        activate(name);
        if (history.replaceState) history.replaceState(null, "", "#" + name);
      });
      tab.addEventListener("keydown", function (e) {
        var dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!dir) return;
        e.preventDefault();
        var next = tabs[(idx + dir + tabs.length) % tabs.length];
        next.focus();
        next.click();
      });
    });

    var hashMap = {
      freelancer: "freelancer",
      salary: "salary",
      local: "local",
      "local-currency": "local",
      savings: "savings",
      loan: "savings"
    };
    function fromHash() {
      var h = (location.hash || "").replace("#", "");
      if (!hashMap[h]) return;
      var target = hashMap[h];
      activate(target);
      var panel = document.getElementById("panel-" + target);
      if (panel && panel.scrollIntoView) {
        setTimeout(function () { panel.scrollIntoView({ block: "start" }); }, 0);
      }
    }
    fromHash();
    window.addEventListener("hashchange", fromHash);
  }

  /* =========================================================
   * 1) 프리랜서 원천징수 계산기
   * ========================================================= */
  function initFreelancer() {
    var form = $("#freelancer-form");
    if (!form) return;

    bindLive(form, function () {
      var amount = num($("#fr-amount"));
      var typeKey = $("#fr-type") ? $("#fr-type").value : "business2026";
      var modeEl = $('input[name="fr-mode"]:checked');
      var netMode = modeEl && modeEl.value === "net";

      setText("fr-amount-label", netMode ? "통장 입금액 (세후)" : "계약금액 (세전)");

      var res = netMode ? C.freelanceFromNet(amount, typeKey) : C.freelanceFromGross(amount, typeKey);

      setText("fr-net", won(res.net));
      setText("fr-gross", won(res.gross));
      setText("fr-total-tax", won(res.totalTax));
      setText("fr-income-tax", won(res.incomeTax));
      setText("fr-local-tax", won(res.localTax));
      setText("fr-taxable", won(res.taxable));
      setText("fr-expense", won(res.expense));
      setText("fr-rate", pct(res.effectiveRate));

      var isOther = typeKey === "other";
      show($("#fr-taxable-row"), true);
      show($("#fr-expense-row"), isOther);
      show($("#fr-reverse-note"), netMode);
      var typeNote = isOther
        ? "일시적 강연·원고 등 기타소득: 지급액의 60%를 필요경비로 인정하고 남은 40%에 소득세 20%·지방소득세 2%를 뗍니다(지급액 기준 8.8%). 소득금액이 건별 5만 원(지급액 12만 5천 원) 이하면 세금이 없습니다."
        : (typeKey === "business2027"
          ? "2027년 1월 1일 이후 지급분부터 사업소득 원천징수는 소득세 2% + 지방소득세 0.2% = 2.2%입니다. 지급일 기준이며, 의료보건 용역 등 일부 업종은 3.3%가 유지됩니다."
          : "계속·반복적으로 제공하는 인적용역(사업소득): 2026년 12월 31일까지 지급분은 소득세 3% + 지방소득세 0.3% = 3.3%를 뗍니다.");
      setText("fr-type-note", typeNote);

      // 같은 세전 금액 기준 유형별 비교
      var rows = C.freelanceCompare(res.gross);
      var tbody = $("#fr-compare-body");
      if (tbody) {
        tbody.innerHTML = rows.map(function (r) {
          var isSel = r.type === typeKey;
          return '<tr class="' + (isSel ? "is-selected" : "") + '">' +
            "<th scope=\"row\">" + (C.FREELANCE_TYPES[r.type].shortLabel) + (isSel ? " <span class=\"badge\">선택</span>" : "") + "</th>" +
            "<td>" + won(r.totalTax) + "</td>" +
            "<td>" + won(r.net) + "</td>" +
            "</tr>";
        }).join("");
      }
    });
  }

  /* =========================================================
   * 2) 연봉·월급 실수령액 계산기
   * ========================================================= */
  function initSalary() {
    var form = $("#salary-form");
    if (!form) return;

    bindLive(form, function () {
      var mode = $("#sal-mode") ? $("#sal-mode").value : "annual";
      var amount = num($("#sal-amount"));
      var dependents = num($("#sal-dependents"), 1);
      var taxFree = num($("#sal-taxfree"), 0);

      setText("sal-amount-label", mode === "monthly" ? "월급 (세전, 월)" : "연봉 (세전, 연)");

      var r = C.calcSalary({
        mode: mode,
        amount: amount,
        dependents: dependents,
        monthlyTaxFree: taxFree
      });

      setText("sal-net-monthly", won(r.monthlyNet));
      setText("sal-net-annual", won(r.annualNet));
      setText("sal-gross-monthly", won(r.monthlyGross));
      setText("sal-pension", won(r.pensionMonthly));
      setText("sal-health", won(r.healthMonthly));
      setText("sal-longterm", won(r.longTermMonthly));
      setText("sal-employment", won(r.employmentMonthly));
      setText("sal-insurance", won(r.insuranceMonthly));
      setText("sal-income-tax", won(r.monthlyIncomeTax));
      setText("sal-local-tax", won(r.monthlyLocalTax));
      setText("sal-total-deduction", won(r.monthlyDeduction));
      setText("sal-taxbase", won(r.taxBase));
      setText("sal-annual-tax", won(r.annualIncomeTax));
      setText("sal-rate", pct(r.deductionRate));
    });
  }

  /* =========================================================
   * 3) 지역화폐·온누리상품권 절약 계산기
   * ========================================================= */
  function initLocal() {
    var form = $("#local-form");
    if (!form) return;

    bindLive(form, function () {
      var r = C.calcLocalCurrency({
        monthlySpend: num($("#lc-spend")),
        localRate: num($("#lc-rate"), 10),
        localCap: num($("#lc-local-cap"), 0),
        onnuriRate: num($("#lc-onnuri-rate"), 7),
        onnuriCap: num($("#lc-onnuri-cap"), 0)
      });

      setText("lc-local-monthly", won(r.local.monthly));
      setText("lc-local-yearly", won(r.local.yearly));
      setText("lc-local-rate-chip", pct(r.local.rate, 1) + " 할인");
      setText("lc-local-spend-note", "월 " + won(r.local.appliedSpend) + " 기준" + (r.local.cap > 0 && r.spend > r.local.cap ? " (한도 " + won(r.local.cap) + " 적용)" : ""));

      setText("lc-onnuri-monthly", won(r.onnuri.monthly));
      setText("lc-onnuri-yearly", won(r.onnuri.yearly));
      setText("lc-onnuri-rate-chip", pct(r.onnuri.rate, 1) + " 할인");
      setText("lc-onnuri-spend-note", "월 " + won(r.onnuri.appliedSpend) + " 기준" + (r.onnuri.cap > 0 && r.spend > r.onnuri.cap ? " (한도 " + won(r.onnuri.cap) + " 적용)" : ""));

      var localBetter = r.better === "local";
      setText("lc-better-title", localBetter ? "지역화폐가 더 유리해요" : "온누리상품권이 더 유리해요");
      setText("lc-better-desc", r.diffMonthly === 0
        ? "두 상품의 월 절약액이 같아요. 자주 가는 가게에서 쓸 수 있는 쪽을 고르세요."
        : "월 " + won(r.diffMonthly) + " · 연 " + won(r.diffYearly) + " 차이입니다. 두 상품은 구매 한도가 따로 있어 쓰는 곳에 맞춰 나눠 쓸 수 있어요.");
    });
  }

  /* =========================================================
   * 4) 예적금 · 대출 계산기
   * ========================================================= */
  function initSavingsTabs() {
    var subTabs = $$(".calc-subtab");
    var subPanels = $$(".calc-subpanel");
    if (!subTabs.length || !subPanels.length) return;
    subTabs.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var name = btn.getAttribute("data-subtab");
        subTabs.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        subPanels.forEach(function (p) {
          p.hidden = p.id !== "sub-" + name;
        });
      });
    });
  }

  function initSavings() {
    var form = $("#savings-form");
    if (!form) return;

    bindLive(form, function () {
      var product = $("#sv-product") ? $("#sv-product").value : "deposit";
      var amount = num($("#sv-amount"));
      var rate = num($("#sv-rate"));
      var months = num($("#sv-months"), 12);
      var compound = $("#sv-compound") ? $("#sv-compound").checked : false;
      var taxMode = $("#sv-tax") ? $("#sv-tax").value : "general";

      setText("sv-amount-label", product === "installment" ? "월 납입액" : "예치 원금");

      var r = C.calcSavings({
        product: product,
        amount: amount,
        annualRate: rate,
        months: months,
        compound: compound,
        taxMode: taxMode
      });

      setText("sv-maturity", won(r.maturity));
      setText("sv-principal", won(r.principal) + (product === "installment" ? " (월 " + won(amount) + " × " + r.months + "개월)" : ""));
      setText("sv-interest", won(r.interestBeforeTax));
      setText("sv-tax-amount", won(r.tax) + " (" + pct(r.taxRate, 1) + ")");
      setText("sv-incometax", won(r.incomeTaxPart));
      setText("sv-localtax", won(r.localTaxPart));
      show($("#sv-tax-split"), taxMode === "general");
      setText("sv-aftertax", won(r.afterTaxInterest));
      setText("sv-effective", pct(r.effectiveAnnualRate, 2) + " (세후, 연 환산)");
    });
  }

  function initLoan() {
    var form = $("#loan-form");
    if (!form) return;

    var methodLabels = {
      equalTotal: { name: "원리금균등", monthly: "월 상환액 (매달 동일)" },
      equalPrincipal: { name: "원금균등", monthly: "첫 달 상환액 (매달 감소)" },
      bullet: { name: "만기일시", monthly: "월 이자 (만기에 원금 상환)" }
    };
    var methodDescs = {
      equalTotal: "매달 원금과 이자를 합친 금액을 똑같이 냅니다. 초기에는 이자 비중이 크고 후반으로 갈수록 원금 비중이 커집니다. 가장 일반적인 방식이에요.",
      equalPrincipal: "매달 원금을 똑같이 갚고, 남은 원금에 대한 이자를 더해 냅니다. 첫 달 부담이 가장 크지만 매달 줄어들고, 총 이자는 원리금균등보다 적어요.",
      bullet: "기간 동안 이자만 내다가 만기에 원금을 한 번에 갚습니다. 매달 부담은 적지만 총 이자는 가장 많아요."
    };

    bindLive(form, function () {
      var method = $("#ln-method") ? $("#ln-method").value : "equalTotal";
      var r = C.calcLoan({
        principal: num($("#ln-principal")),
        annualRate: num($("#ln-rate")),
        months: num($("#ln-months"), 12),
        method: method
      });

      var info = methodLabels[method] || methodLabels.equalTotal;
      setText("ln-monthly-label", info.monthly);
      setText("ln-monthly", won(r.monthlyPayment));
      setText("ln-first", won(r.firstPayment));
      setText("ln-last", won(r.lastPayment));
      setText("ln-interest", won(r.totalInterest));
      setText("ln-total", won(r.totalPayment));
      setText("ln-desc", methodDescs[method] || "");
    });
  }

  /* =========================================================
   * 광고 자리 (AdSense)
   * ========================================================= */
  function initAds() {
    var legacy = cfg.adsense || {};
    var clientId = String(cfg.ADSENSE_CLIENT_ID || legacy.clientId || "").trim();
    var slots = cfg.ADSENSE_SLOTS || legacy.slots || {};
    var adEls = $$("[data-ad]");
    var anyLive = false;

    adEls.forEach(function (el) {
      var key = el.getAttribute("data-ad");
      var slot = String(slots[key] || "").trim();
      if (!clientId || !slot) return;
      anyLive = true;
      el.classList.add("ad-live");
      el.innerHTML = "";
      var ins = document.createElement("ins");
      ins.className = "adsbygoogle";
      ins.style.display = "block";
      ins.setAttribute("data-ad-client", clientId);
      ins.setAttribute("data-ad-slot", slot);
      ins.setAttribute("data-ad-format", "auto");
      ins.setAttribute("data-full-width-responsive", "true");
      el.appendChild(ins);
    });

    if (!anyLive) return;

    // 정적 HTML <head>에 이미 AdSense 스크립트가 있으면 중복 삽입하지 않는다.
    var existing = document.querySelector('script[src*="adsbygoogle.js"]');
    if (!existing) {
      var s = document.createElement("script");
      s.async = true;
      s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(clientId);
      s.crossOrigin = "anonymous";
      document.head.appendChild(s);
    }

    // <ins>마다 한 번씩 push해야 여러 슬롯이 모두 채워진다.
    $$("ins.adsbygoogle").forEach(function (ins) {
      if (ins.dataset.pushed) return;
      ins.dataset.pushed = "1";
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch (e) { /* 광고 스크립트가 막혀도 사이트는 동작 */ }
    });
  }

  /* =========================================================
   * 쿠팡파트너스 자리
   * ========================================================= */
  function initCoupang() {
    var cp = cfg.coupang || {};
    var items = Array.isArray(cfg.COUPANG_ITEMS) ? cfg.COUPANG_ITEMS : (Array.isArray(cp.items) ? cp.items : []);
    var enabled = cfg.COUPANG_ENABLED === true || cp.enabled === true;
    var slots = $$("[data-coupang-slot]");

    slots.forEach(function (el) {
      var idx = Number(el.getAttribute("data-coupang-slot")) || 0;
      var item = items[idx];
      if (!item || !item.url || !String(item.url).trim()) return;

      var url = String(item.url).trim();
      if (!/^https?:\/\//i.test(url)) return;

      var a = document.createElement("a");
      a.className = "cp-card is-live";
      a.href = url;
      a.target = "_blank";
      a.rel = "sponsored nofollow noopener";

      var tag = document.createElement("span");
      tag.className = "cp-tag";
      tag.textContent = item.tag || "추천";
      a.appendChild(tag);

      var title = document.createElement("strong");
      title.className = "cp-title";
      title.textContent = item.title || "추천 상품";
      a.appendChild(title);

      var desc = document.createElement("span");
      desc.className = "cp-desc";
      desc.textContent = item.desc || "";
      a.appendChild(desc);

      var cta = document.createElement("span");
      cta.className = "cp-cta";
      cta.textContent = "쿠팡에서 보기 →";
      a.appendChild(cta);

      el.innerHTML = "";
      el.appendChild(a);
    });

    var active = items.some(function (i) { return i && i.url && String(i.url).trim(); });
    var disclosureText = cfg.COUPANG_DISCLOSURE || cp.disclosure || "이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.";
    $$("[data-coupang-disclosure]").forEach(function (el) {
      el.textContent = disclosureText;
      el.hidden = !(active || enabled);
    });
  }

  function boot() {
    initTabs();
    initFreelancer();
    initSalary();
    initLocal();
    initSavingsTabs();
    initSavings();
    initLoan();
    initAds();
    initCoupang();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
