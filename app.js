/*!
 * 생활비 키트 — 화면 동작
 *  - 계산기 4종 연결 (계산 로직은 calc.js의 window.LifeCalc)
 *  - 계산기 탭 · 서브탭 · 퀵 런처 · 원탭 금액 프리셋
 *  - 결과 비율 막대 · 핵심 비교 한 줄 · 전환 CTA
 *  - 광고(AdSense) · 쿠팡파트너스 자리 렌더링
 */
(function () {
  "use strict";

  var cfg = window.SITE_CONFIG || {};
  var C = window.LifeCalc;
  if (!C) return;

  var currentCalc = "freelancer";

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

  /* 금액 입력 ↔ 슬라이더 동기화 */
  function syncRangeStates() {
    $$("[data-range-for]").forEach(function (range) {
      var target = document.getElementById(range.getAttribute("data-range-for"));
      if (!target) return;
      var min = Number(range.min), max = Number(range.max);
      var val = Number(target.value);
      if (!isFinite(val)) val = min;
      if (val < min) val = min;
      if (val > max) val = max;
      range.value = val;
      var p = max > min ? (val - min) / (max - min) * 100 : 0;
      range.style.setProperty("--pct", p.toFixed(1) + "%");
    });
  }

  /* 결과 카드가 화면보다 길면 스티키 고정을 해제해 내부 스크롤이 생기지 않게 한다 */
  function syncStickyResults() {
    var wide = window.innerWidth > 960;
    var limit = window.innerHeight - 176;
    $$(".calc-result").forEach(function (el) {
      var isTall = !wide || (el.scrollHeight > limit);
      el.classList.toggle("is-tall", isTall);
    });
  }

  function initRanges() {
    $$("[data-range-for]").forEach(function (range) {
      var target = document.getElementById(range.getAttribute("data-range-for"));
      if (!target) return;
      range.addEventListener("input", function () {
        var min = Number(range.min), max = Number(range.max);
        var val = Number(range.value);
        target.value = val;
        var p = max > min ? (val - min) / (max - min) * 100 : 0;
        range.style.setProperty("--pct", p.toFixed(1) + "%");
        target.dispatchEvent(new Event("input", { bubbles: true }));
      });
    });
    syncRangeStates();
  }

  /* 결과 숫자가 바뀔 때 살짝 튀는 효과 (첫 렌더링에서는 생략) */
  function flash(el) {
    if (!el) return;
    el.classList.remove("is-pop");
    void el.offsetWidth;
    el.classList.add("is-pop");
  }
  function flashOnChange(form, el) {
    if (!form) return;
    if (form.getAttribute("data-ready") === "1") flash(el);
    else form.setAttribute("data-ready", "1");
  }

  /* 도넛 차트 — [ [CSS색, 비율], ... ] 로 conic-gradient 갱신 */
  function setDonut(id, segments) {
    var el = document.getElementById(id);
    if (!el) return;
    var acc = 0;
    var stops = segments.map(function (s) {
      var from = acc * 100;
      acc += Math.max(0, Number(s[1]) || 0);
      return s[0] + " " + from.toFixed(2) + "% " + Math.min(100, acc * 100).toFixed(2) + "%";
    });
    if (acc < 1) stops.push("var(--line) " + (acc * 100).toFixed(2) + "% 100%");
    el.style.background = "conic-gradient(" + stops.join(", ") + ")";
  }

  /* 비율 막대 세그먼트 너비 설정 (0보다 크면 최소 두께 보장) */
  function setBar(id, ratio) {
    var el = document.getElementById(id);
    if (!el) return;
    var r = Math.max(0, Math.min(1, Number(ratio) || 0));
    var p = r * 100;
    el.style.width = p.toFixed(2) + "%";
    el.style.minWidth = (p > 0 && p < 1.5) ? "5px" : "0";
    el.style.opacity = p > 0 ? "1" : "0";
  }

  /* =========================================================
   * 계산기 메타 · 금액 프리셋
   * ========================================================= */
  var CALC_META = {
    freelancer: { name: "프리랜서 원천징수" },
    salary: { name: "연봉 실수령액" },
    local: { name: "지역화폐·온누리" },
    savings: { name: "예적금·대출" }
  };

  var PRESET_MAP = {
    freelancer: { input: "fr-amount", calc: "freelancer" },
    salary: { input: "sal-amount", calc: "salary" },
    local: { input: "lc-spend", calc: "local" },
    "savings-deposit": { input: "sv-amount", calc: "savings", subtab: "savings" },
    "savings-loan": { input: "ln-principal", calc: "savings", subtab: "loan" }
  };

  function presetList(group) {
    var qp = cfg.QUICK_PRESETS || {};
    if (group === "savings-deposit") return (qp.savings && qp.savings.deposit) || [];
    if (group === "savings-loan") return (qp.savings && qp.savings.loan) || [];
    return qp[group] || [];
  }

  function getHeroPresets(calc) {
    if (calc === "savings") {
      var out = [];
      presetList("savings-deposit").forEach(function (p) {
        out.push({ group: "savings-deposit", label: p.label, value: p.value });
      });
      presetList("savings-loan").forEach(function (p) {
        if (p.hero) out.push({ group: "savings-loan", label: p.label, value: p.value });
      });
      return out;
    }
    return presetList(calc).map(function (p) {
      return { group: calc, label: p.label, value: p.value };
    });
  }

  function makePresetChip(label, group, value, extraClass) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "preset-chip" + (extraClass ? " " + extraClass : "");
    b.setAttribute("data-preset-group", group);
    b.setAttribute("data-preset-value", String(value));
    b.textContent = label;
    b.addEventListener("click", function () {
      var fromHero = b.classList.contains("preset-chip--hero");
      applyPreset(group, value);
      if (fromHero) scrollToResult();
    });
    return b;
  }

  function applyPreset(group, value) {
    var m = PRESET_MAP[group];
    if (!m) return;
    if (currentCalc !== m.calc) activateCalc(m.calc);
    if (m.subtab) {
      var sb = $('.calc-subtab[data-subtab="' + m.subtab + '"]');
      if (sb && !sb.classList.contains("is-active")) sb.click();
    }
    if (group === "freelancer") {
      var gross = $('input[name="fr-mode"][value="gross"]');
      if (gross) gross.checked = true;
    } else if (group === "salary") {
      var modeEl = $("#sal-mode");
      if (modeEl) modeEl.value = "annual";
    }
    var input = document.getElementById(m.input);
    if (!input) return;
    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    syncPresetStates();
  }

  function syncPresetStates() {
    $$("[data-presets]").forEach(function (row) {
      var group = row.getAttribute("data-presets");
      var m = PRESET_MAP[group];
      var input = m && document.getElementById(m.input);
      if (!input) return;
      var cur = Number(input.value);
      $$(".preset-chip", row).forEach(function (chip) {
        chip.classList.toggle("is-active", cur === Number(chip.getAttribute("data-preset-value")));
      });
    });
    $$("[data-hero-presets] .preset-chip").forEach(function (chip) {
      var group = chip.getAttribute("data-preset-group");
      var m = PRESET_MAP[group];
      var input = m && document.getElementById(m.input);
      if (!input) return;
      var active = Number(input.value) === Number(chip.getAttribute("data-preset-value"));
      if (active && m.subtab) {
        var sb = $('.calc-subtab[data-subtab="' + m.subtab + '"]');
        active = !!(sb && sb.classList.contains("is-active"));
      }
      if (m.calc !== currentCalc) active = false;
      chip.classList.toggle("is-active", active);
    });
  }

  function initPresets() {
    $$("[data-presets]").forEach(function (row) {
      var group = row.getAttribute("data-presets");
      var list = presetList(group);
      if (!list.length) return;
      row.innerHTML = "";
      var lbl = document.createElement("span");
      lbl.className = "preset-label";
      lbl.textContent = "빠른 금액";
      row.appendChild(lbl);
      list.forEach(function (p) {
        row.appendChild(makePresetChip(p.label, group, p.value));
      });
    });
    syncPresetStates();
  }

  function renderHeroPresets(calc) {
    var box = $("[data-hero-presets]");
    if (box) {
      box.innerHTML = "";
      getHeroPresets(calc).forEach(function (p) {
        box.appendChild(makePresetChip(p.label, p.group, p.value, "preset-chip--hero"));
      });
    }
    var nameEl = $("[data-hero-calc-name]");
    if (nameEl && CALC_META[calc]) nameEl.textContent = CALC_META[calc].name;
    syncPresetStates();
  }

  /* =========================================================
   * 탭 (계산기 4종)
   * ========================================================= */
  function activateCalc(name) {
    var tabs = $$(".calc-tab");
    var panels = $$(".calc-panel");
    if (!tabs.length || !panels.length) return;

    var valid = tabs.some(function (t) { return t.getAttribute("data-target") === name; });
    var target = valid ? name : tabs[0].getAttribute("data-target");
    currentCalc = target;

    tabs.forEach(function (t) {
      var on = t.getAttribute("data-target") === target;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach(function (p) {
      p.hidden = p.id !== "panel-" + target;
    });
    activateDeferredAds(document.getElementById("panel-" + target));
    setTimeout(syncStickyResults, 0);
    $$("[data-launch]").forEach(function (el) {
      el.classList.toggle("is-current", el.getAttribute("data-launch") === target);
    });
    renderHeroPresets(target);
  }

  function scrollToPanel(name) {
    var panel = document.getElementById("panel-" + name);
    if (panel && panel.scrollIntoView) panel.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function scrollToResult() {
    var panel = document.getElementById("panel-" + currentCalc);
    if (!panel) return;
    var mobile = window.matchMedia && window.matchMedia("(max-width: 900px)").matches;
    var visibleSub = panel.querySelector(".calc-subpanel:not([hidden])");
    var target = mobile
      ? ((visibleSub && visibleSub.querySelector(".calc-result")) || panel.querySelector(".calc-result") || panel)
      : panel;
    if (target && target.scrollIntoView) target.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function initTabs() {
    var tabs = $$(".calc-tab");
    if (!tabs.length) return;

    tabs.forEach(function (tab, idx) {
      tab.addEventListener("click", function () {
        var name = tab.getAttribute("data-target");
        activateCalc(name);
        if (history.replaceState) history.replaceState(null, "", "#" + name);
        scrollToPanel(name);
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
      activateCalc(target);
      var panel = document.getElementById("panel-" + target);
      if (panel && panel.scrollIntoView) {
        setTimeout(function () { panel.scrollIntoView({ block: "start" }); }, 0);
      }
    }
    fromHash();
    var h0 = (location.hash || "").replace("#", "");
    if (!hashMap[h0]) {
      var selected = tabs.filter(function (t) { return t.getAttribute("aria-selected") === "true"; })[0] || tabs[0];
      activateCalc(selected.getAttribute("data-target"));
    }
    window.addEventListener("hashchange", fromHash);
  }

  /* =========================================================
   * 퀵 런처 · 다음 계산기 CTA · 첫 화면 미리보기 숫자
   * ========================================================= */
  function initLauncher() {
    $$("[data-launch]").forEach(function (card) {
      card.addEventListener("click", function (e) {
        var name = card.getAttribute("data-launch");
        e.preventDefault();
        activateCalc(name);
        if (history.replaceState) history.replaceState(null, "", "#" + name);
        scrollToPanel(name);
      });
    });
    $$("[data-goto-calc]").forEach(function (link) {
      link.addEventListener("click", function (e) {
        var name = link.getAttribute("data-goto-calc");
        e.preventDefault();
        activateCalc(name);
        if (history.replaceState) history.replaceState(null, "", "#" + name);
        scrollToPanel(name);
      });
    });
  }

  function initCta() {
    var text = cfg.RESULT_CTA_TEXT;
    if (!text) return;
    $$('[data-cta="recommend"] .cta-text').forEach(function (el) { el.textContent = text; });
  }

  function initLauncherPreviews() {
    var frType = $("#fr-type") ? $("#fr-type").value : "business2026";
    setText($("[data-launch-preview='freelancer']"), won(C.freelanceFromGross(num($("#fr-amount")), frType).net));

    var sal = C.calcSalary({
      mode: $("#sal-mode") ? $("#sal-mode").value : "annual",
      amount: num($("#sal-amount")),
      dependents: num($("#sal-dependents"), 1),
      monthlyTaxFree: num($("#sal-taxfree"), 0)
    });
    setText($("[data-launch-preview='salary']"), won(sal.monthlyNet));

    var lc = C.calcLocalCurrency({
      monthlySpend: num($("#lc-spend")),
      localRate: num($("#lc-rate"), 10),
      localCap: num($("#lc-local-cap"), 0),
      onnuriRate: num($("#lc-onnuri-rate"), 7),
      onnuriCap: num($("#lc-onnuri-cap"), 0)
    });
    setText($("[data-launch-preview='local']"), won(lc.local.yearly));

    var sv = C.calcSavings({
      product: $("#sv-product") ? $("#sv-product").value : "deposit",
      amount: num($("#sv-amount")),
      annualRate: num($("#sv-rate")),
      months: num($("#sv-months"), 12),
      compound: $("#sv-compound") ? $("#sv-compound").checked : false,
      taxMode: $("#sv-tax") ? $("#sv-tax").value : "general"
    });
    setText($("[data-launch-preview='savings']"), won(sv.maturity));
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

      // 비율 막대 + 핵심 비교 한 줄
      var netRatio = res.gross > 0 ? res.net / res.gross : 0;
      var taxRatio = res.gross > 0 ? res.totalTax / res.gross : 0;
      setBar("fr-bar-net", netRatio);
      setBar("fr-bar-tax", taxRatio);
      setText("fr-bar-net-pct", pct(netRatio, 1));
      setText("fr-bar-tax-pct", pct(taxRatio, 1));
      setDonut("fr-donut", [["var(--seg-primary)", netRatio], ["var(--seg-danger)", taxRatio]]);
      setText("fr-donut-pct", pct(netRatio, 1));

      var rows = C.freelanceCompare(res.gross);
      var best = rows.reduce(function (a, b) { return b.net > a.net ? b : a; }, rows[0]);
      var altNames = {
        business2026: "2026년 지급분(3.3%)",
        business2027: "2027년 지급분(2.2%)",
        other: "기타소득(8.8%)"
      };
      var line;
      if (res.gross <= 0) {
        line = "금액을 넣거나 위 금액 칩을 누르면 실수령 비율을 바로 보여드려요.";
      } else if (best.type === typeKey) {
        line = "세 유형 중 실수령이 가장 많아요";
        if (best.type !== "other") {
          line += " · 기타소득(8.8%) 대비 " + won(res.net - rows[rows.length - 1].net) + " 더 받아요";
        }
      } else {
        line = altNames[best.type] + "이면 실수령 " + won(best.net) + " · 지금보다 " + won(best.net - res.net) + " 더 받아요";
      }
      setText("fr-compare-line", line);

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

      flashOnChange(form, $("#fr-net"));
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

      // 비율 막대: 실수령 / 4대보험 / 세금
      var g = r.monthlyGross;
      var netRatio = g > 0 ? r.monthlyNet / g : 0;
      var insRatio = g > 0 ? r.insuranceMonthly / g : 0;
      var taxRatio = g > 0 ? (r.monthlyIncomeTax + r.monthlyLocalTax) / g : 0;
      setBar("sal-bar-net", netRatio);
      setBar("sal-bar-ins", insRatio);
      setBar("sal-bar-tax", taxRatio);
      setText("sal-bar-net-pct", pct(netRatio, 1));
      setText("sal-bar-ins-pct", pct(insRatio, 1));
      setText("sal-bar-tax-pct", pct(taxRatio, 1));
      setDonut("sal-donut", [["var(--seg-primary)", netRatio], ["var(--seg-info)", insRatio], ["var(--seg-danger)", taxRatio]]);
      setText("sal-donut-pct", pct(netRatio, 1));

      var salLine;
      if (r.annualGross <= 0) {
        salLine = "연봉을 넣거나 위 금액 칩을 누르면 실수령 비율을 바로 보여드려요.";
      } else {
        var up = C.calcSalary({
          mode: "annual",
          amount: r.annualGross + 10000000,
          dependents: dependents,
          monthlyTaxFree: taxFree
        });
        var raise = up.monthlyNet - r.monthlyNet;
        salLine = "연봉이 1,000만 원 오르면 월 실수령 +" + won(raise) + " (세전 증가의 " + pct(raise / (10000000 / 12), 1) + ")";
      }
      setText("sal-compare-line", salLine);

      flashOnChange(form, $("#sal-net-monthly"));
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

      // 비율 막대: 내 돈 / 절약 (지역화폐 적용 기준)
      var spendApplied = r.local.appliedSpend;
      var saveRatio = spendApplied > 0 ? r.local.monthly / spendApplied : 0;
      setBar("lc-bar-spend", 1 - saveRatio);
      setBar("lc-bar-save", saveRatio);
      setText("lc-bar-spend-pct", pct(1 - saveRatio, 1));
      setText("lc-bar-save-pct", pct(saveRatio, 1));
      setDonut("lc-donut", [["var(--seg-primary)", 1 - saveRatio], ["var(--seg-warn)", saveRatio]]);
      setText("lc-donut-pct", pct(saveRatio, 1));

      var lcLine;
      if (r.spend <= 0) {
        lcLine = "월 생활비를 넣거나 위 금액 칩을 누르면 절약 비율을 바로 보여드려요.";
      } else if (r.diffMonthly === 0) {
        lcLine = "지역화폐 월 " + won(r.local.monthly) + " vs 온누리 월 " + won(r.onnuri.monthly) + " · 두 상품 절약액이 같아요";
      } else {
        lcLine = "지역화폐 월 " + won(r.local.monthly) + " vs 온누리 월 " + won(r.onnuri.monthly) + " → " +
          (localBetter ? "지역화폐" : "온누리") + "가 월 " + won(r.diffMonthly) + " 더 유리";
      }
      setText("lc-compare-line", lcLine);

      flashOnChange(form, $("#lc-local-yearly"));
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
        syncPresetStates();
        setTimeout(syncStickyResults, 0);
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

      // 비율 막대: 원금 / 세후 이자
      var mat = r.maturity;
      var prinRatio = mat > 0 ? r.principal / mat : 0;
      var intRatio = mat > 0 ? r.afterTaxInterest / mat : 0;
      setBar("sv-bar-principal", prinRatio);
      setBar("sv-bar-interest", intRatio);
      setText("sv-bar-principal-pct", pct(prinRatio, 1));
      setText("sv-bar-interest-pct", pct(intRatio, 1));
      setDonut("sv-donut", [["var(--seg-primary)", prinRatio], ["var(--seg-warn)", intRatio]]);
      setText("sv-donut-pct", pct(intRatio, 1));

      var svLine;
      if (r.principal <= 0) {
        svLine = "원금을 넣거나 위 금액 칩을 누르면 세후 이자 비율을 바로 보여드려요.";
      } else {
        svLine = "세전 이자 " + won(r.interestBeforeTax) + " − 세금 " + won(r.tax) + " = 세후 이자 " + won(r.afterTaxInterest) + " · 세후 연 " + pct(r.effectiveAnnualRate, 2);
      }
      setText("sv-compare-line", svLine);

      flashOnChange(form, $("#sv-maturity"));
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
      var P = num($("#ln-principal"));
      var rate = num($("#ln-rate"));
      var months = num($("#ln-months"), 12);
      var r = C.calcLoan({
        principal: P,
        annualRate: rate,
        months: months,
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

      // 비율 막대: 원금 / 이자
      var total = r.totalPayment;
      var prinRatio = total > 0 ? r.principal / total : 0;
      var intRatio = total > 0 ? r.totalInterest / total : 0;
      setBar("ln-bar-principal", prinRatio);
      setBar("ln-bar-interest", intRatio);
      setText("ln-bar-principal-pct", pct(prinRatio, 1));
      setText("ln-bar-interest-pct", pct(intRatio, 1));
      setDonut("ln-donut", [["var(--seg-primary)", prinRatio], ["var(--seg-danger)", intRatio]]);
      setText("ln-donut-pct", pct(intRatio, 1));

      var lnLine;
      if (r.principal <= 0) {
        lnLine = "대출금액을 넣거나 위 금액 칩을 누르면 이자 비율을 바로 보여드려요.";
      } else if (r.totalInterest <= 0) {
        lnLine = "이자가 0원이에요 · 갚는 금액이 전부 원금이에요";
      } else if (method === "equalPrincipal") {
        var eq = C.calcLoan({ principal: P, annualRate: rate, months: months, method: "equalTotal" });
        lnLine = "세 가지 상환 방식 중 총 이자가 가장 적어요 · 원리금균등보다 " + won(Math.max(0, eq.totalInterest - r.totalInterest)) + " 아껴요";
      } else {
        var best = C.calcLoan({ principal: P, annualRate: rate, months: months, method: "equalPrincipal" });
        lnLine = "원금균등으로 갚으면 총 이자 " + won(best.totalInterest) + " · 지금보다 " + won(Math.max(0, r.totalInterest - best.totalInterest)) + " 아껴요";
      }
      setText("ln-compare-line", lnLine);

      flashOnChange(form, $("#ln-monthly"));
    });
  }

  /* =========================================================
   * 광고 자리 (AdSense)
   * ========================================================= */
  function pushAdIns(ins) {
    if (!ins || ins.dataset.pushed) return;
    ins.dataset.pushed = "1";
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (e) { /* 광고 스크립트가 막혀도 사이트는 동작 */ }
  }

  function isRendered(el) {
    return !!(el && el.getClientRects && el.getClientRects().length);
  }

  function makeAdIns(clientId, slot) {
    var ins = document.createElement("ins");
    ins.className = "adsbygoogle";
    ins.style.display = "block";
    ins.setAttribute("data-ad-client", clientId);
    ins.setAttribute("data-ad-slot", slot);
    ins.setAttribute("data-ad-format", "auto");
    ins.setAttribute("data-full-width-responsive", "true");
    return ins;
  }

  // 숨겨진 계산기 탭·좁은 화면(사이드 광고)에서 처음 처리된 광고는 폭이 0이라 채워지지 않는다.
  // 화면에 드러나면 그 자리의 <ins>를 새로 만들어 한 번만 다시 요청한다.
  // (AdSense는 push()를 문서 순서상 아직 처리되지 않은 첫 <ins>에 연결하므로,
  //  새 <ins>로 바꾼 직후 바로 push해야 올바른 자리에 연결된다.)
  function activateDeferredAds(root) {
    $$("[data-ad] ins.adsbygoogle[data-ad-deferred]", root || document).forEach(function (old) {
      if (!isRendered(old)) return;
      var slotEl = old.parentElement;
      if (!slotEl) return;
      var fresh = makeAdIns(old.getAttribute("data-ad-client"), old.getAttribute("data-ad-slot"));
      slotEl.replaceChild(fresh, old);
      pushAdIns(fresh);
    });
  }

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
      var ins = makeAdIns(clientId, slot);
      // 지금 화면에 보이지 않는 자리(숨겨진 계산기 탭, 1440px 미만 사이드 광고)는 나중에 다시 요청한다.
      if (!isRendered(el)) ins.setAttribute("data-ad-deferred", "1");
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

    // <ins>마다 한 번씩 문서 순서대로 push해야 여러 슬롯이 모두 올바른 자리에 채워진다.
    $$("[data-ad] ins.adsbygoogle").forEach(function (ins) {
      pushAdIns(ins);
    });

    var resizeTimer = null;
    window.addEventListener("resize", function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { activateDeferredAds(document); }, 200);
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
    var liveCount = 0;

    slots.forEach(function (el) {
      var idx = Number(el.getAttribute("data-coupang-slot")) || 0;
      var item = items[idx];
      var url = item && item.url ? String(item.url).trim() : "";
      // 아이템이 없는 자리는 숨겨, 아이템이 1개일 때 옆에 빈 '준비 중' 자리가 남지 않게 한다.
      if (!url || !/^https?:\/\//i.test(url)) {
        el.hidden = true;
        return;
      }

      el.hidden = false;
      liveCount++;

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

    // 남은 카드 수를 그리드에 알려 레이아웃(1개면 전체 폭 가로형)을 맞춘다.
    var grid = document.querySelector(".cp-grid");
    if (grid) {
      grid.setAttribute("data-cp-count", String(liveCount));
      grid.hidden = liveCount === 0;
    }

    var active = items.some(function (i) { return i && i.url && String(i.url).trim(); });
    var disclosureText = cfg.COUPANG_DISCLOSURE || cp.disclosure || "이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.";
    $$("[data-coupang-disclosure]").forEach(function (el) {
      el.textContent = disclosureText;
      el.hidden = !(active || enabled);
    });
  }

  /* =========================================================
   * 결과에 붙는 제휴 카드 — config.js COUPANG_CONTEXT
   * 결과 카드의 "추천 아이템으로 내려가기" 링크 자리에, 방금 계산한 숫자를 넣은 카드를 둔다.
   * ========================================================= */
  function initContextDeals() {
    var list = Array.isArray(cfg.COUPANG_CONTEXT) ? cfg.COUPANG_CONTEXT : [];
    var items = Array.isArray(cfg.COUPANG_ITEMS) ? cfg.COUPANG_ITEMS : [];
    var baseUrl = items[0] && items[0].url ? String(items[0].url).trim() : "";
    var made = 0;
    list.forEach(function (c) {
      var src = c && c.source ? document.getElementById(c.source) : null;
      var url = (c && c.url ? String(c.url).trim() : "") || baseUrl;
      if (!src || !/^https?:\/\//i.test(url)) return;
      var card = src.closest(".calc-result");
      var chip = card ? card.querySelector('[data-cta="recommend"]') : null;
      if (!chip) return;

      var a = document.createElement("a");
      a.className = "deal";
      a.href = url;
      a.target = "_blank";
      a.rel = "sponsored nofollow noopener";
      a.setAttribute("data-deal", c.source);
      var tag = document.createElement("span");
      tag.className = "deal-tag";
      tag.textContent = "제휴 · 쿠팡";
      var title = document.createElement("strong");
      title.className = "deal-title";
      var desc = document.createElement("span");
      desc.className = "deal-desc";
      desc.textContent = c.desc || "";
      var cta = document.createElement("span");
      cta.className = "deal-cta";
      cta.textContent = (c.cta || "쿠팡에서 보기") + " →";
      a.appendChild(tag);
      a.appendChild(title);
      a.appendChild(desc);
      a.appendChild(cta);

      var paint = function () {
        var v = (src.textContent || "").trim();
        var zero = !v || /^[-−]?0(\.0+)?\s*원?$/.test(v.replace(/,/g, ""));
        title.textContent = zero ? (cfg.COUPANG_CONTEXT_FALLBACK || "오늘 특가 품목 보기") : String(c.title || "{v}").replace("{v}", v);
      };
      paint();
      if (window.MutationObserver) new MutationObserver(paint).observe(src, { childList: true, characterData: true, subtree: true });

      chip.parentNode.replaceChild(a, chip);
      made++;
    });
    // 같은 링크가 맨 아래 카드에도 있으면 두 번 보이니, 결과에 붙인 뒤에는 아래 카드를 접고 배너만 남긴다
    if (made) {
      var grid = document.querySelector(".cp-grid");
      if (grid) grid.hidden = true;
      document.documentElement.classList.add("has-deals");
    }
  }

  function boot() {
    initTabs();
    initPresets();
    initLauncher();
    initCta();
    initContextDeals();
    initRanges();
    initFreelancer();
    initSalary();
    initLocal();
    initSavingsTabs();
    initSavings();
    initLoan();
    initLauncherPreviews();
    initAds();
    initCoupang();
    document.addEventListener("input", syncPresetStates);
    document.addEventListener("change", syncPresetStates);
    document.addEventListener("input", syncRangeStates);
    document.addEventListener("change", syncRangeStates);
    document.addEventListener("input", syncStickyResults);
    document.addEventListener("change", syncStickyResults);
    syncPresetStates();
    syncRangeStates();
    syncStickyResults();
    var stickyTimer = null;
    window.addEventListener("resize", function () {
      if (stickyTimer) clearTimeout(stickyTimer);
      stickyTimer = setTimeout(syncStickyResults, 150);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
