// src/params.ts
var CITY_NAME = { ntpc: "\u65B0\u5317", tpe: "\u53F0\u5317" };
var INCOME_TAX = {
  // 公益出租人（住宅法第 15 條）：每屋每月 15,000 元以下免稅，超過部分費用率 43%
  publicLandlord: { exempt: 15e3, costRate: 0.43, status: "verified" },
  // 民間代管（租賃住宅市場發展及管理條例第 17 條）
  civilAgent: {
    exempt: 6e3,
    tierTop: 2e4,
    // 6,000–20,000 元部分費用率 53%；超過 20,000 元部分 43%
    midCostRate: 0.53,
    highCostRate: 0.43,
    status: "verified",
    // 行政院 112.3.25 院臺建字第 1121005562 號令：112/6/27–117/6/26（2028-06-26），條例限延長一次
    incentiveEndsOn: "2028-06-26"
  },
  // 社會住宅包租代管（住宅法第 23 條）
  social: { exempt: 15e3, costRate: 0.6, status: "verified" }
};
var RATE_BRACKETS = [0.05, 0.12, 0.2, 0.3, 0.4];
var SOCIAL_RENT_CAP = { ntpc: 35e3, tpe: 39e3 };
var SUBSIDY = {
  repairPerYear: 1e4,
  repairPerYearWeak: 15e3,
  // 第五期弱勢戶
  repairMaxYears: 3,
  insurancePerYear: 3500,
  notary3yTotal: 13500,
  // 北北市三年上限；包租契約不補助，轉租契約與代租契約可補助（第三十七點）。新版計算見 compare.ts notaryCap
  status: "verified"
};
var LAND_PIVOT = {
  ntpc: [
    { from: 113, to: 114, pivot: 7222e3, source: "\u65B0\u5317\u5E02\u7A05\u6350\u8655 115.3.19 \u516C\u544A\uFF08\u524D\u671F\u6578\u5B57\uFF09" },
    { from: 115, to: 116, pivot: 7878e3, source: "\u65B0\u5317\u5E02\u7A05\u6350\u8655 115.3.19 \u516C\u544A" }
  ],
  tpe: [{ from: 115, to: 116, pivot: 43957e3, source: "\u81FA\u5317\u5E02\u7A05\u6350\u8655\u5730\u50F9\u7A05\u7A05\u984D\u8A66\u7B97\u9801\uFF08115-116\uFF09" }]
};
function landPivot(city, rocYear) {
  return LAND_PIVOT[city].find((p) => rocYear >= p.from && rocYear <= p.to)?.pivot ?? null;
}
var LAND_TIERS = [
  { fromMult: 0, rate: 10 },
  { fromMult: 1, rate: 15 },
  { fromMult: 6, rate: 25 },
  { fromMult: 11, rate: 35 },
  { fromMult: 16, rate: 45 },
  { fromMult: 21, rate: 55 }
];
var HOUSE_LAND_RULES = {
  ntpc: {
    self: { houseRatePct: 1.2, landReduction: 0, houseReduction: 0, status: "verified", note: "\u81EA\u4F4F 1.2%\uFF08\u5168\u570B\u50C5 1 \u6236\u4E14\u73FE\u503C\u672A\u8D85\u904E\u4E0A\u9650\u8005\u53EF 1%\uFF09\uFF1B\u5730\u50F9\u7A05\u53E6\u4EE5\u81EA\u7528 2\u2030 \u8A08" },
    general: { houseRatePct: 1.5, landReduction: 0, houseReduction: 0, status: "verified", note: "\u51FA\u79DF\u4E14\u79DF\u91D1\u6240\u5F97\u9054\u65B0\u5317\u5E02\u4E00\u822C\u79DF\u91D1\u6A19\u6E96\u4E26\u4F9D\u9650\u7533\u5831\uFF1A4 \u6236\u4EE5\u5167 1.5%\u30015\u20136 \u6236 2%\u30017 \u6236\u4EE5\u4E0A 2.4%\uFF1B\u672A\u9054\u6A19\u6216\u672A\u7533\u5831 3.2%\u20134.8%" },
    civilAgent: { houseRatePct: 1.5, landReduction: 0, houseReduction: 0, status: "pending", note: "\u623F\u5C4B\u7A05\u55AE\u4E00\u7A05\u7387 1.5%\uFF082023 \u5E74\u65B0\u805E\uFF0C\u73FE\u6CC1\u5F85\u67E5\u8B49\uFF09\uFF1B\u65B0\u5317\u5C0D\u6C11\u9593\u4EE3\u7BA1\u7684\u5730\u50F9\u7A05\u6E1B\u5FB5\u672A\u67E5\u5230\u4F9D\u64DA\uFF0C\u66AB\u4E0D\u6E1B\u5FB5" },
    social: { houseRatePct: 1.2, landReduction: 0.8, houseReduction: 0, status: "verified", note: "\u65B0\u5317\u793E\u5B85\u5305\u79DF\u4EE3\u7BA1\uFF1A\u623F\u5C4B\u7A05\u6BD4\u7167\u81EA\u4F4F 1.2%\u3001\u5730\u50F9\u7A05\u6E1B\u5FB5 80%\uFF08\u81EA\u6CBB\u689D\u4F8B\u671F\u9650\u5F85\u67E5\u8B49\uFF09" }
  },
  tpe: {
    self: { houseRatePct: 1.2, landReduction: 0, houseReduction: 0, status: "verified", note: "\u81EA\u4F4F 1.2%\uFF1B\u5730\u50F9\u7A05\u53E6\u4EE5\u81EA\u7528 2\u2030 \u8A08" },
    general: { houseRatePct: 1.5, landReduction: 0, houseReduction: 0, status: "pending", note: "\u53F0\u5317\u975E\u81EA\u4F4F\u623F\u5C4B\u7A05\u5DEE\u5225\u7A05\u7387\uFF081.5%\u20133.2% \u7B49\uFF09\u672A\u9010\u9805\u6838\u5C0D\uFF0C\u66AB\u7528 1.5%" },
    civilAgent: { houseRatePct: 1.5, landReduction: 0.4, houseReduction: 0.4, reductionCapPerTax: 1e4, status: "pending", note: "\u6E1B\u5FB5\u898F\u5B9A\u5DF2\u67E5\u8B49\uFF08\u81FA\u5317\u5E02\u500B\u4EBA\u79DF\u8CC3\u4F4F\u5B85\u59D4\u8A17\u5305\u79DF\u4EE3\u7BA1\u6E1B\u5FB5\u81EA\u6CBB\u689D\u4F8B\u7B2C 2 \u689D\uFF1A\u5404\u6E1B\u5FB5 40%\u3001\u6BCF\u5C4B\u5404\u4EE5 1 \u842C\u5143\u70BA\u4E0A\u9650\uFF09\uFF1B\u4F46\u623F\u5C4B\u7A05\u57FA\u6E96\u7A05\u7387\uFF081.5%\uFF09\u672A\u9010\u9805\u6838\u5C0D\uFF0C\u7D50\u679C\u6A19\u5F85\u67E5\u8B49" },
    social: { houseRatePct: 1, landReduction: 0.8, houseReduction: 0, status: "verified", note: "\u81FA\u5317\u5E02\u793E\u6703\u4F4F\u5B85\u8208\u8FA6\u53CA\u516C\u76CA\u51FA\u79DF\u4EBA\u51FA\u79DF\u623F\u5C4B\u6E1B\u514D\u5730\u50F9\u7A05\u53CA\u623F\u5C4B\u7A05\u81EA\u6CBB\u689D\u4F8B\u7B2C 3 \u689D\uFF08114.6.11 \u4FEE\u6B63\uFF09\uFF1A\u5730\u50F9\u7A05\u6E1B\u5FB5 80%\u3001\u623F\u5C4B\u7A05\u7A05\u7387\u6E1B\u5FB5\u70BA 1%\uFF1B\u671F\u9650\u4F9D\u4F4F\u5B85\u6CD5\u7B2C 22 \u689D\u7B2C 4 \u9805" }
  }
};
var LAND_SELF_RATE_PER_MILLE = 2;
var PARAMS_VERIFIED_ON = "2026-11-20";
var TENANT_LIMITS = {
  tpe: { minLiving: 20744, perPersonMonthly: 72604, realEstate: 992e4, movable: 756e4, source: "\u81FA\u5317\u5E02\u653F\u5E9C\u90FD\u5E02\u767C\u5C55\u5C40\uFF08\u81FA\u5317\u5E02\u793E\u6703\u4F4F\u5B85\u5305\u79DF\u4EE3\u7BA1\u7B2C 5 \u671F\u8A08\u756B\u5167\u5BB9\uFF09" },
  ntpc: { minLiving: 17750, perPersonMonthly: 62125, realEstate: 708e4, movable: 471e4, source: "\u65B0\u5317\u5E02\u7B2C\u4E94\u671F\u8A08\u756B\uFF08\u79DF\u5C4B\u670D\u52D9\u4E8B\u696D\u516C\u544A\uFF1A\u6BCF\u4EBA\u6BCF\u6708 62,125 \u5143\u3001\u52D5\u7522 471 \u842C\u3001\u4E0D\u52D5\u7522 708 \u842C\uFF09\uFF1B\u65B0\u5317\u5B98\u65B9\u9801\u5F85\u5C0D\u7167" }
};
var WEAK_STATUS = [
  { n: 1, text: "\u4F4E\u6536\u5165\u6236\u6216\u4E2D\u4F4E\u6536\u5165\u6236", selfOnly: false },
  { n: 2, text: "\u7279\u6B8A\u5883\u9047\u5BB6\u5EAD", selfOnly: false },
  { n: 3, text: "\u80B2\u6709\u672A\u6210\u5E74\u5B50\u5973\u4E8C\u4EBA\u4EE5\u4E0A", selfOnly: true },
  { n: 4, text: "\u65BC\u5B89\u7F6E\u6559\u990A\u6A5F\u69CB\u6216\u5BC4\u990A\u5BB6\u5EAD\u7D50\u675F\u5B89\u7F6E\u7121\u6CD5\u8FD4\u5BB6\uFF0C\u672A\u6EFF\u4E8C\u5341\u4E94\u6B72", selfOnly: true },
  { n: 5, text: "\u516D\u5341\u4E94\u6B72\u4EE5\u4E0A\u4E4B\u8001\u4EBA", selfOnly: true },
  { n: 6, text: "\u53D7\u5BB6\u5EAD\u66B4\u529B\u6216\u6027\u4FB5\u5BB3\u4E4B\u53D7\u5BB3\u8005\u53CA\u5176\u5B50\u5973", selfOnly: false },
  { n: 7, text: "\u8EAB\u5FC3\u969C\u7919\u8005", selfOnly: false },
  { n: 8, text: "\u611F\u67D3\u4EBA\u985E\u514D\u75AB\u7F3A\u4E4F\u75C5\u6BD2\u8005\u6216\u7F79\u60A3\u5F8C\u5929\u514D\u75AB\u7F3A\u4E4F\u75C7\u5019\u7FA4\u8005", selfOnly: false },
  { n: 9, text: "\u539F\u4F4F\u6C11", selfOnly: false },
  { n: 10, text: "\u707D\u6C11", selfOnly: false },
  { n: 11, text: "\u904A\u6C11", selfOnly: false },
  { n: 12, text: "\u56E0\u61F7\u5B55\u6216\u751F\u80B2\u800C\u906D\u9047\u56F0\u5883\u4E4B\u672A\u6210\u5E74\u4EBA", selfOnly: true },
  { n: 13, text: "\u5176\u4ED6\u7D93\u4E3B\u7BA1\u6A5F\u95DC\u8A8D\u5B9A\u8005", selfOnly: false }
];

// src/income-tax.ts
var BRACKETS_2026 = [
  { upTo: 61e4, rate: 0.05, progressiveDiff: 0 },
  { upTo: 138e4, rate: 0.12, progressiveDiff: 42700 },
  { upTo: 277e4, rate: 0.2, progressiveDiff: 153100 },
  { upTo: 519e4, rate: 0.3, progressiveDiff: 430100 },
  { upTo: Infinity, rate: 0.4, progressiveDiff: 949100 }
];
var BRACKETS_BY_INCOME_YEAR = { 2026: BRACKETS_2026 };
var clean = (n) => Number.isFinite(n) && n > 0 ? n : 0;
function progressiveTax(netTaxableIncome, brackets = BRACKETS_2026) {
  const x = clean(netTaxableIncome);
  if (x === 0) return 0;
  let tax = 0;
  let lo = 0;
  for (const b of brackets) {
    const hi = b.upTo;
    tax += Math.max(0, Math.min(x, hi) - lo) * b.rate;
    if (x <= hi) break;
    lo = hi;
  }
  return Math.round(tax);
}
function marginalRate(netTaxableIncome, brackets = BRACKETS_2026) {
  const x = clean(netTaxableIncome);
  return (brackets.find((b) => x <= b.upTo) ?? brackets[brackets.length - 1]).rate;
}
function incrementalIncomeTax(baseNetIncome, rentalIncome, brackets = BRACKETS_2026) {
  const base = clean(baseNetIncome);
  return progressiveTax(base + clean(rentalIncome), brackets) - progressiveTax(base, brackets);
}

// src/compare.ts
var CORE_VERSION = "0.2.0";
var SCHEME_IDS = ["general", "publicLandlord", "civilAgent", "socialMaster", "socialAgent"];
var SCHEME_NAME = {
  general: "\u4E00\u822C\u81EA\u884C\u51FA\u79DF",
  publicLandlord: "\u516C\u76CA\u51FA\u79DF\u4EBA",
  civilAgent: "\u6C11\u9593\u5305\u79DF\u4EE3\u7BA1",
  socialMaster: "\u793E\u6703\u4F4F\u5B85\u5305\u79DF\u5305\u7BA1",
  socialAgent: "\u793E\u6703\u4F4F\u5B85\u4EE3\u79DF\u4EE3\u7BA1"
};
var TAX_RULES = {
  general: { exempt: 0, costRate: 0.43 },
  // rental-expense-standard（現行 43%，115 年度專屬公告未確認）
  publicLandlord: { exempt: 15e3, costRate: 0.43 },
  // housing-act-15
  civilAgent: { exempt: 6e3, tierTop: 2e4, midCostRate: 0.53, highCostRate: 0.43, endsOn: "2028-06-26" },
  // rental-act-17
  social: { exempt: 15e3, costRate: 0.6 }
  // housing-act-23
};
var defaultPlan = (city) => city === "tpe" ? "tpe-local" : "ntpc-local";
function repairCap(scheme, phase, tenant) {
  if (phase !== 5) return 1e4;
  const master = scheme === "socialMaster";
  if (tenant === "relocation") return master ? 3e4 : 1e4;
  if (tenant === "weak") return master ? 15e3 : 1e4;
  return master ? 1e4 : 8e3;
}
var TPE_ELDER_BONUS = 1500;
var REPAIR_MAX_YEARS = 3;
var INSURANCE_CAP = 3500;
function agentInsuranceStatus(plan) {
  return plan === "central" ? "eligible" : plan === "tpe-local" ? "not-eligible" : "pending";
}
function notaryCap(phase, leaseYears) {
  if (phase !== 5) return 4500;
  if (leaseYears <= 1) return 4500;
  if (leaseYears <= 2) return 9e3;
  return 13500;
}
var NOTARY_3Y_CAP = 13500;
function num(v, max = 1e10) {
  const n = typeof v === "string" ? v.trim() === "" ? 0 : Number(v) : Number(v);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(n, max);
}
var int = (v, lo, hi, dflt) => {
  if (v === void 0 || v === null) return dflt;
  const n = Math.floor(num(v, hi));
  return Math.max(lo, Math.min(hi, n));
};
function validateCompareInput(input) {
  const errs = [];
  const isBad = (v) => {
    if (v === void 0 || v === null) return false;
    if (typeof v === "string" && v.trim() === "") return false;
    const n = Number(v);
    return !Number.isFinite(n) || n < 0;
  };
  const chk = (label, v, max) => {
    if (isBad(v)) errs.push(`${label} \u5FC5\u9808\u662F 0 \u4EE5\u4E0A\u7684\u6578\u5B57`);
    else if (max !== void 0 && v !== void 0 && v !== null && Number(v) > max) errs.push(`${label} \u4E0D\u5F97\u8D85\u904E ${max.toLocaleString("en-US")}`);
  };
  if (input.city !== "tpe" && input.city !== "ntpc") errs.push("city \u5FC5\u9808\u662F tpe \u6216 ntpc");
  if (input.mode !== "simple" && input.mode !== "advanced") errs.push("mode \u5FC5\u9808\u662F simple \u6216 advanced");
  chk("\u908A\u969B\u7A05\u7387", input.marginalRate, 0.4);
  chk("\u7D9C\u5408\u6240\u5F97\u6DE8\u984D", input.baseNetIncome, 1e9);
  chk("\u4FEE\u7E55\u8CBB", input.repair, 1e7);
  chk("\u4FDD\u96AA\u8CBB", input.insurance, 1e7);
  chk("\u516C\u8B49\u8CBB", input.notaryPaidThisYear ?? input.notaryPaidByLandlord, 1e7);
  chk("\u5DF2\u7533\u9818\u516C\u8B49\u88DC\u52A9", input.notaryPriorClaimed, NOTARY_3Y_CAP);
  if (!input.schemes || !Object.keys(input.schemes).length) errs.push("\u81F3\u5C11\u8981\u6709\u4E00\u500B\u65B9\u6848");
  for (const [id, s] of Object.entries(input.schemes ?? {})) {
    if (!s) continue;
    const n = SCHEME_NAME[id] ?? id;
    chk(`${n} \u6708\u79DF\u91D1`, s.monthlyRent, 1e6);
    chk(`${n} \u8A55\u5B9A\u5E02\u5834\u79DF\u91D1`, s.assessedRent, 1e6);
    chk(`${n} \u8D77\u79DF\u6708\u4EFD`, s.startMonth, 12);
    chk(`${n} \u7A7A\u7F6E\u6708\u6578`, s.vacancyMonths, 12);
    chk(`${n} \u6B20\u79DF\u6708\u6578`, s.arrearsMonths, 12);
    chk(`${n} \u7BA1\u7406\u8CBB\u7387`, s.mgmtFeePct, 100);
    chk(`${n} \u4EF2\u4ECB\u8CBB`, s.brokerFee, 1e7);
    chk(`${n} \u5176\u4ED6\u6210\u672C`, s.otherCost, 1e7);
    chk(`${n} \u623F\u5C4B\u7A05\u5730\u50F9\u7A05`, s.propertyTax, 1e7);
    if (s.startMonth !== void 0 && Number(s.startMonth) < 1) errs.push(`${n} \u8D77\u79DF\u6708\u4EFD\u5FC5\u9808\u662F 1\u201312`);
  }
  return errs;
}
function civilIncentiveMonths(incomeYear, startMonth, months) {
  if (incomeYear <= 2027) return months;
  if (incomeYear >= 2029) return 0;
  let n = 0;
  for (let m = startMonth; m < startMonth + months; m++) if (m <= 6) n++;
  return n;
}
function perMonthTaxable(id, R, civilIncentive) {
  switch (id) {
    case "general":
      return R * (1 - TAX_RULES.general.costRate);
    case "publicLandlord":
      return Math.max(R - TAX_RULES.publicLandlord.exempt, 0) * (1 - TAX_RULES.publicLandlord.costRate);
    case "civilAgent": {
      if (!civilIncentive) return R * (1 - TAX_RULES.general.costRate);
      const t = TAX_RULES.civilAgent;
      return Math.min(Math.max(R - t.exempt, 0), t.tierTop - t.exempt) * (1 - t.midCostRate) + Math.max(R - t.tierTop, 0) * (1 - t.highCostRate);
    }
    default:
      return Math.max(R - TAX_RULES.social.exempt, 0) * (1 - TAX_RULES.social.costRate);
  }
}
function taxableRental(id, monthlyRent, collectedMonths, civilEligible = true, civilMonths) {
  const R = num(monthlyRent);
  const m = int(collectedMonths, 0, 12, 0);
  if (id !== "civilAgent") return Math.round(perMonthTaxable(id, R, false) * m);
  const inc = civilEligible ? Math.min(m, civilMonths ?? m) : 0;
  return Math.round(perMonthTaxable(id, R, true) * inc + perMonthTaxable(id, R, false) * (m - inc));
}
function compareSchemes(input) {
  const city = input.city === "tpe" ? "tpe" : "ntpc";
  const plan = input.planVersion ?? defaultPlan(city);
  const phase = input.phase === 3 || input.phase === 4 ? input.phase : 5;
  const tenant = input.tenantType ?? "general";
  const year = int(input.contractYear, 1, 50, 1);
  const repairActual = num(input.repair);
  const insActual = num(input.insurance);
  const notaryActual = num(input.notaryPaidThisYear ?? input.notaryPaidByLandlord ?? 0);
  const notaryLease = Math.max(1, num(input.notaryLeaseYears ?? input.leaseYears ?? 1, 3));
  const notaryPrior = num(input.notaryPriorClaimed ?? 0, NOTARY_3Y_CAP);
  const incomeYear = input.incomeYear ?? 2026;
  const brackets = BRACKETS_BY_INCOME_YEAR[incomeYear];
  const rate = Math.min(num(input.marginalRate ?? 0, 0.4), 0.4);
  const baseNet = num(input.baseNetIncome ?? 0);
  const corporate = input.taxpayer === "corporate";
  return SCHEME_IDS.filter((id) => input.schemes[id]).map((id) => {
    const s = input.schemes[id];
    const R = num(s.monthlyRent, 1e6);
    const start = int(s.startMonth, 1, 12, 1);
    const contractMonths = 13 - start;
    const master = id === "socialMaster";
    const lostM = master ? 0 : Math.min(contractMonths, int(s.vacancyMonths, 0, 12, 0) + int(s.arrearsMonths, 0, 12, 0));
    const collected = contractMonths - lostM;
    const reasons = [];
    const pendingItems = [];
    let applicable = true;
    if (corporate) {
      applicable = false;
      reasons.push("\u6CD5\u4EBA\u623F\u6771\u9069\u7528\u71DF\u5229\u4E8B\u696D\u6240\u5F97\u7A05\uFF0C\u4E0D\u9069\u7528\u672C\u5DE5\u5177\u7684\u500B\u4EBA\u7D9C\u6240\u7A05\u516C\u5F0F");
    }
    const social = id === "socialMaster" || id === "socialAgent";
    if (social) {
      const cap = SOCIAL_RENT_CAP[city];
      if (R > cap) {
        applicable = false;
        reasons.push(`\u7C3D\u7D04\u6708\u79DF ${R.toLocaleString("en-US")} \u5143\u8D85\u904E${city === "tpe" ? "\u81FA\u5317\u5E02" : "\u65B0\u5317\u5E02"}\u5E02\u5834\u79DF\u91D1\u4E0A\u9650 ${cap.toLocaleString("en-US")} \u5143`);
      }
      const assessed = s.assessedRent !== void 0 ? num(s.assessedRent) : null;
      if (assessed !== null && assessed > 0 && R > assessed) {
        applicable = false;
        reasons.push(`\u7C3D\u7D04\u6708\u79DF\u9AD8\u65BC\u8A55\u5B9A\u5E02\u5834\u79DF\u91D1 ${assessed.toLocaleString("en-US")} \u5143\uFF08\u7B2C\u5341\u56DB\u9EDE\uFF09`);
      }
      if (assessed !== null && assessed > cap && R <= cap) reasons.push("\u8A55\u5B9A\u5E02\u5834\u79DF\u91D1\u9AD8\u65BC\u4E0A\u9650\uFF0C\u4F46\u7C3D\u7D04\u79DF\u91D1\u5728\u4E0A\u9650\u5167\uFF0C\u4ECD\u53EF\u9069\u7528");
      if (input.unitType === "legalSuite") pendingItems.push("\u5408\u6CD5\u7368\u7ACB\u5957\u623F\uFF1A\u57F7\u884C\u8981\u9EDE\u672A\u8A2D\u5957\u623F\u5C08\u5C6C\u4E0A\u9650\uFF0C\u5730\u65B9\u8A55\u5B9A\u8207\u9069\u7528\u5F85\u78BA\u8A8D");
      if (input.unitType === "subletRoom") pendingItems.push("\u5206\u79DF\u5957\u623F\uFF1A\u9808\u7B26\u5408\u5EFA\u7269\u4E3B\u8981\u7528\u9014\u8207\u5730\u65B9\u53D7\u7406\u689D\u4EF6\uFF0C\u8CC7\u683C\u5F85\u78BA\u8A8D");
      if (plan === "ntpc-local") pendingItems.push("\u65B0\u5317\u5E02\u5730\u65B9\u7248\uFF1A\u5B98\u65B9\u9801\u672A\u5340\u5206\u5305\u79DF\uFF0F\u4EE3\u7BA1\u8207\u4E00\u822C\uFF0F\u5F31\u52E2\u88DC\u52A9\uFF0C\u63A1\u5167\u653F\u90E8\u57F7\u884C\u8981\u9EDE\u6578\u5B57");
      if (master && (num(s.vacancyMonths) > 0 || num(s.arrearsMonths) > 0)) reasons.push("\u5305\u79DF\u6848\u7531\u696D\u8005\u6309\u5305\u79DF\u5951\u7D04\u4ED8\u79DF\uFF0C\u623F\u5BA2\u7A7A\u7F6E\u6216\u6B20\u79DF\u4E0D\u6E1B\u5C11\u623F\u6771\u6536\u5165");
    }
    if (id === "publicLandlord" && s.tenantHasRentSubsidy === false) {
      applicable = false;
      reasons.push("\u623F\u5BA2\u672A\u4EAB\u79DF\u91D1\u88DC\u8CBC\uFF0C\u4E0D\u7B26\u4F4F\u5B85\u6CD5\u7B2C 15 \u689D\u516C\u76CA\u51FA\u79DF\u4EBA\u8981\u4EF6");
    }
    let civilEligible = true;
    let incentiveMonths = social || id === "publicLandlord" ? collected : 0;
    if (id === "civilAgent") {
      if (s.leaseOneYearPlus === false) {
        civilEligible = false;
        reasons.push("\u5951\u7D04\u672A\u7D04\u5B9A\u5C45\u4F4F\u4F7F\u7528\u4E00\u5E74\u4EE5\u4E0A\uFF0C\u4E0D\u9069\u7528\u79DF\u8CC3\u689D\u4F8B\u7B2C 17 \u689D\uFF0C\u6539\u4EE5\u4E00\u822C 43% \u8A08\u7B97");
      }
      incentiveMonths = civilEligible ? Math.min(collected, civilIncentiveMonths(incomeYear, start, collected)) : 0;
      if (civilEligible && incentiveMonths < collected) reasons.push(`\u7B2C 17 \u689D\u512A\u60E0\u81F3 2028-06-26\uFF0C\u672C\u5E74\u5EA6\u50C5 ${incentiveMonths} \u500B\u6708\u9069\u7528\uFF086 \u6708\u8996\u70BA\u6574\u6708\uFF09`);
    }
    const uses43 = id === "general" || id === "publicLandlord" || id === "civilAgent" && (incentiveMonths < collected || R > 2e4);
    if (uses43 && (id !== "publicLandlord" || R > 15e3)) pendingItems.push("43% \u70BA\u8CA1\u653F\u90E8 115.5.18 \u89E3\u91CB\u4EE4\u6240\u8FF0\u73FE\u884C\u6A19\u6E96\uFF0C115 \u5E74\u5EA6\u5C08\u5C6C\u516C\u544A\u672A\u78BA\u8A8D");
    if (input.mode === "advanced" && !brackets) pendingItems.push(`\u6240\u5F97\u5E74\u5EA6 ${incomeYear} \u8AB2\u7A05\u7D1A\u8DDD\u5C1A\u672A\u767B\u9304`);
    const gross = Math.round(R * collected);
    const lost = Math.round(R * lostM);
    const taxable = taxableRental(id, R, collected, civilEligible, incentiveMonths);
    const incomeTax = corporate ? 0 : input.mode === "advanced" && brackets ? incrementalIncomeTax(baseNet, taxable, brackets) : Math.round(taxable * rate);
    const mgmt = Math.round(gross * Math.min(num(s.mgmtFeePct ?? 0, 100), 100) / 100);
    const broker = Math.round(num(s.brokerFee ?? 0));
    const other = Math.round(num(s.otherCost ?? 0));
    const propertyTaxIncluded = s.propertyTax !== void 0 && s.propertyTax !== null;
    const propertyTax = Math.round(num(s.propertyTax ?? 0));
    const notaryCost = master ? 0 : notaryActual;
    const sub = { repair: 0, insurance: 0, notary: 0, total: 0 };
    if (social && applicable) {
      const elder = input.tpeElderBonus && plan === "tpe-local" ? TPE_ELDER_BONUS : 0;
      if (year <= REPAIR_MAX_YEARS) sub.repair = Math.min(repairActual, repairCap(id, phase, tenant) + elder);
      else if (repairActual > 0) reasons.push("\u4FEE\u7E55\u734E\u52F5\u8CBB\u6700\u9577\u88DC\u52A9\u4E09\u5E74\uFF0C\u672C\u5E74\u5EA6\u81EA\u4ED8");
      if (master) sub.insurance = Math.min(insActual, INSURANCE_CAP);
      else {
        const st = agentInsuranceStatus(plan);
        if (st === "eligible") sub.insurance = Math.min(insActual, INSURANCE_CAP);
        else if (insActual > 0) {
          if (st === "pending") pendingItems.push("\u4EE3\u79DF\u6848\u4FDD\u96AA\u88DC\u52A9\uFF1A\u65B0\u5317\u5E02\u5730\u65B9\u7248\u672A\u660E\u5B9A\uFF0C\u672A\u5217\u5165");
          else reasons.push("\u81FA\u5317\u5E02\u5730\u65B9\u7248\u4FDD\u96AA\u8CBB\u88DC\u52A9\u50C5\u9069\u7528\u5305\u79DF\u5305\u7BA1\uFF0C\u4EE3\u79DF\u4E0D\u5217\u5165");
        }
      }
      if (id === "socialAgent") sub.notary = Math.max(0, Math.min(notaryCost, notaryCap(phase, notaryLease), NOTARY_3Y_CAP - notaryPrior));
      sub.total = sub.repair + sub.insurance + sub.notary;
      if (tenant === "relocation") reasons.push("\u63DB\u5C45\u6236\u4E0D\u5F97\u91CD\u8907\u7533\u8ACB\u4E00\u822C\u6236\uFF0F\u5F31\u52E2\u6236\u4FEE\u7E55\u734E\u52F5\u8CBB");
    }
    const costs = { mgmt, broker, other, repair: repairActual, insurance: insActual, notary: notaryCost, propertyTax };
    const totalCost = mgmt + broker + other + repairActual + insActual + notaryCost + propertyTax;
    const net = applicable ? gross - incomeTax - totalCost + sub.total : null;
    return {
      id,
      name: SCHEME_NAME[id],
      applicable,
      reasons,
      status: pendingItems.length ? "pending" : "verified",
      pendingItems,
      contractMonths,
      collectedMonths: collected,
      incentiveMonths,
      grossRent: gross,
      lostRent: lost,
      taxableIncome: taxable,
      incomeTax,
      costs,
      subsidy: sub,
      netCashFlow: net,
      propertyTaxIncluded
    };
  });
}
function simpleCompare(args) {
  const R = num(args.monthlyRent);
  return compareSchemes({
    city: args.city,
    mode: "simple",
    marginalRate: args.marginalRate,
    schemes: {
      general: { monthlyRent: R },
      publicLandlord: { monthlyRent: R },
      civilAgent: { monthlyRent: R, mgmtFeePct: args.civilFeePct ?? 0 },
      socialMaster: { monthlyRent: R },
      socialAgent: { monthlyRent: R }
    }
  });
}
var EXAMPLES = {
  sameRent: {
    city: "ntpc",
    mode: "simple",
    marginalRate: 0.12,
    schemes: {
      general: { monthlyRent: 25e3 },
      publicLandlord: { monthlyRent: 25e3 },
      civilAgent: { monthlyRent: 25e3, mgmtFeePct: 10 },
      socialMaster: { monthlyRent: 25e3 },
      socialAgent: { monthlyRent: 25e3 }
    }
  },
  // 社宅不一定最有利：稅率 5%、民間行情 32,000（空置 1 個月），社宅評定簽約 26,000
  socialNotBest: {
    city: "ntpc",
    mode: "simple",
    marginalRate: 0.05,
    schemes: {
      general: { monthlyRent: 32e3, vacancyMonths: 1 },
      socialMaster: { monthlyRent: 26e3 },
      socialAgent: { monthlyRent: 26e3 }
    }
  }
};

// src/legal-sources.ts
var LEGAL_DATA_VERSION = "2026.11.28-2";
var LEGAL_DATA_CHECKED_ON = "2026-11-28";
var LEGAL_SOURCES = [
  {
    id: "housing-act-15",
    law: "\u4F4F\u5B85\u6CD5",
    article: "\u7B2C 15 \u689D\uFF08\u516C\u76CA\u51FA\u79DF\u4EBA\uFF09",
    url: "https://law.moj.gov.tw/LawClass/LawSingle.aspx?pcode=D0060073&flno=15",
    cities: ["all"],
    checkedOn: "2026-11-20",
    confirmed: true,
    exceptions: "\u627F\u79DF\u4EBA\u9808\u63A5\u53D7\u4E3B\u7BA1\u6A5F\u95DC\u79DF\u91D1\u88DC\u8CBC\u6216\u5176\u4ED6\u6A5F\u95DC\u79DF\u91D1\u88DC\u8CBC\uFF1B\u623F\u6771\u9808\u7D93\u8A8D\u5B9A\u70BA\u516C\u76CA\u51FA\u79DF\u4EBA\u3002",
    summary: "\u6BCF\u5C4B\u6BCF\u6708\u79DF\u91D1\u6536\u5165 15,000 \u5143\u4EE5\u4E0B\u514D\u7D0D\u7D9C\u6240\u7A05\uFF1B\u8D85\u904E\u90E8\u5206\u4F9D\u4E00\u822C\u6A19\u6E96\uFF0843%\uFF09\u6E1B\u9664\u5FC5\u8981\u8CBB\u7528\u3002"
  },
  {
    id: "housing-act-23",
    law: "\u4F4F\u5B85\u6CD5",
    article: "\u7B2C 23 \u689D\uFF08\u793E\u6703\u4F4F\u5B85\u5305\u79DF\u4EE3\u7BA1\u79DF\u7A05\u512A\u60E0\uFF09",
    url: "https://law.moj.gov.tw/LawClass/LawSingle.aspx?pcode=D0060073&flno=23",
    cities: ["all"],
    checkedOn: "2026-11-28",
    confirmed: true,
    exceptions: "\u9808\u51FA\u79DF\u4E88\u4E3B\u7BA1\u6A5F\u95DC\u6216\u79DF\u5C4B\u670D\u52D9\u4E8B\u696D\u8F49\u79DF\uFF08\u5305\u79DF\uFF09\uFF0C\u6216\u59D4\u8A17\u5176\u4EE3\u70BA\u7BA1\u7406\uFF08\u4EE3\u79DF\u4EE3\u7BA1\uFF09\u4F5C\u793E\u6703\u4F4F\u5B85\u4F7F\u7528\u3002",
    summary: "\u6BCF\u5C4B\u6BCF\u6708\u79DF\u91D1\u6536\u5165 15,000 \u5143\u4EE5\u4E0B\u514D\u7A05\uFF1B\u8D85\u904E\u90E8\u5206\u672A\u80FD\u63D0\u51FA\u8CBB\u7528\u8B49\u660E\u8005\uFF0C\u6309 60% \u8A08\u7B97\u5FC5\u8981\u640D\u8017\u53CA\u8CBB\u7528\u3002"
  },
  {
    id: "rental-act-17",
    law: "\u79DF\u8CC3\u4F4F\u5B85\u5E02\u5834\u767C\u5C55\u53CA\u7BA1\u7406\u689D\u4F8B",
    article: "\u7B2C 17 \u689D\uFF08\u6C11\u9593\u5305\u79DF\u4EE3\u7BA1\u6E1B\u5FB5\uFF09",
    url: "https://www.etax.nat.gov.tw/etwmain/tax-info/understanding/tax-q-and-a/national/individual-income-tax/taxation-scope/which-income/bjlJM08",
    effectiveFrom: "2023-06-27",
    cities: ["all"],
    checkedOn: "2026-11-20",
    confirmed: true,
    exceptions: "\u500B\u4EBA\u4F4F\u5B85\u6240\u6709\u6B0A\u4EBA\u59D4\u8A17\u4EE3\u7BA1\u696D\u6216\u51FA\u79DF\u4E88\u5305\u79DF\u696D\u8F49\u79DF\u3001\u79DF\u671F\u4E00\u5E74\u4EE5\u4E0A\u3001\u4F9B\u5C45\u4F4F\u4F7F\u7528\u3002\u884C\u653F\u9662 112.3.25 \u9662\u81FA\u5EFA\u5B57\u7B2C 1121005562 \u865F\u4EE4\u5EF6\u9577\u81F3 117.6.26\uFF0C\u689D\u4F8B\u898F\u5B9A\u4EE5\u5EF6\u9577\u4E00\u6B21\u70BA\u9650\uFF1B\u4E0D\u5F97\u8207\u4F4F\u5B85\u6CD5\u7B2C 15\u300123 \u689D\u91CD\u8907\u9069\u7528\u3002",
    summary: "\u6BCF\u5C4B\u6BCF\u6708\u79DF\u91D1\u6536\u5165 6,000 \u5143\u4EE5\u4E0B\u514D\u7A05\uFF1B6,000\u201320,000 \u5143\u90E8\u5206\u5FC5\u8981\u8CBB\u7528 53%\uFF1B\u8D85\u904E 20,000 \u5143\u90E8\u5206 43%\u3002"
  },
  {
    id: "rental-expense-standard",
    law: "\u8CA1\u653F\u90E8 115.5.18 \u53F0\u8CA1\u7A05\u5B57\u7B2C11404691701\u865F\u4EE4\uFF08\u8CA1\u7522\u79DF\u8CC3\u5FC5\u8981\u640D\u8017\u53CA\u8CBB\u7528\u6A19\u6E96\uFF09",
    article: "\u500B\u4EBA\u51FA\u79DF\u623F\u5C4B\uFF08\u4E00\u822C\uFF09",
    url: "https://gazette.nat.gov.tw/egFront/eguploadpubWrapper?file=%2FEG_FileManager%2Feguploadpub%2Feg032088%2Fch04%2Ftype2%2Fgov30%2Fnum6%2FEg.htm&metaid=165652",
    effectiveFrom: "2026-05-18",
    cities: ["all"],
    checkedOn: "2026-11-28",
    confirmed: false,
    exceptions: "\u89E3\u91CB\u4EE4\u8FF0\u660E\u300C\u73FE\u884C\u70BA\u6309\u79DF\u8CC3\u6536\u5165\u4E4B43\uFF05\u8A08\u7B97\u300D\uFF0C\u4F46\u672A\u6307\u5B9A\u9069\u7528\u6240\u5F97\u5E74\u5EA6\uFF1B115 \u5E74\u5EA6\u5C08\u5C6C\u6A19\u6E96\u516C\u544A\u5C1A\u672A\u67E5\u5F97\uFF0C\u672C\u5DE5\u5177\u4EE5 43% \u66AB\u4F30\u4E26\u6A19\u793A\u5F85\u67E5\u8B49\uFF0C\u4E0D\u5BA3\u7A31\u5DF2\u53D6\u5F97\u5E74\u5EA6\u6B63\u5F0F\u516C\u544A\u3002",
    summary: "\u4E00\u822C\u51FA\u79DF\u672A\u80FD\u63D0\u51FA\u8CBB\u7528\u8B49\u660E\u8005\uFF0C\u6309\u79DF\u91D1\u6536\u5165 43% \u8A08\u7B97\u5FC5\u8981\u640D\u8017\u53CA\u8CBB\u7528\uFF08\u73FE\u884C\u6A19\u6E96\uFF0C\u66AB\u4F30\uFF09\u3002"
  },
  {
    id: "income-tax-brackets-115",
    law: "\u8CA1\u653F\u90E8\u516C\u544A 115 \u5E74\u5EA6\u7D9C\u5408\u6240\u5F97\u7A05\u514D\u7A05\u984D\u3001\u6263\u9664\u984D\u53CA\u8AB2\u7A05\u7D1A\u8DDD",
    article: "\u7D9C\u5408\u6240\u5F97\u7A05\u8AB2\u7A05\u7D1A\u8DDD",
    url: "https://www.dot.gov.tw/singlehtml/ch26?cntId=cf5db69f558d42409aa56c70838e8802",
    effectiveFrom: "2025-11-27",
    incomeYear: 2026,
    cities: ["all"],
    checkedOn: "2026-11-28",
    confirmed: true,
    exceptions: "\u6240\u5F97\u5E74\u5EA6 115 \u5E74\uFF082026\uFF09\uFF0C116 \u5E74\uFF082027\uFF095 \u6708\u7533\u5831\u9069\u7528\uFF08\u5B98\u65B9\u9801\u5DF2\u78BA\u8A8D\uFF09\u3002\u7D1A\u8DDD\u91D1\u984D\u8F09\u65BC\u8A72\u516C\u544A\u9644\u4EF6 PDF\uFF08\u4E00\u89BD\u8868\u3001\u901F\u7B97\u516C\u5F0F\uFF09\uFF0C\u672C\u6B21\u672A\u80FD\u76F4\u63A5\u8B80\u53D6\u9644\u4EF6\uFF1B\u91D1\u984D\u4EE5\u7D2F\u9032\u5DEE\u984D\u81EA\u6211\u9A57\u7B97\u4E00\u81F4\u4E26\u8207\u5169\u8655\u4EE5\u4E0A\u6574\u7406\u4EA4\u53C9\u6838\u5C0D\u3002\u8ACB\u4EBA\u5DE5\u9EDE\u958B\u9644\u4EF6\u9010\u5B57\u78BA\u8A8D\u3002",
    summary: "0\u201361 \u842C 5%\uFF1B61\u2013138 \u842C 12%\uFF08\u7D2F\u9032\u5DEE\u984D 42,700\uFF09\uFF1B138\u2013277 \u842C 20%\uFF08153,100\uFF09\uFF1B277\u2013519 \u842C 30%\uFF08430,100\uFF09\uFF1B519 \u842C\u4EE5\u4E0A 40%\uFF08949,100\uFF09\u3002"
  },
  {
    id: "phase345-repair",
    law: "\u793E\u6703\u4F4F\u5B85\u5305\u79DF\u4EE3\u7BA1\u7B2C\u4E09\u671F\u81F3\u7B2C\u4E94\u671F\u8A08\u756B\u57F7\u884C\u8981\u9EDE\uFF08114.8.27 \u751F\u6548\uFF09",
    article: "\u7B2C\u516D\u9EDE\u7B2C\u4E00\u6B3E\u3001\u7B2C\u4E09\u5341\u516D\u9EDE\u3001\u9644\u8868\u4E09\uFF08\u4F4F\u5B85\u51FA\u79DF\u4FEE\u7E55\u734E\u52F5\u8CBB\uFF09",
    url: "https://udd.gov.taipei/events/eg4jnku-21042",
    effectiveFrom: "2025-08-27",
    phase: "3\u20135",
    cities: ["all"],
    checkedOn: "2026-11-28",
    confirmed: true,
    exceptions: "\u6BCF\u5E74\u4EE5\u5BE6\u969B\u4FEE\u7E55\u91D1\u984D\u6838\u8A08\uFF0C\u9010\u5E74\u7533\u8ACB\uFF0C\u6700\u9577\u4E09\u5E74\u3002\u63DB\u5C45\u6236\uFF08\u79C1\u63DB\u79C1\uFF09\u4E0D\u5F97\u91CD\u8907\u7533\u8ACB\u4E00\u822C\u6236\uFF0F\u5F31\u52E2\u6236\u734E\u52F5\u8CBB\u3002\u81FA\u5317\u5E02\u53E6\u5C0D 65 \u6B72\u4EE5\u4E0A\u9577\u8005\u627F\u79DF\u96FB\u68AF\u5927\u6A13\u6216\u4E00\u6A13\u7269\u4EF6\u52A0\u78BC\u6BCF\u5E74\u6700\u9AD8 1,500 \u5143\uFF08\u5E02\u5E9C\u81EA\u7C4C\uFF09\u3002",
    summary: "\u7B2C\u4E09\u3001\u56DB\u671F\uFF1A\u5305\u79DF\u3001\u4EE3\u79DF\u6BCF\u5E74\u6700\u9AD8 1 \u842C\u5143\u3002\u7B2C\u4E94\u671F\uFF1A\u5305\u79DF\u4E00\u822C\u6236 1 \u842C\u3001\u5305\u79DF\u5F31\u52E2\u6236 1.5 \u842C\u3001\u4EE3\u79DF\u4E00\u822C\u6236 8 \u5343\u3001\u4EE3\u79DF\u5F31\u52E2\u6236 1 \u842C\uFF1B\u63DB\u5C45\u5305\u79DF 3 \u842C\u3001\u63DB\u5C45\u4EE3\u79DF 1 \u842C\uFF08\u6BCF\u5E74\uFF09\u3002"
  },
  {
    id: "phase345-insurance",
    law: "\u793E\u6703\u4F4F\u5B85\u5305\u79DF\u4EE3\u7BA1\u7B2C\u4E09\u671F\u81F3\u7B2C\u4E94\u671F\u8A08\u756B\u57F7\u884C\u8981\u9EDE",
    article: "\u7B2C\u516D\u9EDE\u7B2C\u56DB\u6B3E\u3001\u7B2C\u4E09\u5341\u516B\u9EDE\u3001\u7B2C\u4E09\u5341\u516D\u9EDE\u7B2C\u4E09\u6B3E\u7B2C\u516D\u76EE",
    url: "https://udd.gov.taipei/events/eg4jnku-21042",
    phase: "3\u20135",
    cities: ["all"],
    checkedOn: "2026-11-28",
    confirmed: true,
    exceptions: "\u5305\u79DF\u6848\u61C9\u6295\u4FDD\uFF08\u5207\u7D50\u6216\u4FDD\u96AA\u696D\u4E0D\u53D7\u7406\u9664\u5916\uFF09\uFF1B\u4EE3\u79DF\u6848\u6BD4\u7167\u5305\u79DF\u6848\u4E0A\u9650\u3002\u9808\u542B\u7279\u6B8A\u4E8B\u6545\u623F\u5C4B\u8DCC\u50F9\u88DC\u511F\u4FDD\u96AA\u3001\u4F4F\u5B85\u706B\u96AA\u53CA\u5730\u9707\u57FA\u672C\u4FDD\u96AA\u3002",
    summary: "\u5C45\u5BB6\u5B89\u5168\u76F8\u95DC\u4FDD\u96AA\u8CBB\u6BCF\u5C4B\u6BCF\u5E74\u6700\u9AD8 3,500 \u5143\uFF0C\u6838\u5BE6\u88DC\u52A9\u3002"
  },
  {
    id: "phase345-notary",
    law: "\u793E\u6703\u4F4F\u5B85\u5305\u79DF\u4EE3\u7BA1\u7B2C\u4E09\u671F\u81F3\u7B2C\u4E94\u671F\u8A08\u756B\u57F7\u884C\u8981\u9EDE",
    article: "\u7B2C\u516D\u9EDE\u7B2C\u4E09\u6B3E\u3001\u7B2C\u4E09\u5341\u4E03\u9EDE\u3001\u9644\u8868\u56DB\uFF08\u516C\u8B49\u8CBB\uFF09",
    url: "https://udd.gov.taipei/events/eg4jnku-21042",
    phase: "3\u20135",
    cities: ["tpe", "ntpc"],
    checkedOn: "2026-11-28",
    confirmed: true,
    exceptions: "\u5305\u79DF\u5951\u7D04\u4E0D\u88DC\u52A9\u3002\u8F49\u79DF\u5951\u7D04\uFF08\u696D\u8005\u8207\u623F\u5BA2\uFF09\u53CA\u4EE3\u79DF\u6848\u79DF\u8CC3\u5951\u7D04\uFF08\u623F\u6771\u8207\u623F\u5BA2\uFF09\u53EF\u88DC\u52A9\uFF1B\u4EE3\u79DF\u5951\u7D04\u8F09\u660E\u4E0D\u516C\u8B49\u8996\u540C\u653E\u68C4\u3002\u5305\u79DF\u6848\u623F\u6771\u4E0D\u662F\u8F49\u79DF\u5951\u7D04\u7576\u4E8B\u4EBA\uFF0C\u6545\u672C\u5DE5\u5177\u4E0D\u5217\u5165\u623F\u6771\u73FE\u91D1\u6D41\u3002\u4E09\u5E74\u4E0A\u9650\u4F9D\u79DF\u8CC3\u4F4F\u5B85\u8A08\u7B97\u3002",
    summary: "\u7B2C\u4E94\u671F\u96D9\u5317\u4F9D\u5951\u7D04\u79DF\u671F\uFF1A1 \u5E74\u5167 4,500 \u5143\u30011\u20132 \u5E74 9,000 \u5143\u30012\u20133 \u5E74 13,500 \u5143\uFF1B\u4E09\u5E74\u5408\u8A08\u6700\u9AD8 13,500 \u5143\u3002\u7B2C\u4E09\u3001\u56DB\u671F\u6BCF\u6B21\u6700\u9AD8 4,500 \u5143\u3002"
  },
  {
    id: "phase345-rent-cap",
    law: "\u793E\u6703\u4F4F\u5B85\u5305\u79DF\u4EE3\u7BA1\u7B2C\u4E09\u671F\u81F3\u7B2C\u4E94\u671F\u8A08\u756B\u57F7\u884C\u8981\u9EDE",
    article: "\u7B2C\u516B\u9EDE\u3001\u7B2C\u5341\u56DB\u9EDE",
    url: "https://udd.gov.taipei/events/eg4jnku-21042",
    phase: "3\u20135",
    cities: ["tpe", "ntpc"],
    checkedOn: "2026-11-28",
    confirmed: true,
    exceptions: "\u7C3D\u7D04\u79DF\u91D1\u9808\u4F9D\u5730\u65B9\u4E3B\u7BA1\u6A5F\u95DC\u8A55\u5B9A\u4E4B\u5E02\u5834\u79DF\u91D1\uFF0C\u4E26\u7121\u689D\u4EF6\u6368\u53BB\u81F3\u767E\u4F4D\u6578\uFF1B\u8ECA\u4F4D\u3001\u6C34\u96FB\u74E6\u65AF\u3001\u7BA1\u7406\u8CBB\u4E0D\u5F97\u8A08\u5165\u3002",
    summary: "\u5E02\u5834\u79DF\u91D1\u4E0A\u9650\uFF1A\u81FA\u5317\u5E02 39,000 \u5143\u3001\u65B0\u5317\u5E02 35,000 \u5143\uFF08\u6BCF\u6708\uFF09\u3002"
  },
  {
    id: "suite-rent-cap",
    law: "\u96D9\u5317\u793E\u6703\u4F4F\u5B85\u5305\u79DF\u4EE3\u7BA1\u8A08\u756B\u516C\u544A\uFF08\u5957\u623F\uFF0F\u5206\u79DF\u5957\u623F\uFF09",
    article: "\u5957\u623F\u79DF\u91D1\u4E0A\u9650",
    url: "\uFF08\u672A\u53D6\u5F97\u5B98\u65B9\u539F\u6587\uFF09",
    cities: ["tpe", "ntpc"],
    checkedOn: "2026-11-28",
    confirmed: false,
    exceptions: "\u57F7\u884C\u8981\u9EDE\u7B2C\u516B\u9EDE\u672A\u5340\u5206\u6574\u5C64\u8207\u5957\u623F\uFF1B\u7DB2\u7AD9\u820A\u7248\u66FE\u5BEB\u5957\u623F\u65B0\u5317 21,000\u3001\u53F0\u5317 24,000\uFF0C\u5C1A\u672A\u627E\u5230\u5B98\u65B9\u4F9D\u64DA\u3002",
    summary: "\u57F7\u884C\u8981\u9EDE\u8207\u4E2D\u592E\u7248\u5747\u7121\u5957\u623F\u5C08\u5C6C\u4E0A\u9650\uFF1B21,000\uFF0F24,000 \u4E0D\u4F5C\u8CC7\u683C\u6392\u9664\uFF0C\u5957\u623F\u53EA\u5957\u7528\u7E23\u5E02\u4E0A\u9650\u4E26\u6A19\u793A\u5F85\u67E5\u8B49\u3002"
  },
  {
    id: "plan-central-hurc",
    law: "\u570B\u5BB6\u4F4F\u5B85\u53CA\u90FD\u5E02\u66F4\u65B0\u4E2D\u5FC3\u793E\u6703\u4F4F\u5B85\u5305\u79DF\u4EE3\u7BA1\uFF08\u4E2D\u592E\u7248\uFF09\u7B2C\u4E09\u671F\u81F3\u7B2C\u4E94\u671F\u8A08\u756B\u57F7\u884C\u8981\u9EDE",
    article: "\u5168\u6587 50 \u9EDE\uFF08114.9.30 \u6838\u5B9A\uFF09\uFF1B\u7B2C\u4E09\u5341\u516D\u9EDE\u7B2C\u4E00\u6B3E\u7B2C\u516D\u76EE\uFF08\u4EE3\u79DF\u4FDD\u96AA\u6BD4\u7167\u5305\u79DF\uFF09",
    url: "https://www.hurc.org.tw/hurc/docDetail?doc_id=1275&pid=81&uid=132",
    effectiveFrom: "2025-09-30",
    phase: "3\u20135",
    cities: ["all"],
    checkedOn: "2026-11-28",
    confirmed: true,
    exceptions: "\u4E2D\u592E\u7248\u9069\u7528\u4F4F\u90FD\u4E2D\u5FC3\u8FA6\u7406\u4E4B\u7E23\u5E02\uFF1B\u96D9\u5317\u70BA\u5730\u65B9\u653F\u5E9C\u8FA6\u7406\u4E4B\u5730\u65B9\u7248\uFF0C\u4E0D\u5F97\u6DF7\u7528\u4E2D\u592E\u7248\u88DC\u52A9\u3002",
    summary: "\u4EE3\u79DF\u6848\u6295\u4FDD\u5C45\u5BB6\u5B89\u5168\u4FDD\u96AA\u8005\uFF0C\u88DC\u52A9\u4E0A\u9650\u8207\u6295\u4FDD\u898F\u5B9A\u6BD4\u7167\u5305\u79DF\u6848\uFF08\u6BCF\u5C4B\u6BCF\u5E74 3,500 \u5143\uFF09\uFF1B\u7121\u5957\u623F\u5C08\u5C6C\u79DF\u91D1\u4E0A\u9650\u3002"
  },
  {
    id: "plan-tpe-local",
    law: "\u81FA\u5317\u5E02\u793E\u6703\u4F4F\u5B85\u5305\u79DF\u4EE3\u7BA1\u7B2C 5 \u671F\u8A08\u756B\u5167\u5BB9\uFF08\u5730\u65B9\u7248\uFF09",
    article: "\u4E09\u8CBB\u88DC\u52A9\u3001\u9577\u8005\u52A0\u78BC",
    url: "https://udd.gov.taipei/events/eg4jnku-21042",
    phase: "5",
    cities: ["tpe"],
    checkedOn: "2026-11-28",
    confirmed: true,
    exceptions: "\u5B98\u65B9\u9801\uFF1A\u4FDD\u96AA\u8CBB\u9069\u7528\u5305\u79DF\u5305\u7BA1\u65B9\u6848\u3001\u516C\u8B49\u8CBB\uFF08\u623F\u6771\u7AEF\uFF09\u9069\u7528\u4EE3\u79DF\u4EE3\u7BA1\u65B9\u6848\uFF1B\u672A\u5217\u4E00\u822C\u4FEE\u7E55\u91D1\u984D\u3002\u51FA\u79DF\u4E88 65 \u6B72\u4EE5\u4E0A\u5F31\u52E2\u9577\u8005\u4E4B\u96FB\u68AF\u5927\u6A13\u6216\u4E00\u6A13\u7269\u4EF6\uFF0C\u4FEE\u7E55\u6BCF\u5E74\u52A0\u78BC\u6700\u9AD8 1,500 \u5143\u3002",
    summary: "\u81FA\u5317\u5E02\u5730\u65B9\u7248\uFF1A\u4FDD\u96AA\u88DC\u52A9\u9650\u5305\u79DF\uFF1B\u623F\u6771\u516C\u8B49\u88DC\u52A9\u9650\u4EE3\u79DF\uFF1B\u9577\u8005\u52A0\u78BC\u4FEE\u7E55 1,500 \u5143\uFF0F\u5E74\u3002"
  },
  {
    id: "plan-ntpc-local",
    law: "\u65B0\u5317\u5E02\u793E\u6703\u4F4F\u5B85\u5305\u79DF\u4EE3\u7BA1\u8A08\u756B\uFF08\u5730\u65B9\u7248\uFF09\u5B98\u65B9\u8AAA\u660E",
    article: "\u623F\u6771\u88DC\u52A9\u8207\u79DF\u7A05\u512A\u60E0",
    url: "https://wedid.ntpc.gov.tw/Governance/Detail/4kdqlJ2ZlQje",
    cities: ["ntpc"],
    checkedOn: "2026-11-28",
    confirmed: false,
    exceptions: "\u5B98\u65B9\u9801\u5217\u4FEE\u7E55\u6BCF\u5E74\u6BCF\u8655 1 \u842C\u5143\u3001\u4FDD\u96AA\u6BCF\u5E74\u6BCF\u5C4B\u6700\u9AD8 3,500 \u5143\u3001\u516C\u8B49\u6BCF\u5E74\u6BCF\u4EF6\u6700\u9AD8 4,500 \u5143\uFF0C\u672A\u5340\u5206\u5305\u79DF\uFF0F\u4EE3\u7BA1\u3001\u4E00\u822C\uFF0F\u5F31\u52E2\u3001\u7B2C\u4E94\u671F\u79DF\u671F\u7D1A\u8DDD\uFF1B\u8207\u5167\u653F\u90E8\u57F7\u884C\u8981\u9EDE\u7B2C\u4E94\u671F\u9644\u8868\u4E0D\u4E00\u81F4\u8655\u5F85\u65B0\u5317\u5E02\u57CE\u9109\u5C40\u78BA\u8A8D\u3002",
    summary: "\u65B0\u5317\u5E02\u5B98\u65B9\u9801\uFF1A\u4FEE\u7E55 1 \u842C\uFF0F\u5E74\u3001\u4FDD\u96AA 3,500\uFF0F\u5E74\u3001\u516C\u8B49 4,500\uFF0F\u4EF6\uFF1B\u623F\u5C4B\u7A05\u6BD4\u7167\u81EA\u7528\u3001\u5730\u50F9\u7A05\u6E1B\u5FB5 80%\u3001\u7D9C\u6240\u7A05 15,000 \u514D\u7A05\u8D85\u904E\u90E8\u5206 60%\u3002"
  },
  {
    id: "plan-nlma",
    law: "\u5167\u653F\u90E8\u570B\u571F\u7BA1\u7406\u7F72 \u793E\u6703\u4F4F\u5B85\u5305\u79DF\u4EE3\u7BA1\u7B2C\u4E09\u671F\u81F3\u7B2C\u4E94\u671F\u8A08\u756B\u57F7\u884C\u8981\u9EDE",
    article: "\u6CD5\u898F\u9801",
    url: "https://www.nlma.gov.tw/ch/legislation/law%26regunu/7239",
    cities: ["all"],
    checkedOn: "2026-11-28",
    confirmed: false,
    exceptions: "\u570B\u571F\u7F72\u9801\u9762\u9700 JavaScript\uFF0C\u672C\u6B21\u7121\u6CD5\u8B80\u53D6\u5167\u5BB9\uFF1B\u8981\u9EDE\u689D\u6587\u6539\u4EE5\u81FA\u5317\u5E02\u90FD\u767C\u5C40\u8F49\u8F09\u4E4B 114.8.27 \u767C\u5E03\u7248 PDF \u6838\u5C0D\u3002",
    summary: "\u5167\u653F\u90E8\u7248\u57F7\u884C\u8981\u9EDE\uFF08114.8.27 \u767C\u5E03\u751F\u6548\uFF09\u3002"
  }
];
var findSource = (id) => LEGAL_SOURCES.find((s) => s.id === id);
export {
  BRACKETS_2026,
  BRACKETS_BY_INCOME_YEAR,
  CITY_NAME,
  CORE_VERSION,
  EXAMPLES,
  HOUSE_LAND_RULES,
  INCOME_TAX,
  INSURANCE_CAP,
  LAND_PIVOT,
  LAND_SELF_RATE_PER_MILLE,
  LAND_TIERS,
  LEGAL_DATA_CHECKED_ON,
  LEGAL_DATA_VERSION,
  LEGAL_SOURCES,
  NOTARY_3Y_CAP,
  PARAMS_VERIFIED_ON,
  RATE_BRACKETS,
  REPAIR_MAX_YEARS,
  SCHEME_IDS,
  SCHEME_NAME,
  SOCIAL_RENT_CAP,
  SUBSIDY,
  TAX_RULES,
  TENANT_LIMITS,
  TPE_ELDER_BONUS,
  WEAK_STATUS,
  agentInsuranceStatus,
  civilIncentiveMonths,
  compareSchemes,
  defaultPlan,
  findSource,
  incrementalIncomeTax,
  landPivot,
  marginalRate,
  notaryCap,
  num,
  progressiveTax,
  repairCap,
  simpleCompare,
  taxableRental,
  validateCompareInput
};
