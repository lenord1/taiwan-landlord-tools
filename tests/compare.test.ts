// 本檔由安收客 ansure.tw 計算核心自動同步，請勿直接修改；以 lib/rental-calc 為準。
import test from "node:test";
import assert from "node:assert/strict";
import {
  compareSchemes, simpleCompare, taxableRental, repairCap, notaryCap, validateCompareInput, civilIncentiveMonths,
  progressiveTax, incrementalIncomeTax, marginalRate, LEGAL_SOURCES, EXAMPLES, CompareInputError, PLANS_FOR_CITY,
  type CompareInput, type SchemeId, type SchemeInput,
} from "../src/index";

const near = (a: number, b: number, d = 0.5) => assert.ok(Math.abs(a - b) <= d, `${a} ≠ ${b}`);
type Base = Omit<CompareInput, "schemes">;
const one = (input: Base, id: SchemeId, s: SchemeInput) => compareSchemes({ ...input, schemes: { [id]: s } })[0];
const simple: Base = { city: "ntpc", mode: "simple", marginalRate: 0.2 };
const central: Base = { ...simple, planVersion: "central" };
const throws = (input: unknown, re: RegExp) =>
  assert.throws(() => compareSchemes(input as CompareInput), (e: unknown) => e instanceof CompareInputError && re.test(e.message));

// ── 稅額 ────────────────────────────────────────────────
test("月租 0 元：收入、稅、淨額皆為 0，且不認定補助", () => {
  for (const r of simpleCompare({ city: "ntpc", monthlyRent: 0, marginalRate: 0.4 })) {
    assert.equal(r.grossRent, 0);
    assert.equal(r.incomeTax, 0);
    assert.equal(r.netCashFlow, 0);
  }
  const r = one({ ...central, repair: 5000 }, "socialMaster", { monthlyRent: 0 });
  assert.equal(r.subsidy.total, 0);
  assert.ok(r.reasons.some((x) => x.includes("月租 0 元")));
});

test("免稅額邊界：低於／等於／超過", () => {
  assert.equal(taxableRental("publicLandlord", 14999, 12), 0);
  assert.equal(taxableRental("publicLandlord", 15000, 12), 0);
  assert.equal(taxableRental("publicLandlord", 15001, 12), Math.round(1 * 0.57 * 12));
  assert.equal(taxableRental("socialMaster", 15000, 12), 0);
  assert.equal(taxableRental("socialAgent", 16000, 12), Math.round(1000 * 0.4 * 12));
  assert.equal(taxableRental("general", 10000, 12), Math.round(10000 * 0.57 * 12));
});

test("民間代管 6,000／20,000 分界", () => {
  assert.equal(taxableRental("civilAgent", 6000, 12), 0);
  assert.equal(taxableRental("civilAgent", 20000, 12), Math.round(14000 * 0.47 * 12));
  assert.equal(taxableRental("civilAgent", 20001, 12), Math.round((14000 * 0.47 + 1 * 0.57) * 12));
});

test("民間代管不自動適用優惠：租期未滿一年改按 43%；未提供要件標示假設", () => {
  const r = one(simple, "civilAgent", { monthlyRent: 30000, leaseOneYearPlus: false });
  assert.equal(r.taxableIncome, Math.round(30000 * 0.57 * 12));
  const a = one(simple, "civilAgent", { monthlyRent: 30000 });
  assert.equal(a.status, "pending");
  assert.ok(a.assumptions.length > 0);
  assert.equal(one(simple, "civilAgent", { monthlyRent: 18000, leaseOneYearPlus: true }).assumptions.length, 0);
});

test("公益出租人：房客未享租金補貼不適用；未提供則標示假設", () => {
  assert.equal(one(simple, "publicLandlord", { monthlyRent: 20000, tenantHasRentSubsidy: false }).applicable, false);
  const r = one(simple, "publicLandlord", { monthlyRent: 20000 });
  assert.equal(r.status, "pending");
  assert.ok(r.assumptions[0].includes("假設"));
});

test("115 年度級距與累進差額", () => {
  const rows = [[610000, 0.05, 0], [1380000, 0.12, 42700], [2770000, 0.2, 153100], [5190000, 0.3, 430100], [8000000, 0.4, 949100]] as const;
  for (const [x, r, d] of rows) assert.equal(progressiveTax(x), Math.round(x * r - d));
  assert.equal(marginalRate(610001), 0.12);
});

test("所得跨越每個累進稅率級距", () => {
  const cases: [number, number, number][] = [
    [600000, 20000, 10000 * 0.05 + 10000 * 0.12],
    [1370000, 20000, 10000 * 0.12 + 10000 * 0.2],
    [2760000, 20000, 10000 * 0.2 + 10000 * 0.3],
    [5180000, 20000, 10000 * 0.3 + 10000 * 0.4],
  ];
  for (const [base, add, exp] of cases) near(incrementalIncomeTax(base, add), exp, 1);
  const r = one({ city: "ntpc", mode: "advanced", baseNetIncome: 600000 }, "general", { monthlyRent: 10000 });
  assert.equal(r.incomeTax, incrementalIncomeTax(600000, 68400));
});

// ── 計畫版本 ─────────────────────────────────────────────
test("計畫版本預設未確認：補助不列入淨現金流", () => {
  const r = one({ ...simple, repair: 10000, insurance: 3500 }, "socialMaster", { monthlyRent: 20000 });
  assert.equal(r.subsidy.total, 0);
  assert.equal(r.status, "pending");
  assert.ok(r.pendingItems.some((x) => x.includes("計畫版本未確認")));
});

test("縣市與計畫版本組合：臺北不得選新北地方版，反之亦然", () => {
  throws({ ...simple, city: "tpe", planVersion: "ntpc-local", schemes: { general: { monthlyRent: 1 } } }, /臺北市不可選擇/);
  throws({ ...simple, city: "ntpc", planVersion: "tpe-local", schemes: { general: { monthlyRent: 1 } } }, /新北市不可選擇/);
  assert.deepEqual(PLANS_FOR_CITY.tpe, ["unconfirmed", "central", "tpe-local"]);
  throws({ ...simple, tpeElderBonus: true, schemes: { general: { monthlyRent: 1 } } }, /長者|臺北/);
});

test("不同計畫版本保險資格：中央版代租適用並正確計算、臺北地方版不列、新北地方版待查證", () => {
  const ins = (city: "tpe" | "ntpc", planVersion: "central" | "tpe-local" | "ntpc-local", id: "socialAgent" | "socialMaster") =>
    one({ ...simple, city, insurance: 3000, planVersion }, id, { monthlyRent: 20000 });
  assert.equal(ins("tpe", "central", "socialAgent").subsidy.insurance, 3000);
  assert.equal(one({ ...simple, insurance: 9000, planVersion: "central" }, "socialAgent", { monthlyRent: 20000 }).subsidy.insurance, 3500);
  assert.equal(ins("tpe", "tpe-local", "socialAgent").subsidy.insurance, 0);
  const n = ins("ntpc", "ntpc-local", "socialAgent");
  assert.equal(n.subsidy.insurance, 0);
  assert.equal(n.status, "pending");
  for (const [c, p] of [["tpe", "central"], ["tpe", "tpe-local"], ["ntpc", "ntpc-local"]] as const) assert.equal(ins(c, p, "socialMaster").subsidy.insurance, 3000);
});

test("臺北地方版長者加碼：修繕上限 +1,500", () => {
  const r = one({ ...simple, city: "tpe", planVersion: "tpe-local", tpeElderBonus: true, tenantType: "weak", repair: 30000 }, "socialMaster", { monthlyRent: 20000 });
  assert.equal(r.subsidy.repair, 16500);
});

// ── 補助 ────────────────────────────────────────────────
test("修繕：無支出、低於上限、超過上限、第 4 年起為 0", () => {
  assert.equal(one({ ...central, repair: 0 }, "socialMaster", { monthlyRent: 20000 }).subsidy.repair, 0);
  assert.equal(one({ ...central, repair: 6000 }, "socialMaster", { monthlyRent: 20000 }).subsidy.repair, 6000);
  assert.equal(one({ ...central, repair: 50000 }, "socialMaster", { monthlyRent: 20000 }).subsidy.repair, 10000);
  assert.equal(one({ ...central, repair: 10000, contractYear: 4 }, "socialMaster", { monthlyRent: 20000 }).subsidy.repair, 0);
});

test("第五期修繕上限：包租／代租 × 一般／弱勢／換居", () => {
  assert.deepEqual(
    [repairCap("socialMaster", 5, "general"), repairCap("socialMaster", 5, "weak"), repairCap("socialAgent", 5, "general"), repairCap("socialAgent", 5, "weak"), repairCap("socialMaster", 5, "relocation"), repairCap("socialAgent", 5, "relocation")],
    [10000, 15000, 8000, 10000, 30000, 10000],
  );
});

test("公證：依租期 4,500/9,000/13,500；包租房東不列；無公證 0", () => {
  assert.deepEqual([notaryCap(5, 1), notaryCap(5, 2), notaryCap(5, 3), notaryCap(4, 3)], [4500, 9000, 13500, 4500]);
  for (const [y, cap] of [[1, 4500], [2, 9000], [3, 13500]] as const)
    assert.equal(one({ ...central, notaryPaidThisYear: 20000, notaryLeaseYears: y }, "socialAgent", { monthlyRent: 20000 }).subsidy.notary, cap);
  assert.equal(one(central, "socialAgent", { monthlyRent: 20000 }).subsidy.notary, 0);
  const m = one({ ...central, notaryPaidThisYear: 20000 }, "socialMaster", { monthlyRent: 20000 });
  assert.deepEqual([m.costs.notary, m.subsidy.notary], [0, 0]);
});

test("公證費發生在第二年、第三年仍可補助", () => {
  for (const contractYear of [2, 3])
    assert.equal(one({ ...central, contractYear, notaryPaidThisYear: 4500 }, "socialAgent", { monthlyRent: 20000 }).subsidy.notary, 4500);
});

test("公證費部分已核銷：扣除已申領額度", () => {
  assert.equal(one({ ...central, notaryPaidThisYear: 9000, notaryLeaseYears: 2, notaryPriorClaimed: 9000 }, "socialAgent", { monthlyRent: 20000 }).subsidy.notary, 4500);
  assert.equal(one({ ...central, notaryPaidThisYear: 4500, notaryPriorClaimed: 13500 }, "socialAgent", { monthlyRent: 20000 }).subsidy.notary, 0);
});

test("無保險支出：保險補助 0", () => {
  assert.equal(one({ ...central, insurance: 0 }, "socialMaster", { monthlyRent: 20000 }).subsidy.insurance, 0);
});

test("補助不超過實際支出；支出與補助互抵", () => {
  const r = one({ ...central, repair: 3000, insurance: 1000 }, "socialMaster", { monthlyRent: 15000 });
  assert.equal(r.subsidy.total, 4000);
  assert.equal(r.netCashFlow, 180000);
});

// ── 資格 ────────────────────────────────────────────────
test("台北／新北租金上限", () => {
  assert.equal(one(simple, "socialMaster", { monthlyRent: 35000 }).applicable, true);
  assert.equal(one(simple, "socialMaster", { monthlyRent: 35001 }).applicable, false);
  assert.equal(one({ ...simple, city: "tpe" }, "socialAgent", { monthlyRent: 39100 }).netCashFlow, null);
});

test("分租套房：一門牌一租賃住宅不得分租 → 社宅不適用、不計補助", () => {
  for (const id of ["socialMaster", "socialAgent"] as const) {
    const r = one({ ...central, unitType: "subletRoom", repair: 5000 }, id, { monthlyRent: 15000 });
    assert.equal(r.applicable, false);
    assert.equal(r.netCashFlow, null);
    assert.equal(r.subsidy.total, 0);
  }
  assert.equal(one({ ...simple, unitType: "subletRoom" }, "general", { monthlyRent: 15000 }).applicable, true);
});

test("獨立門牌套房：不以 21,000／24,000 排除，只套縣市上限並標示待查證", () => {
  const r = one({ ...central, unitType: "legalSuite" }, "socialMaster", { monthlyRent: 30000 });
  assert.equal(r.applicable, true);
  assert.equal(r.status, "pending");
});

test("評定市場租金超過上限，但簽約租金低於上限：仍適用；簽約高於評定：不適用", () => {
  assert.equal(one({ ...simple, city: "tpe" }, "socialMaster", { monthlyRent: 38000, assessedRent: 42000 }).applicable, true);
  assert.equal(one(simple, "socialAgent", { monthlyRent: 30000, assessedRent: 28000 }).applicable, false);
});

test("個人與法人房東", () => {
  for (const r of compareSchemes({ ...simple, taxpayer: "corporate", schemes: { general: { monthlyRent: 20000 }, socialMaster: { monthlyRent: 20000 } } }))
    assert.equal(r.netCashFlow, null);
  assert.notEqual(one({ ...simple, taxpayer: "individual" }, "general", { monthlyRent: 20000 }).netCashFlow, null);
});

// ── 月份與契約 ───────────────────────────────────────────
test("包租業者照約付租但房客欠租：房東收入不減；代租則減少", () => {
  const m = one(simple, "socialMaster", { monthlyRent: 20000, arrearsMonths: 3, vacancyMonths: 1 });
  assert.deepEqual([m.grossRent, m.lostRent], [240000, 0]);
  const a = one(simple, "socialAgent", { monthlyRent: 20000, arrearsMonths: 3 });
  assert.deepEqual([a.grossRent, a.lostRent], [180000, 60000]);
});

test("契約未成立 vs 已成立但全年欠租", () => {
  const no = one({ ...central, repair: 5000 }, "socialAgent", { monthlyRent: 20000, contractSigned: false });
  assert.deepEqual([no.contractMonths, no.grossRent, no.subsidy.total], [0, 0, 0]);
  const owed = one({ ...central, repair: 5000 }, "socialAgent", { monthlyRent: 20000, arrearsMonths: 12 });
  assert.deepEqual([owed.contractMonths, owed.collectedMonths, owed.grossRent], [12, 0, 0]);
  assert.ok(owed.reasons.some((x) => x.includes("全年未收到租金")));
});

test("年中開始出租與優惠資格期間不同", () => {
  const r = one(simple, "socialAgent", { monthlyRent: 20000, startMonth: 7 });
  assert.deepEqual([r.contractMonths, r.collectedMonths, r.grossRent], [6, 6, 120000]);
  assert.deepEqual([civilIncentiveMonths(2026, 1, 12), civilIncentiveMonths(2028, 1, 12), civilIncentiveMonths(2028, 4, 9), civilIncentiveMonths(2029, 1, 12)], [12, 6, 3, 0]);
});

test("費用不重複扣除", () => {
  const r = one({ ...simple, repair: 5000, insurance: 2000 }, "general", { monthlyRent: 30000, mgmtFeePct: 10, brokerFee: 15000, otherCost: 1000, propertyTax: 8000 });
  const c = r.costs;
  const sum = c.mgmt + c.broker + c.other + c.repair + c.insurance + c.notary + c.propertyTax;
  assert.equal(sum, 36000 + 15000 + 1000 + 5000 + 2000 + 8000);
  assert.equal(r.netCashFlow, r.grossRent - r.incomeTax - sum);
});

// ── runtime 驗證：所有公開入口 ────────────────────────────
test("驗證：simple 缺 marginalRate、advanced 缺 baseNetIncome", () => {
  throws({ city: "ntpc", mode: "simple", schemes: { general: { monthlyRent: 1 } } }, /marginalRate/);
  throws({ city: "ntpc", mode: "advanced", schemes: { general: { monthlyRent: 1 } } }, /baseNetIncome/);
});

test("驗證：未登錄所得年度不回傳結果（不以 0% 或預設稅率計算）", () => {
  throws({ ...simple, incomeYear: 2025, schemes: { general: { monthlyRent: 20000 } } }, /尚未登錄/);
  throws({ city: "ntpc", mode: "advanced", baseNetIncome: 0, incomeYear: 2030, schemes: { general: { monthlyRent: 20000 } } }, /尚未登錄/);
});

test("驗證：phase 99、未知列舉值、不存在方案、缺 monthlyRent、多餘欄位", () => {
  throws({ ...simple, phase: 99, schemes: { general: { monthlyRent: 1 } } }, /phase/);
  for (const [k, v] of [["taxpayer", "company"], ["unitType", "suite"], ["tenantType", "vip"], ["planVersion", "local"], ["city", "tpc"], ["mode", "fast"]])
    throws({ ...simple, [k]: v, schemes: { general: { monthlyRent: 1 } } }, new RegExp(k));
  throws({ ...simple, schemes: { superRent: { monthlyRent: 1 } } }, /不存在的方案/);
  throws({ ...simple, schemes: { general: {} } }, /monthlyRent/);
  throws({ ...simple, foo: 1, schemes: { general: { monthlyRent: 1 } } }, /不支援的欄位/);
});

test("驗證：不合法契約年限與月份", () => {
  throws({ ...simple, notaryLeaseYears: 5, schemes: { general: { monthlyRent: 1 } } }, /notaryLeaseYears/);
  throws({ ...simple, notaryLeaseYears: 1.5, schemes: { general: { monthlyRent: 1 } } }, /整數/);
  throws({ ...simple, contractYear: 0, schemes: { general: { monthlyRent: 1 } } }, /contractYear/);
  throws({ ...simple, schemes: { general: { monthlyRent: 1, startMonth: 13 } } }, /起租月份/);
  throws({ ...simple, schemes: { general: { monthlyRent: 1, startMonth: 2.5 } } }, /整數/);
  throws({ ...simple, schemes: { general: { monthlyRent: 1, startMonth: 7, vacancyMonths: 4, arrearsMonths: 3 } } }, /超過本年度契約月數/);
});

test("驗證：NaN、Infinity、負數、字串、極大值不會被靜默轉成 0", () => {
  for (const v of [NaN, Infinity, -1, "20000", 1e12]) throws({ ...simple, schemes: { general: { monthlyRent: v } } }, /monthlyRent/);
  throws({ ...simple, marginalRate: 0.5, schemes: { general: { monthlyRent: 1 } } }, /邊際稅率/);
  assert.throws(() => simpleCompare({ city: "ntpc", monthlyRent: -5, marginalRate: 0.1 }), CompareInputError);
  assert.throws(() => taxableRental("general", NaN, 12), CompareInputError);
  assert.ok(validateCompareInput(null).length > 0);
  assert.deepEqual(validateCompareInput(EXAMPLES.sameRent), []);
});

// ── 範例一致性 ───────────────────────────────────────────
test("社宅不一定最有利：靜態範例 socialNotBest", () => {
  const [g, m, a] = compareSchemes(EXAMPLES.socialNotBest);
  assert.ok(g.netCashFlow! > m.netCashFlow! && g.netCashFlow! > a.netCashFlow!);
});

test("法規版本檔：每筆有來源、查核日；未確認項目存在", () => {
  for (const s of LEGAL_SOURCES) assert.ok(s.url && s.checkedOn && s.summary, s.id);
  assert.ok(LEGAL_SOURCES.some((s) => !s.confirmed));
  assert.ok(LEGAL_SOURCES.some((s) => s.id === "tpe-operators-2026"));
});
