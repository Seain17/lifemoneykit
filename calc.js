/*!
 * 생활비 키트 — 계산 로직 모음 (순수 함수)
 * 브라우저에서는 window.LifeCalc, Node에서는 module.exports로 쓸 수 있습니다.
 *
 * 기준 시점: 2027년 1월 (2027년 1월분 보험료부터 적용되는 요율)
 *  - 소득세 기본세율·근로소득공제·근로소득세액공제: 국세청 (2027년 귀속, 2026년 귀속과 동일. 2027-01-01 시행 소득세법 개정은 기본공제 부양가족 소득요건 완화 등)
 *  - 4대보험료율(2027년): 국민연금 10.0% / 건강보험 7.19% / 장기요양 0.9994% / 고용보험 실업급여 2.0%
 *    - 국민연금: 국민연금법 부칙 제4조(2027년은 1만분의 500, 근로자·사업주 각 5.0%)
 *    - 건강보험: 2026-09-08 건강보험정책심의위원회 동결(근로자 3.595%), 국민건강보험법 시행령 제44조 1만분의 719
 *    - 장기요양: 노인장기요양보험법 시행령(대통령령 제37003호) 제4조 100만분의 9,994(건강보험료의 13.90%)
 *    - 고용보험: 고용보험 및 산업재해보상보험의 보험료징수 등에 관한 법률 시행령(대통령령 제37053호) 제12조 1천분의 20(근로자 1.0%)
 *  - 국민연금 기준소득월액 상한·하한: 659만 원 / 41만 원 (2026년 7월~2027년 6월, 보건복지부고시 제2026-31호)
 *  - 프리랜서 원천징수: 2026년 지급분 3.3%, 2027년 1월 1일 지급분부터 2.2% (소득세법 개정, 2026-12-22 공포)
 *  - 이자소득세: 15.4% (소득세 14% + 지방소득세 1.4%)
 * 모든 결과는 참고용 추정치입니다.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LifeCalc = api;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this), function () {
  "use strict";

  var RATES_2027 = {
    pension: 0.05,          // 국민연금 근로자 부담 5.0% (전체 10.0%, 2027년 1월분부터)
    health: 0.03595,        // 건강보험 근로자 부담 3.595% (전체 7.19% 동결)
    healthRate: 0.0719,     // 건강보험 전체 요율 (2027년 동결)
    longTermRate: 0.009994, // 장기요양보험 전체 요율 (건강보험료 × 13.90%, 대통령령 제37003호)
    employment: 0.01,       // 고용보험 실업급여 근로자 부담 1.0% (전체 2.0%, 대통령령 제37053호)
    pensionMinBase: 410000, // 국민연금 기준소득월액 하한 (2026년 7월~2027년 6월, 보건복지부고시 제2026-31호)
    pensionMaxBase: 6590000 // 국민연금 기준소득월액 상한 (2026년 7월~2027년 6월, 매년 7월 조정)
  };

  var TAX_BRACKETS = [
    { upTo: 14000000, rate: 0.06, deduction: 0 },
    { upTo: 50000000, rate: 0.15, deduction: 1260000 },
    { upTo: 88000000, rate: 0.24, deduction: 5760000 },
    { upTo: 150000000, rate: 0.35, deduction: 15440000 },
    { upTo: 300000000, rate: 0.38, deduction: 19940000 },
    { upTo: 500000000, rate: 0.40, deduction: 25940000 },
    { upTo: 1000000000, rate: 0.42, deduction: 35940000 },
    { upTo: Infinity, rate: 0.45, deduction: 65940000 }
  ];

  function floorWon(n) {
    return Math.floor((Number(n) || 0) + 1e-7);
  }

  function toNumber(v) {
    var n = Number(v);
    return isFinite(n) ? n : 0;
  }

  /* =========================================================
   * 1. 프리랜서 원천징수 (3.3% / 2.2% / 기타소득 8.8%)
   * ========================================================= */
  var FREELANCE_TYPES = {
    business2026: {
      key: "business2026",
      label: "사업소득 · 2026년 지급분 (3.3%)",
      shortLabel: "2026 사업소득 3.3%",
      incomeRate: 0.03,   // 소득세 3%
      localRate: 0.1,     // 지방소득세 = 소득세의 10% (0.3%)
      expenseRate: 0,
      minTaxable: 0
    },
    business2027: {
      key: "business2027",
      label: "사업소득 · 2027년 1월 1일 이후 지급분 (2.2%)",
      shortLabel: "2027 사업소득 2.2%",
      incomeRate: 0.02,   // 소득세 2%
      localRate: 0.1,     // 지방소득세 0.2%
      expenseRate: 0,
      minTaxable: 0
    },
    other: {
      key: "other",
      label: "기타소득 · 일시적 강연·원고 등 (8.8%)",
      shortLabel: "기타소득 8.8%",
      incomeRate: 0.20,   // 과세표준(필요경비 60% 차감 후)의 20%
      localRate: 0.1,     // 지방소득세 2%
      expenseRate: 0.6,   // 필요경비 60% 인정
      minTaxable: 50000   // 기타소득금액 5만원 이하 과세최저한
    }
  };

  function freelanceFromGross(grossAmount, typeKey) {
    var type = FREELANCE_TYPES[typeKey] || FREELANCE_TYPES.business2026;
    var gross = Math.max(0, Math.floor(toNumber(grossAmount)));
    var expense = 0;
    var taxable = gross;
    if (type.expenseRate > 0) {
      expense = floorWon(gross * type.expenseRate);
      taxable = gross - expense;
    }
    var incomeTax = 0;
    if (!(type.minTaxable > 0 && taxable <= type.minTaxable)) {
      incomeTax = floorWon(taxable * type.incomeRate);
    }
    var localTax = floorWon(incomeTax * type.localRate);
    var totalTax = incomeTax + localTax;
    return {
      type: type.key,
      gross: gross,
      expense: expense,
      taxable: taxable,
      incomeTax: incomeTax,
      localTax: localTax,
      totalTax: totalTax,
      net: gross - totalTax,
      effectiveRate: gross > 0 ? totalTax / gross : 0
    };
  }

  // 통장 입금액(실수령액)에서 세전 계약금액 역산
  function freelanceFromNet(netAmount, typeKey) {
    var type = FREELANCE_TYPES[typeKey] || FREELANCE_TYPES.business2026;
    var target = Math.max(0, Math.floor(toNumber(netAmount)));
    if (target === 0) return freelanceFromGross(0, typeKey);

    // 예상 세전 금액 주변을 탐색해 '실수령액이 목표 이상이 되는 가장 작은 세전 금액'을 찾는다.
    var est = type.expenseRate > 0
      ? (target <= 125000 ? target : target / (1 - (1 - type.expenseRate) * (type.incomeRate + type.incomeRate * type.localRate)))
      : target / (1 - (type.incomeRate + type.incomeRate * type.localRate));
    var start = Math.max(0, Math.floor(est) - 600);
    var end = Math.floor(est) + 600;
    var best = null;
    var exact = null;
    for (var g = start; g <= end; g++) {
      var res = freelanceFromGross(g, typeKey);
      if (res.net === target) {
        exact = res; // 같은 실수령액이 되는 세전 금액이 여러 개면 가장 큰 금액을 쓴다
      } else if (res.net > target && (best === null || res.net < best.net)) {
        best = res;
      }
    }
    return exact || best || freelanceFromGross(Math.round(est), typeKey);
  }

  function freelanceCompare(grossAmount) {
    return [
      freelanceFromGross(grossAmount, "business2026"),
      freelanceFromGross(grossAmount, "business2027"),
      freelanceFromGross(grossAmount, "other")
    ];
  }

  /* =========================================================
   * 2. 연봉·월급 실수령액 간이 계산 (2027년 귀속 기준, 4대보험료는 2027년 1월분 요율)
   * ========================================================= */
  function earnedIncomeDeduction(totalSalary) {
    var s = Math.max(0, toNumber(totalSalary));
    if (s <= 5000000) return s * 0.7;
    if (s <= 15000000) return 3500000 + (s - 5000000) * 0.4;
    if (s <= 45000000) return 7500000 + (s - 15000000) * 0.15;
    if (s <= 100000000) return 12000000 + (s - 45000000) * 0.05;
    return Math.min(20000000, 14750000 + (s - 100000000) * 0.02);
  }

  function progressiveTax(taxBase) {
    if (taxBase <= 0) return 0;
    for (var i = 0; i < TAX_BRACKETS.length; i++) {
      var b = TAX_BRACKETS[i];
      if (taxBase <= b.upTo) {
        return Math.max(0, floorWon(taxBase * b.rate - b.deduction));
      }
    }
    return 0;
  }

  // 근로소득세액공제 (산출세액 기준 공제율 + 총급여별 한도)
  function earnedIncomeTaxCredit(grossSalary, computedTax) {
    if (computedTax <= 0) return 0;
    var credit = computedTax <= 1300000
      ? computedTax * 0.55
      : 715000 + (computedTax - 1300000) * 0.3;
    var cap;
    var s = Math.max(0, grossSalary);
    if (s <= 33000000) cap = 740000;
    else if (s <= 70000000) cap = Math.max(660000, 740000 - (s - 33000000) * 0.008);
    else if (s <= 120000000) cap = Math.max(500000, 660000 - (s - 70000000) * 0.5);
    else cap = Math.max(200000, 500000 - (s - 120000000) * 0.5);
    return Math.min(floorWon(credit), cap);
  }

  function calcSalary(opts) {
    opts = opts || {};
    var mode = opts.mode === "monthly" ? "monthly" : "annual";
    var amount = Math.max(0, toNumber(opts.amount));
    var dependents = Math.max(1, Math.min(20, Math.round(toNumber(opts.dependents) || 1)));
    var monthlyTaxFree = Math.max(0, toNumber(opts.monthlyTaxFree));

    var annualGross = mode === "monthly" ? amount * 12 : amount;
    var monthlyGross = annualGross / 12;
    var monthlyInsBase = Math.max(0, monthlyGross - monthlyTaxFree);

    var pensionBase = monthlyInsBase > 0
      ? Math.min(Math.max(monthlyInsBase, RATES_2027.pensionMinBase), RATES_2027.pensionMaxBase)
      : 0;

    var pensionMonthly = floorWon(pensionBase * RATES_2027.pension);
    var healthMonthly = floorWon(monthlyInsBase * RATES_2027.health);
    var longTermMonthly = floorWon(healthMonthly * (RATES_2027.longTermRate / RATES_2027.healthRate));
    var employmentMonthly = floorWon(monthlyInsBase * RATES_2027.employment);
    var insuranceMonthly = pensionMonthly + healthMonthly + longTermMonthly + employmentMonthly;

    var totalSalary = Math.max(0, annualGross - monthlyTaxFree * 12);
    var earnedDeduction = earnedIncomeDeduction(totalSalary);
    var earnedIncome = Math.max(0, totalSalary - earnedDeduction);
    var personalDeduction = 1500000 * dependents;
    var pensionAnnual = pensionMonthly * 12;
    var standardCredit = 130000; // 표준세액공제 (특별세액공제 등을 받지 않는 경우)
    var taxBase = Math.max(0, Math.floor(earnedIncome - personalDeduction - pensionAnnual - standardCredit));
    var computedTax = progressiveTax(taxBase);
    var taxCredit = earnedIncomeTaxCredit(totalSalary, computedTax);
    var determinedTax = Math.max(0, floorWon(computedTax - taxCredit));
    var localTaxAnnual = floorWon(determinedTax * 0.1);
    var annualIncomeTax = determinedTax + localTaxAnnual;

    var monthlyIncomeTax = floorWon(determinedTax / 12);
    var monthlyLocalTax = floorWon(localTaxAnnual / 12);
    var monthlyDeduction = insuranceMonthly + monthlyIncomeTax + monthlyLocalTax;
    var monthlyNet = monthlyGross - monthlyDeduction;
    var annualNet = annualGross - insuranceMonthly * 12 - annualIncomeTax;

    return {
      mode: mode,
      annualGross: annualGross,
      monthlyGross: monthlyGross,
      totalSalary: totalSalary,
      earnedDeduction: earnedDeduction,
      earnedIncome: earnedIncome,
      personalDeduction: personalDeduction,
      pensionAnnual: pensionAnnual,
      taxBase: taxBase,
      computedTax: computedTax,
      taxCredit: taxCredit,
      determinedTax: determinedTax,
      localTaxAnnual: localTaxAnnual,
      annualIncomeTax: annualIncomeTax,
      pensionMonthly: pensionMonthly,
      healthMonthly: healthMonthly,
      longTermMonthly: longTermMonthly,
      employmentMonthly: employmentMonthly,
      insuranceMonthly: insuranceMonthly,
      monthlyIncomeTax: monthlyIncomeTax,
      monthlyLocalTax: monthlyLocalTax,
      monthlyDeduction: monthlyDeduction,
      monthlyNet: monthlyNet,
      annualNet: annualNet,
      deductionRate: annualGross > 0 ? (annualGross - annualNet) / annualGross : 0
    };
  }

  /* =========================================================
   * 3. 지역화폐 · 온누리상품권 절약액
   * ========================================================= */
  function calcLocalCurrency(opts) {
    opts = opts || {};
    var spend = Math.max(0, toNumber(opts.monthlySpend));
    var localRate = Math.max(0, toNumber(opts.localRate)) / 100;
    var onnuriRate = Math.max(0, toNumber(opts.onnuriRate)) / 100;
    var localCap = Math.max(0, toNumber(opts.localCap));
    var onnuriCap = Math.max(0, toNumber(opts.onnuriCap));

    var localSpend = localCap > 0 ? Math.min(spend, localCap) : spend;
    var onnuriSpend = onnuriCap > 0 ? Math.min(spend, onnuriCap) : spend;
    var localMonthly = floorWon(localSpend * localRate);
    var onnuriMonthly = floorWon(onnuriSpend * onnuriRate);
    var localYearly = localMonthly * 12;
    var onnuriYearly = onnuriMonthly * 12;

    return {
      spend: spend,
      local: {
        rate: localRate, cap: localCap, appliedSpend: localSpend,
        monthly: localMonthly, yearly: localYearly
      },
      onnuri: {
        rate: onnuriRate, cap: onnuriCap, appliedSpend: onnuriSpend,
        monthly: onnuriMonthly, yearly: onnuriYearly
      },
      better: localMonthly >= onnuriMonthly ? "local" : "onnuri",
      diffMonthly: Math.abs(localMonthly - onnuriMonthly),
      diffYearly: Math.abs(localYearly - onnuriYearly)
    };
  }

  /* =========================================================
   * 4-A. 예적금 만기 수령액
   * ========================================================= */
  var SAVINGS_TAX_RATE = {
    general: 0.154,      // 일반과세: 소득세 14% + 지방소득세 1.4%
    preferential: 0.095, // 세금우대 등 (참고)
    taxFree: 0           // 비과세 (비과세종합저축 등)
  };

  function calcSavings(opts) {
    opts = opts || {};
    var product = opts.product === "installment" ? "installment" : "deposit";
    var amount = Math.max(0, toNumber(opts.amount));
    var r = Math.max(0, toNumber(opts.annualRate)) / 100;
    var n = Math.max(1, Math.round(toNumber(opts.months) || 1));
    var compound = !!opts.compound;
    var taxMode = SAVINGS_TAX_RATE.hasOwnProperty(opts.taxMode) ? opts.taxMode : "general";
    var taxRate = SAVINGS_TAX_RATE[taxMode];

    var principal, interest;
    if (product === "installment") {
      principal = amount * n;
      if (compound) {
        var mr = r / 12;
        interest = mr > 0
          ? amount * (((Math.pow(1 + mr, n) - 1) / mr) * (1 + mr)) - principal
          : 0;
      } else {
        // 월납 단리: 1회차는 n개월, 마지막 회차는 1개월치 이자
        interest = amount * r * (n * (n + 1) / 2) / 12;
      }
    } else {
      principal = amount;
      if (compound) {
        interest = amount * (Math.pow(1 + r, n / 12) - 1);
      } else {
        interest = amount * r * n / 12;
      }
    }

    interest = Math.max(0, interest);
    var interestBeforeTax = floorWon(interest);
    var tax = floorWon(interest * taxRate);
    var incomeTaxPart = 0;
    var localTaxPart = 0;
    if (taxMode === "general") {
      incomeTaxPart = floorWon(interest * 0.14);
      localTaxPart = tax - incomeTaxPart;
    } else if (taxMode === "preferential") {
      incomeTaxPart = tax;
    }
    var afterTaxInterest = floorWon(interest - tax);
    var maturity = Math.round(principal) + afterTaxInterest;

    return {
      product: product,
      compound: compound,
      taxMode: taxMode,
      taxRate: taxRate,
      months: n,
      principal: Math.round(principal),
      interestBeforeTax: interestBeforeTax,
      tax: tax,
      incomeTaxPart: incomeTaxPart,
      localTaxPart: localTaxPart,
      afterTaxInterest: afterTaxInterest,
      maturity: maturity,
      effectiveAnnualRate: principal > 0 ? (afterTaxInterest / principal) * (12 / n) : 0
    };
  }

  /* =========================================================
   * 4-B. 대출 이자 · 월 상환액
   * ========================================================= */
  function calcLoan(opts) {
    opts = opts || {};
    var method = opts.method === "equalPrincipal" || opts.method === "bullet" ? opts.method : "equalTotal";
    var P = Math.max(0, toNumber(opts.principal));
    var r = Math.max(0, toNumber(opts.annualRate)) / 100;
    var n = Math.max(1, Math.round(toNumber(opts.months) || 1));
    var i = r / 12;

    var monthlyPayment = 0, firstPayment = 0, lastPayment = 0;
    var totalInterest = 0, totalPayment = 0;

    if (method === "equalPrincipal") {
      var principalPart = P / n;
      totalInterest = P * i * (n + 1) / 2;
      firstPayment = principalPart + P * i;
      lastPayment = principalPart + principalPart * i;
      monthlyPayment = firstPayment;
      totalPayment = P + totalInterest;
    } else if (method === "bullet") {
      totalInterest = P * r * n / 12;
      monthlyPayment = P * i; // 매달 내는 이자
      firstPayment = monthlyPayment;
      lastPayment = P + monthlyPayment;
      totalPayment = P + totalInterest;
    } else {
      if (i > 0) {
        var pow = Math.pow(1 + i, n);
        monthlyPayment = P * i * pow / (pow - 1);
      } else {
        monthlyPayment = P / n;
      }
      totalPayment = monthlyPayment * n;
      totalInterest = totalPayment - P;
      firstPayment = monthlyPayment;
      lastPayment = monthlyPayment;
    }

    return {
      method: method,
      months: n,
      principal: Math.round(P),
      monthlyPayment: floorWon(monthlyPayment),
      firstPayment: floorWon(firstPayment),
      lastPayment: floorWon(lastPayment),
      totalInterest: floorWon(totalInterest),
      totalPayment: floorWon(totalPayment)
    };
  }

  return {
    RATES_2027: RATES_2027,
    TAX_BRACKETS: TAX_BRACKETS,
    FREELANCE_TYPES: FREELANCE_TYPES,
    SAVINGS_TAX_RATE: SAVINGS_TAX_RATE,
    freelanceFromGross: freelanceFromGross,
    freelanceFromNet: freelanceFromNet,
    freelanceCompare: freelanceCompare,
    earnedIncomeDeduction: earnedIncomeDeduction,
    progressiveTax: progressiveTax,
    earnedIncomeTaxCredit: earnedIncomeTaxCredit,
    calcSalary: calcSalary,
    calcLocalCurrency: calcLocalCurrency,
    calcSavings: calcSavings,
    calcLoan: calcLoan
  };
});
