// 本檔由安收客 ansure.tw 計算核心自動同步，請勿直接修改；以 lib/rental-calc 為準。
import test from "node:test";
import assert from "node:assert/strict";
import {
  compareSchemes, simpleCompare, taxableRental, repairCap, notaryCap, num,
  progressiveTax, incrementalIncomeTax, marginalRate, LEGAL_SOURCES,
  type CompareInput, type SchemeId, validateCompareInput, civilIncentiveMonths, EXAMPLES, compareSchemes as cmp,
} from "../src/index";

const one = (input: Omit<CompareInput, "schemes">, id: SchemeId, s: CompareInput["schemes"][SchemeId]) =>
  compareSchemes({ ...input, schemes: { [id]: s } })[0];
const near = (a: number, b: number, d = 0.5) => assert.ok(Math.abs(a - b) <= d, `${a} ≠ ${b}`);
const simple = { city: "ntpc" as const, mode: "simple" as const, marginalRate: 0.2 };

test("月租 0 元：各方案收入、稅、淨額皆為 0", () => {
  for (const r of simpleCompare({ city: "ntpc", monthlyRent: 0, marginalRate: 0.4 })) {
    assert.equal(r.grossRent, 0);
    assert.equal(r.incomeTax, 0);
    assert.equal(r.netCashFlow, 0);
  }
});

test("免稅額邊界：低於／等於／超過", () => {
  assert.equal(taxableRental("publicLandlord", 14999, 12), 0);
  assert.equal(taxableRental("publicLandlord", 15000, 12), 0);
  assert.equal(taxableRental("publicLandlord", 15001, 12), Math.round(1 * 0.57 * 12));
  assert.equal(taxableRental("socialMaster", 15000, 12), 0);
  assert.equal(taxableRental("socialAgent", 16000, 12), Math.round(1000 * 0.4 * 12));
  assert.equal(taxableRental("general", 10000, 12), Math.round(10000 * 0.57 * 12)); // 一般出租無免稅額
});

test("民間代管 6,000／20,000 分界", () => {
  assert.equal(taxableRental("civilAgent", 6000, 12), 0);
  assert.equal(taxableRental("civilAgent", 20000, 12), Math.round(14000 * 0.47 * 12));
  assert.equal(taxableRental("civilAgent", 20001, 12), Math.round((14000 * 0.47 + 1 * 0.57) * 12));
  assert.equal(taxableRental("civilAgent", 30000, 12), Math.round((14000 * 0.47 + 10000 * 0.57) * 12));
});

test("民間代管不自動適用優惠：租期未滿一年改按一般 43%", () => {
  const r = one(simple, "civilAgent", { monthlyRent: 30000, leaseOneYearPlus: false });
  assert.equal(r.taxableIncome, Math.round(30000 * 0.57 * 12));
  assert.ok(r.reasons.some((x) => x.includes("第 17 條")));
});

test("公益出租人：房客未享租金補貼即不適用", () => {
  assert.equal(one(simple, "publicLandlord", { monthlyRent: 20000, tenantHasRentSubsidy: false }).applicable, false);
});

test("115 年度級距：61 萬／138 萬／277 萬／519 萬與累進差額一致", () => {
  const diff = [[610000, 0.05, 0], [1380000, 0.12, 42700], [2770000, 0.2, 153100], [5190000, 0.3, 430100], [8000000, 0.4, 949100]] as const;
  for (const [x, r, d] of diff) assert.equal(progressiveTax(x), Math.round(x * r - d));
  assert.equal(marginalRate(610000), 0.05);
  assert.equal(marginalRate(610001), 0.12);
});

test("進階：所得跨越累進級距，增額 = 加入後稅額 − 原本稅額", () => {
  // 原本 60 萬（5%），租賃所得 5 萬 → 1 萬在 5%、4 萬在 12%
  assert.equal(incrementalIncomeTax(600000, 50000), 10000 * 0.05 + 40000 * 0.12);
  const r = one({ city: "ntpc", mode: "advanced", baseNetIncome: 600000 }, "general", { monthlyRent: 10000 });
  assert.equal(r.taxableIncome, 68400);
  assert.equal(r.incomeTax, incrementalIncomeTax(600000, 68400));
});

test("修繕：無支出＝無補助；低於上限全額；超過上限只補上限", () => {
  const base = { ...simple, phase: 5 as const };
  assert.equal(one({ ...base, repair: 0 }, "socialMaster", { monthlyRent: 20000 }).subsidy.repair, 0);
  assert.equal(one({ ...base, repair: 6000 }, "socialMaster", { monthlyRent: 20000 }).subsidy.repair, 6000);
  assert.equal(one({ ...base, repair: 50000 }, "socialMaster", { monthlyRent: 20000 }).subsidy.repair, 10000);
});

test("第五期修繕上限：包租／代租 × 一般／弱勢／換居", () => {
  assert.deepEqual(
    [repairCap("socialMaster", 5, "general"), repairCap("socialMaster", 5, "weak"), repairCap("socialAgent", 5, "general"), repairCap("socialAgent", 5, "weak"), repairCap("socialMaster", 5, "relocation"), repairCap("socialAgent", 5, "relocation")],
    [10000, 15000, 8000, 10000, 30000, 10000],
  );
  assert.equal(repairCap("socialAgent", 4, "weak"), 10000);
});

test("修繕補助最長三年：第 4 年起為 0", () => {
  const r = one({ ...simple, repair: 10000, contractYear: 4 }, "socialMaster", { monthlyRent: 20000 });
  assert.equal(r.subsidy.repair, 0);
  assert.equal(r.costs.repair, 10000);
});

test("公證：無公證＝0；依租期 4,500/9,000/13,500；包租房東不列", () => {
  assert.deepEqual([notaryCap(5, 1), notaryCap(5, 2), notaryCap(5, 3), notaryCap(4, 3)], [4500, 9000, 13500, 4500]);
  const agent = (notaryLeaseYears: number) =>
    one({ ...simple, notaryPaidThisYear: 20000, notaryLeaseYears }, "socialAgent", { monthlyRent: 20000 });
  assert.equal(agent(1).subsidy.notary, 4500);
  assert.equal(agent(2).subsidy.notary, 9000);
  assert.equal(agent(3).subsidy.notary, 13500);
  assert.equal(one({ ...simple }, "socialAgent", { monthlyRent: 20000 }).subsidy.notary, 0);
  const master = one({ ...simple, notaryPaidThisYear: 20000 }, "socialMaster", { monthlyRent: 20000 });
  assert.equal(master.costs.notary, 0);
  assert.equal(master.subsidy.notary, 0);
});

test("補助不超過實際支出，也不以最高額直接加進淨收益", () => {
  const r = one({ ...simple, repair: 3000, insurance: 1000 }, "socialMaster", { monthlyRent: 15000 });
  assert.equal(r.subsidy.total, 4000);
  assert.equal(r.netCashFlow, 180000); // 15000×12，稅 0，支出 4,000 被補助 4,000 抵銷
});

test("必要費用率不是現金支出：一般出租淨額 = 租金 − 稅", () => {
  const r = one(simple, "general", { monthlyRent: 20000 });
  assert.equal(r.netCashFlow, 240000 - Math.round(240000 * 0.57 * 0.2));
});

test("台北／新北租金上限", () => {
  assert.equal(one({ ...simple, city: "ntpc" }, "socialMaster", { monthlyRent: 35000 }).applicable, true);
  assert.equal(one({ ...simple, city: "ntpc" }, "socialMaster", { monthlyRent: 35001 }).applicable, false);
  assert.equal(one({ ...simple, city: "tpe" }, "socialAgent", { monthlyRent: 39000 }).applicable, true);
  assert.equal(one({ ...simple, city: "tpe" }, "socialAgent", { monthlyRent: 39100 }).netCashFlow, null);
});

test("獨立套房與分租套房：不以 21,000／24,000 排除，只套縣市上限並標示待查證", () => {
  for (const unitType of ["legalSuite", "subletRoom"] as const) {
    const r = one({ ...simple, unitType }, "socialMaster", { monthlyRent: 30000 }); // 高於舊站 21,000，低於新北 35,000
    assert.equal(r.applicable, true);
    assert.equal(r.status, "pending");
  }
  assert.ok(one({ ...simple, unitType: "subletRoom" }, "socialAgent", { monthlyRent: 15000 }).pendingItems.some((x) => x.includes("分租套房")));
  assert.equal(one({ ...simple, city: "tpe", unitType: "whole" }, "socialMaster", { monthlyRent: 30000 }).status, "verified");
});

test("收租未滿一年：免稅額按實收月數計算，空租損失獨立列示", () => {
  const r = one(simple, "socialAgent", { monthlyRent: 25000, vacancyMonths: 2, arrearsMonths: 1 });
  assert.equal(r.grossRent, 225000);
  assert.equal(r.lostRent, 75000);
  assert.equal(r.taxableIncome, Math.round(10000 * 0.4 * 9));
});

test("不同方案實際租金：各自計算", () => {
  const [g, s] = compareSchemes({ ...simple, schemes: { general: { monthlyRent: 30000 }, socialMaster: { monthlyRent: 26000 } } });
  assert.equal(g.grossRent, 360000);
  assert.equal(s.grossRent, 312000);
});

test("不合法輸入：負數、NaN、Infinity、空字串、極大值、小數", () => {
  assert.deepEqual([num(-5), num(NaN), num(Infinity), num(""), num("abc"), num(1e20), num(1.5)], [0, 0, 0, 0, 0, 1e10, 1.5]);
  const r = one(simple, "general", { monthlyRent: NaN, startMonth: -3 });
  assert.equal(r.netCashFlow, 0);
  const r2 = one({ ...simple, marginalRate: 9 }, "general", { monthlyRent: 10000 });
  assert.equal(r2.incomeTax, Math.round(68400 * 0.4)); // 稅率上限 40%
});

test("社宅不預設最有利：低稅率、民間租金較高時一般出租可勝出", () => {
  const rs = compareSchemes({ ...simple, marginalRate: 0.05, schemes: { general: { monthlyRent: 32000 }, socialMaster: { monthlyRent: 26000 } } });
  assert.ok(rs[0].netCashFlow! > rs[1].netCashFlow!);
});

test("法規版本檔：每筆都有來源、查核日；未確認項目存在且被標示", () => {
  for (const s of LEGAL_SOURCES) {
    assert.ok(s.url && s.checkedOn && s.summary, s.id);
  }
  assert.ok(LEGAL_SOURCES.some((s) => !s.confirmed));
});

// ── V2.1 補充測試 ─────────────────────────────────────────
test("公證費發生在第二年、第三年（續約）仍可補助，不限第一年", () => {
  for (const contractYear of [2, 3]) {
    const r = one({ ...simple, contractYear, notaryPaidThisYear: 4500, notaryLeaseYears: 1 }, "socialAgent", { monthlyRent: 20000 });
    assert.equal(r.costs.notary, 4500);
    assert.equal(r.subsidy.notary, 4500);
  }
});

test("公證費部分已核銷：三年上限扣除已申領額度", () => {
  const r = one({ ...simple, notaryPaidThisYear: 9000, notaryLeaseYears: 2, notaryPriorClaimed: 9000 }, "socialAgent", { monthlyRent: 20000 });
  assert.equal(r.subsidy.notary, 4500); // 13,500 − 9,000
  const full = one({ ...simple, notaryPaidThisYear: 4500, notaryPriorClaimed: 13500 }, "socialAgent", { monthlyRent: 20000 });
  assert.equal(full.subsidy.notary, 0);
});

test("無保險支出：保險補助為 0", () => {
  assert.equal(one({ ...simple, insurance: 0 }, "socialMaster", { monthlyRent: 20000 }).subsidy.insurance, 0);
});

test("不同計畫版本保險資格：中央版代租適用、臺北地方版代租不列、新北地方版待查證不列", () => {
  const ins = (planVersion: "central" | "tpe-local" | "ntpc-local", id: "socialAgent" | "socialMaster") =>
    one({ ...simple, insurance: 3000, planVersion }, id, { monthlyRent: 20000 });
  assert.equal(ins("central", "socialAgent").subsidy.insurance, 3000);
  assert.equal(ins("tpe-local", "socialAgent").subsidy.insurance, 0);
  const n = ins("ntpc-local", "socialAgent");
  assert.equal(n.subsidy.insurance, 0);
  assert.ok(n.pendingItems.some((x) => x.includes("保險")));
  for (const p of ["central", "tpe-local", "ntpc-local"] as const) assert.equal(ins(p, "socialMaster").subsidy.insurance, 3000);
});

test("市場評定租金超過上限，但房東簽約租金低於上限：仍適用", () => {
  const r = one({ ...simple, city: "tpe" }, "socialMaster", { monthlyRent: 38000, assessedRent: 42000 });
  assert.equal(r.applicable, true);
  assert.ok(r.reasons.some((x) => x.includes("仍可適用")));
  assert.equal(one(simple, "socialAgent", { monthlyRent: 30000, assessedRent: 28000 }).applicable, false); // 簽約高於評定
});

test("個人與法人房東：法人不提供個人綜所稅結果", () => {
  const corp = compareSchemes({ ...simple, taxpayer: "corporate", schemes: { general: { monthlyRent: 20000 }, socialMaster: { monthlyRent: 20000 } } });
  for (const r of corp) {
    assert.equal(r.applicable, false);
    assert.equal(r.netCashFlow, null);
  }
  assert.notEqual(one({ ...simple, taxpayer: "individual" }, "general", { monthlyRent: 20000 }).netCashFlow, null);
});

test("包租業者照約付租但房客欠租：房東收入不減；代租案則減少", () => {
  const m = one(simple, "socialMaster", { monthlyRent: 20000, arrearsMonths: 3, vacancyMonths: 1 });
  assert.equal(m.grossRent, 240000);
  assert.equal(m.lostRent, 0);
  const a = one(simple, "socialAgent", { monthlyRent: 20000, arrearsMonths: 3 });
  assert.equal(a.grossRent, 180000);
  assert.equal(a.lostRent, 60000);
});

test("年中開始出租：契約月數、課稅月數分開；民間代管優惠期間不同（2028 年只到 6 月）", () => {
  const r = one(simple, "socialAgent", { monthlyRent: 20000, startMonth: 7 });
  assert.deepEqual([r.contractMonths, r.collectedMonths, r.grossRent], [6, 6, 120000]);
  assert.equal(civilIncentiveMonths(2026, 1, 12), 12);
  assert.equal(civilIncentiveMonths(2028, 1, 12), 6);
  assert.equal(civilIncentiveMonths(2028, 4, 9), 3);
  assert.equal(civilIncentiveMonths(2029, 1, 12), 0);
  const c = one({ ...simple, incomeYear: 2028 }, "civilAgent", { monthlyRent: 20000, startMonth: 4 });
  assert.equal(c.incentiveMonths, 3);
  assert.equal(c.taxableIncome, Math.round(14000 * 0.47 * 3 + 20000 * 0.57 * 6));
});

test("所得跨越每個累進稅率級距：增額逐級正確", () => {
  const cases: [number, number, number][] = [
    [600000, 20000, 10000 * 0.05 + 10000 * 0.12],
    [1370000, 20000, 10000 * 0.12 + 10000 * 0.2],
    [2760000, 20000, 10000 * 0.2 + 10000 * 0.3],
    [5180000, 20000, 10000 * 0.3 + 10000 * 0.4],
    [0, 6000000, progressiveTax(6000000)],
  ];
  for (const [base, add, exp] of cases) near(incrementalIncomeTax(base, add), exp, 1);
});

test("費用不重複扣除：淨額 = 實收 − 稅 − 各項支出各一次 + 補助", () => {
  const r = one({ ...simple, repair: 5000, insurance: 2000 }, "general", { monthlyRent: 30000, mgmtFeePct: 10, brokerFee: 15000, otherCost: 1000, propertyTax: 8000 });
  const c = r.costs;
  assert.equal(c.mgmt, 36000);
  const sum = c.mgmt + c.broker + c.other + c.repair + c.insurance + c.notary + c.propertyTax;
  assert.equal(sum, 36000 + 15000 + 1000 + 5000 + 2000 + 0 + 8000);
  assert.equal(r.netCashFlow, r.grossRent - r.incomeTax - sum + r.subsidy.total);
});

test("無效輸入：validateCompareInput 回報錯誤（介面據此禁止複製列印）", () => {
  assert.deepEqual(validateCompareInput(EXAMPLES.sameRent), []);
  const bad = validateCompareInput({ city: "ntpc", mode: "simple", marginalRate: 0.5, schemes: { general: { monthlyRent: -1, startMonth: 0, mgmtFeePct: 120 } } });
  assert.ok(bad.length >= 4, bad.join("|"));
  assert.ok(validateCompareInput({ city: "ntpc", mode: "simple", schemes: { general: { monthlyRent: NaN } } }).length > 0);
  assert.ok(validateCompareInput({ city: "ntpc", mode: "simple", schemes: {} }).length > 0);
});

test("社宅不一定最有利：網站靜態範例 socialNotBest 一般出租較高", () => {
  const [g, m, a] = cmp(EXAMPLES.socialNotBest);
  assert.ok(g.netCashFlow! > m.netCashFlow! && g.netCashFlow! > a.netCashFlow!);
});
