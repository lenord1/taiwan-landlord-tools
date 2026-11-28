// 本檔由安收客 ansure.tw 計算核心自動同步，請勿直接修改；以 lib/rental-calc 為準。
// 五種出租方案的年度現金流比較（純函式；網站、首頁、開源套件、Agent Skill 共用）。
//
// 原則（規格 V2.0、V2.1、V2.1.1）：
// 1. 所有公開入口（compareSchemes、simpleCompare、CLI）先以 validateCompareInput 做完整 runtime 驗證；
//    不合法輸入一律拋出 CompareInputError，不會靜默轉成 0 繼續計算。
// 2. 每個方案可設定不同的簽約租金、起租月份、空置／欠租月數與管理成本。
// 3. 「必要費用率」只用來算課稅所得，不是現金支出；現金支出每項只扣一次。
// 4. 補助以實際支出為限、不超過上限；計畫版本（中央版／臺北地方版／新北地方版）未確認時，補助不列入淨現金流。
// 5. 公證費依實際辦理年度、契約年限、房東實付與已申領額度計算；包租案房東非轉租契約當事人。
// 6. 一門牌一租賃住宅、不得分租：分租套房不適用社宅方案。
// 7. 包租案由業者按契約付租：次承租人欠租或空置，不減少房東收入。
// 8. 個人綜所稅公式只適用自然人房東。
// 9. 未提供的資格要件視為「假設」，結果標示待確認（status: "pending"），不宣稱已符合資格。

import { SOCIAL_RENT_CAP, type City } from "./params";
import { incrementalIncomeTax, BRACKETS_BY_INCOME_YEAR } from "./income-tax";

export const CORE_VERSION = "0.3.0";

export type SchemeId = "general" | "publicLandlord" | "civilAgent" | "socialMaster" | "socialAgent";
export const SCHEME_IDS: SchemeId[] = ["general", "publicLandlord", "civilAgent", "socialMaster", "socialAgent"];
export const SCHEME_NAME: Record<SchemeId, string> = {
  general: "一般自行出租",
  publicLandlord: "公益出租人",
  civilAgent: "民間包租代管",
  socialMaster: "社會住宅包租包管",
  socialAgent: "社會住宅代租代管",
};

// ── 參數（來源見 legal-sources.ts）───────────────────────────
export const TAX_RULES = {
  general: { exempt: 0, costRate: 0.43 }, // rental-expense-standard（現行 43%，115 年度專屬公告未確認）
  publicLandlord: { exempt: 15000, costRate: 0.43 }, // housing-act-15
  civilAgent: { exempt: 6000, tierTop: 20000, midCostRate: 0.53, highCostRate: 0.43, endsOn: "2028-06-26" }, // rental-act-17
  social: { exempt: 15000, costRate: 0.6 }, // housing-act-23
} as const;

export type Phase = 3 | 4 | 5;
export type TenantType = "general" | "weak" | "relocation";
/**
 * 計畫版本：
 * - central：內政部委託國家住宅及都市更新中心辦理（中央版；臺北市由住都中心委託臺北市租賃公會辦理之業者亦屬之）
 * - tpe-local：臺北市政府自辦
 * - ntpc-local：新北市政府自辦
 * - unconfirmed：尚未確認（預設）→ 補助不列入淨現金流
 */
export type PlanVersion = "central" | "tpe-local" | "ntpc-local" | "unconfirmed";
export type UnitType = "whole" | "legalSuite" | "subletRoom";
export type Taxpayer = "individual" | "corporate";

export const PLAN_NAME: Record<PlanVersion, string> = {
  central: "中央版（國家住宅及都市更新中心）",
  "tpe-local": "臺北市地方版",
  "ntpc-local": "新北市地方版",
  unconfirmed: "尚未確認",
};
/** 各縣市可選的計畫版本（臺北市不得選新北地方版，反之亦然） */
export const PLANS_FOR_CITY: Record<City, PlanVersion[]> = {
  tpe: ["unconfirmed", "central", "tpe-local"],
  ntpc: ["unconfirmed", "central", "ntpc-local"],
};
export const SUPPORTED_INCOME_YEARS = Object.keys(BRACKETS_BY_INCOME_YEAR).map(Number);

/** 每年修繕獎勵費上限（phase345-repair）；臺北市地方版長者加碼另計 */
export function repairCap(scheme: "socialMaster" | "socialAgent", phase: Phase, tenant: TenantType): number {
  if (phase !== 5) return 10000;
  const master = scheme === "socialMaster";
  if (tenant === "relocation") return master ? 30000 : 10000;
  if (tenant === "weak") return master ? 15000 : 10000;
  return master ? 10000 : 8000;
}
export const TPE_ELDER_BONUS = 1500;
export const REPAIR_MAX_YEARS = 3;
export const INSURANCE_CAP = 3500;

/** 代租案保險補助：中央版第三十六點第一款第六目比照包租；臺北地方版限包租；新北地方版未明定 */
export function agentInsuranceStatus(plan: PlanVersion): "eligible" | "not-eligible" | "pending" {
  if (plan === "central") return "eligible";
  if (plan === "tpe-local") return "not-eligible";
  return "pending";
}

/** 公證費單次補助上限（雙北）。第五期依該次契約租期；第三、四期每次 4,500。 */
export function notaryCap(phase: Phase, leaseYears: number): number {
  if (phase !== 5) return 4500;
  if (leaseYears <= 1) return 4500;
  if (leaseYears <= 2) return 9000;
  return 13500;
}
export const NOTARY_3Y_CAP = 13500;

// ── 型別 ─────────────────────────────────────────────────
export type SchemeInput = {
  monthlyRent: number; // 必填：房東簽約月租金（包租為業者依包租契約付給房東的租金）
  contractSigned?: boolean; // 本年度契約是否已成立（預設 true）；未成立不計收入與補助
  assessedRent?: number; // 社宅：評定市場租金（簽約租金不得高於此值）
  startMonth?: number; // 整數 1–12，預設 1
  vacancyMonths?: number; // 整數 0–12（包租案不影響房東收入）
  arrearsMonths?: number; // 整數 0–12（包租案不影響房東收入）
  mgmtFeePct?: number; // 0–100
  brokerFee?: number;
  otherCost?: number; // 不得與修繕、保險、公證重複
  propertyTax?: number;
  leaseOneYearPlus?: boolean; // 民間包租代管：契約約定居住使用一年以上；未提供視為假設
  tenantHasRentSubsidy?: boolean; // 公益出租人：房客享租金補貼；未提供視為假設
};

export type CompareInput = {
  city: City;
  mode: "simple" | "advanced";
  taxpayer?: Taxpayer;
  incomeYear?: number; // 預設 2026；須為已登錄級距之年度
  marginalRate?: number; // simple 必填：0.05／0.12／0.2／0.3／0.4 或 0–0.4 之數值
  baseNetIncome?: number; // advanced 必填
  unitType?: UnitType;
  planVersion?: PlanVersion; // 預設 unconfirmed
  phase?: Phase;
  tenantType?: TenantType;
  tpeElderBonus?: boolean;
  contractYear?: number; // 整數 1–50
  repair?: number;
  insurance?: number;
  notaryPaidThisYear?: number;
  notaryLeaseYears?: number; // 整數 1–3
  notaryPriorClaimed?: number; // 0–13,500
  schemes: Partial<Record<SchemeId, SchemeInput>>;
};

export type SchemeResult = {
  id: SchemeId;
  name: string;
  applicable: boolean;
  reasons: string[];
  assumptions: string[]; // 未提供而採用的資格假設
  status: "verified" | "pending";
  pendingItems: string[];
  contractMonths: number;
  collectedMonths: number;
  incentiveMonths: number;
  grossRent: number;
  lostRent: number;
  taxableIncome: number;
  incomeTax: number;
  costs: { mgmt: number; broker: number; other: number; repair: number; insurance: number; notary: number; propertyTax: number };
  subsidy: { repair: number; insurance: number; notary: number; total: number };
  netCashFlow: number | null; // 不適用時為 null（介面不得顯示 0 元明細）
  propertyTaxIncluded: boolean;
};

export class CompareInputError extends Error {
  errors: string[];
  constructor(errors: string[]) {
    super(errors.join("；"));
    this.name = "CompareInputError";
    this.errors = errors;
  }
}

// ── runtime 驗證（無第三方依賴）──────────────────────────────
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isNum = (v: unknown) => typeof v === "number" && Number.isFinite(v);
const INPUT_KEYS = new Set(["city", "mode", "taxpayer", "incomeYear", "marginalRate", "baseNetIncome", "unitType", "planVersion", "phase", "tenantType", "tpeElderBonus", "contractYear", "repair", "insurance", "notaryPaidThisYear", "notaryLeaseYears", "notaryPriorClaimed", "schemes"]);
const SCHEME_KEYS = new Set(["monthlyRent", "contractSigned", "assessedRent", "startMonth", "vacancyMonths", "arrearsMonths", "mgmtFeePct", "brokerFee", "otherCost", "propertyTax", "leaseOneYearPlus", "tenantHasRentSubsidy"]);

/** 回傳所有錯誤；空陣列才可計算。所有公開入口共用同一套規則。 */
export function validateCompareInput(raw: unknown): string[] {
  const e: string[] = [];
  if (!isObj(raw)) return ["輸入必須是物件"];
  const x = raw;
  for (const k of Object.keys(x)) if (!INPUT_KEYS.has(k)) e.push(`不支援的欄位：${k}`);

  const enumChk = (k: string, allowed: readonly unknown[], required = false) => {
    if (x[k] === undefined) { if (required) e.push(`缺少必填欄位：${k}`); return; }
    if (!allowed.includes(x[k])) e.push(`${k} 必須是 ${allowed.join("／")}`);
  };
  const numChk = (obj: Record<string, unknown>, k: string, label: string, min: number, max: number, opts: { int?: boolean; required?: boolean } = {}) => {
    const v = obj[k];
    if (v === undefined) { if (opts.required) e.push(`缺少必填欄位：${label}`); return; }
    if (!isNum(v)) return void e.push(`${label} 必須是有限數字`);
    const n = v as number;
    if (opts.int && !Number.isInteger(n)) e.push(`${label} 必須是整數`);
    if (n < min || n > max) e.push(`${label} 必須介於 ${min.toLocaleString("en-US")}–${max.toLocaleString("en-US")}`);
  };
  const boolChk = (obj: Record<string, unknown>, k: string, label: string) => {
    if (obj[k] !== undefined && typeof obj[k] !== "boolean") e.push(`${label} 必須是 true／false`);
  };

  enumChk("city", ["tpe", "ntpc"], true);
  enumChk("mode", ["simple", "advanced"], true);
  enumChk("taxpayer", ["individual", "corporate"]);
  enumChk("unitType", ["whole", "legalSuite", "subletRoom"]);
  enumChk("planVersion", ["central", "tpe-local", "ntpc-local", "unconfirmed"]);
  enumChk("phase", [3, 4, 5]);
  enumChk("tenantType", ["general", "weak", "relocation"]);
  boolChk(x, "tpeElderBonus", "tpeElderBonus");
  if (x.incomeYear !== undefined && !SUPPORTED_INCOME_YEARS.includes(x.incomeYear as number))
    e.push(`所得年度 ${String(x.incomeYear)} 尚未登錄課稅級距，支援：${SUPPORTED_INCOME_YEARS.join("、")}`);
  if (x.mode === "simple") numChk(x, "marginalRate", "邊際稅率 marginalRate", 0, 0.4, { required: true });
  else numChk(x, "marginalRate", "邊際稅率 marginalRate", 0, 0.4);
  if (x.mode === "advanced") numChk(x, "baseNetIncome", "綜合所得淨額 baseNetIncome", 0, 1e9, { required: true });
  else numChk(x, "baseNetIncome", "綜合所得淨額 baseNetIncome", 0, 1e9);
  numChk(x, "contractYear", "契約第幾年 contractYear", 1, 50, { int: true });
  numChk(x, "repair", "修繕費", 0, 1e7);
  numChk(x, "insurance", "保險費", 0, 1e7);
  numChk(x, "notaryPaidThisYear", "公證費", 0, 1e7);
  numChk(x, "notaryLeaseYears", "公證契約年限 notaryLeaseYears", 1, 3, { int: true });
  numChk(x, "notaryPriorClaimed", "已申領公證補助", 0, NOTARY_3Y_CAP);

  const city = x.city as City;
  const plan = x.planVersion as PlanVersion | undefined;
  if ((city === "tpe" || city === "ntpc") && plan && !PLANS_FOR_CITY[city].includes(plan))
    e.push(`${city === "tpe" ? "臺北市" : "新北市"}不可選擇「${PLAN_NAME[plan]}」`);
  if (x.tpeElderBonus === true && city !== "tpe") e.push("tpeElderBonus 僅適用臺北市");
  if (x.tpeElderBonus === true && plan !== "tpe-local") e.push("長者修繕加碼僅適用臺北市地方版");

  if (!isObj(x.schemes)) e.push("缺少必填欄位：schemes");
  else {
    const keys = Object.keys(x.schemes);
    if (!keys.length) e.push("schemes 至少要有一個方案");
    for (const id of keys) {
      if (!(SCHEME_IDS as string[]).includes(id)) { e.push(`不存在的方案：${id}`); continue; }
      const s = x.schemes[id];
      const n = SCHEME_NAME[id as SchemeId];
      if (!isObj(s)) { e.push(`${n} 必須是物件`); continue; }
      for (const k of Object.keys(s)) if (!SCHEME_KEYS.has(k)) e.push(`${n} 不支援的欄位：${k}`);
      numChk(s, "monthlyRent", `${n} 月租金 monthlyRent`, 0, 1_000_000, { required: true });
      numChk(s, "assessedRent", `${n} 評定市場租金`, 0, 1_000_000);
      numChk(s, "startMonth", `${n} 起租月份`, 1, 12, { int: true });
      numChk(s, "vacancyMonths", `${n} 空置月數`, 0, 12, { int: true });
      numChk(s, "arrearsMonths", `${n} 欠租月數`, 0, 12, { int: true });
      numChk(s, "mgmtFeePct", `${n} 管理費率`, 0, 100);
      numChk(s, "brokerFee", `${n} 仲介費`, 0, 1e7);
      numChk(s, "otherCost", `${n} 其他成本`, 0, 1e7);
      numChk(s, "propertyTax", `${n} 房屋稅地價稅`, 0, 1e7);
      boolChk(s, "contractSigned", `${n} contractSigned`);
      boolChk(s, "leaseOneYearPlus", `${n} leaseOneYearPlus`);
      boolChk(s, "tenantHasRentSubsidy", `${n} tenantHasRentSubsidy`);
      const start = isNum(s.startMonth) ? (s.startMonth as number) : 1;
      const lost = (isNum(s.vacancyMonths) ? (s.vacancyMonths as number) : 0) + (isNum(s.arrearsMonths) ? (s.arrearsMonths as number) : 0);
      if (lost > 13 - start) e.push(`${n} 空置加欠租月數（${lost}）超過本年度契約月數（${13 - start}）`);
    }
  }
  return e;
}

function assertValid(input: unknown): asserts input is CompareInput {
  const errs = validateCompareInput(input);
  if (errs.length) throw new CompareInputError(errs);
}

/** 民間包租代管優惠有效月數（優惠至 2028-06-26；6 月視為整月，簡化並已揭露） */
export function civilIncentiveMonths(incomeYear: number, startMonth: number, months: number): number {
  if (incomeYear <= 2027) return months;
  if (incomeYear >= 2029) return 0;
  let n = 0;
  for (let m = startMonth; m < startMonth + months; m++) if (m <= 6) n++;
  return n;
}

function perMonthTaxable(id: SchemeId, R: number, civilIncentive: boolean): number {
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

/** 課稅租賃所得 ＝ 每月課稅所得 × 實收月數（monthlyRent ≥ 0、collectedMonths 為 0–12 整數，呼叫端須先驗證） */
export function taxableRental(id: SchemeId, monthlyRent: number, collectedMonths: number, civilEligible = true, civilMonths?: number): number {
  if (!isNum(monthlyRent) || monthlyRent < 0) throw new CompareInputError(["monthlyRent 必須是 0 以上的有限數字"]);
  if (!Number.isInteger(collectedMonths) || collectedMonths < 0 || collectedMonths > 12) throw new CompareInputError(["collectedMonths 必須是 0–12 的整數"]);
  if (id !== "civilAgent") return Math.round(perMonthTaxable(id, monthlyRent, false) * collectedMonths);
  const inc = civilEligible ? Math.min(collectedMonths, civilMonths ?? collectedMonths) : 0;
  return Math.round(perMonthTaxable(id, monthlyRent, true) * inc + perMonthTaxable(id, monthlyRent, false) * (collectedMonths - inc));
}

/** 主要入口：先驗證（不合法即拋出 CompareInputError），再計算 */
export function compareSchemes(input: CompareInput): SchemeResult[] {
  assertValid(input);
  const city = input.city;
  const plan: PlanVersion = input.planVersion ?? "unconfirmed";
  const phase: Phase = input.phase ?? 5;
  const tenant: TenantType = input.tenantType ?? "general";
  const year = input.contractYear ?? 1;
  const repairActual = input.repair ?? 0;
  const insActual = input.insurance ?? 0;
  const notaryActual = input.notaryPaidThisYear ?? 0;
  const notaryLease = input.notaryLeaseYears ?? 1;
  const notaryPrior = input.notaryPriorClaimed ?? 0;
  const incomeYear = input.incomeYear ?? 2026;
  const brackets = BRACKETS_BY_INCOME_YEAR[incomeYear];
  const rate = input.marginalRate ?? 0;
  const baseNet = input.baseNetIncome ?? 0;
  const corporate = input.taxpayer === "corporate";

  return SCHEME_IDS.filter((id) => input.schemes[id]).map((id) => {
    const s = input.schemes[id]!;
    const R = s.monthlyRent;
    const signed = s.contractSigned !== false;
    const start = s.startMonth ?? 1;
    const contractMonths = signed ? 13 - start : 0;
    const master = id === "socialMaster";
    const lostM = master || !signed ? 0 : (s.vacancyMonths ?? 0) + (s.arrearsMonths ?? 0);
    const collected = contractMonths - lostM;
    const reasons: string[] = [];
    const assumptions: string[] = [];
    const pendingItems: string[] = [];
    let applicable = true;

    if (corporate) {
      applicable = false;
      reasons.push("法人房東適用營利事業所得稅，不適用本工具的個人綜所稅公式");
    }
    if (!signed) reasons.push("本年度契約未成立：不計租金收入，也不得申請補助");

    const social = id === "socialMaster" || id === "socialAgent";
    if (social) {
      const cap = SOCIAL_RENT_CAP[city];
      if (R > cap) {
        applicable = false;
        reasons.push(`簽約月租 ${R.toLocaleString("en-US")} 元超過${city === "tpe" ? "臺北市" : "新北市"}市場租金上限 ${cap.toLocaleString("en-US")} 元`);
      }
      if (s.assessedRent !== undefined && s.assessedRent > 0 && R > s.assessedRent) {
        applicable = false;
        reasons.push(`簽約月租高於評定市場租金 ${s.assessedRent.toLocaleString("en-US")} 元（第十四點）`);
      }
      if (s.assessedRent !== undefined && s.assessedRent > cap && R <= cap) reasons.push("評定市場租金高於上限，但簽約租金在上限內，仍可適用");
      if (input.unitType === "subletRoom") {
        applicable = false;
        reasons.push("社宅包租代管應以一門牌為一租賃住宅出租，不得分租（中央版第九點第三款），分租套房不適用");
      }
      if (input.unitType === "legalSuite") pendingItems.push("合法獨立門牌套房：無套房專屬上限，地方評定租金與受理條件待確認");
      if (plan === "unconfirmed") pendingItems.push("計畫版本未確認：補助不列入淨現金流");
      if (plan === "ntpc-local") pendingItems.push("新北市地方版：官方頁未區分包租／代管與一般／弱勢補助，採內政部執行要點數字");
      if (master && ((s.vacancyMonths ?? 0) > 0 || (s.arrearsMonths ?? 0) > 0)) reasons.push("包租案由業者按包租契約付租，房客空置或欠租不減少房東收入");
    }
    if (id === "publicLandlord") {
      if (s.tenantHasRentSubsidy === false) {
        applicable = false;
        reasons.push("房客未享租金補貼，不符住宅法第 15 條公益出租人要件");
      } else if (s.tenantHasRentSubsidy === undefined) assumptions.push("假設房客享有租金補貼且房東經認定為公益出租人");
    }
    let civilEligible = true;
    let incentiveMonths = social || id === "publicLandlord" ? collected : 0;
    if (id === "civilAgent") {
      if (s.leaseOneYearPlus === false) {
        civilEligible = false;
        reasons.push("契約未約定居住使用一年以上，不適用租賃條例第 17 條，改以一般 43% 計算");
      } else if (s.leaseOneYearPlus === undefined) assumptions.push("假設委託合格業者且契約約定居住使用一年以上（第 17 條要件）");
      incentiveMonths = civilEligible ? Math.min(collected, civilIncentiveMonths(incomeYear, start, collected)) : 0;
      if (civilEligible && incentiveMonths < collected) reasons.push(`第 17 條優惠至 2028-06-26，本年度僅 ${incentiveMonths} 個月適用（6 月視為整月）`);
    }
    const uses43 = id === "general" || (id === "publicLandlord" && R > 15000) || (id === "civilAgent" && (incentiveMonths < collected || R > 20000));
    if (uses43) pendingItems.push("43% 為財政部 115.5.18 解釋令所述現行標準，115 年度專屬公告未確認");
    if (assumptions.length) pendingItems.push("資格要件採假設，待確認");

    const gross = Math.round(R * collected);
    const lost = Math.round(R * lostM);
    const taxable = taxableRental(id, R, collected, civilEligible, incentiveMonths);
    const incomeTax = corporate ? 0 : input.mode === "advanced" ? incrementalIncomeTax(baseNet, taxable, brackets) : Math.round(taxable * rate);

    const mgmt = Math.round((gross * (s.mgmtFeePct ?? 0)) / 100);
    const broker = Math.round(s.brokerFee ?? 0);
    const other = Math.round(s.otherCost ?? 0);
    const propertyTaxIncluded = s.propertyTax !== undefined;
    const propertyTax = Math.round(s.propertyTax ?? 0);
    const notaryCost = master ? 0 : notaryActual; // 包租案房東非轉租契約當事人

    const sub = { repair: 0, insurance: 0, notary: 0, total: 0 };
    // 補助前提：方案適用、契約已成立、簽約租金 > 0、計畫版本已確認
    const subsidyEligible = social && applicable && signed && R > 0 && plan !== "unconfirmed";
    if (social && applicable && signed && R === 0) reasons.push("月租 0 元：不認定可取得補助");
    if (subsidyEligible) {
      if (collected === 0) reasons.push("契約已成立但全年未收到租金：補助仍以實際支出與資格核定，請向業者確認");
      const elder = input.tpeElderBonus && plan === "tpe-local" ? TPE_ELDER_BONUS : 0;
      if (year <= REPAIR_MAX_YEARS) sub.repair = Math.min(repairActual, repairCap(id, phase, tenant) + elder);
      else if (repairActual > 0) reasons.push("修繕獎勵費最長補助三年，本年度自付");
      if (master) sub.insurance = Math.min(insActual, INSURANCE_CAP);
      else {
        const st = agentInsuranceStatus(plan);
        if (st === "eligible") sub.insurance = Math.min(insActual, INSURANCE_CAP);
        else if (insActual > 0) {
          if (st === "pending") pendingItems.push("代租案保險補助：新北市地方版未明定，未列入");
          else reasons.push("臺北市地方版保險費補助僅適用包租包管，代租不列入");
        }
      }
      if (id === "socialAgent") sub.notary = Math.max(0, Math.min(notaryCost, notaryCap(phase, notaryLease), NOTARY_3Y_CAP - notaryPrior));
      sub.total = sub.repair + sub.insurance + sub.notary;
      if (tenant === "relocation") reasons.push("換居戶不得重複申請一般戶／弱勢戶修繕獎勵費");
    }

    const costs = { mgmt, broker, other, repair: repairActual, insurance: insActual, notary: notaryCost, propertyTax };
    const totalCost = mgmt + broker + other + repairActual + insActual + notaryCost + propertyTax;
    const net = applicable ? gross - incomeTax - totalCost + sub.total : null;

    return {
      id,
      name: SCHEME_NAME[id],
      applicable,
      reasons,
      assumptions,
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
      propertyTaxIncluded,
    };
  });
}

/** 簡易模式：所有方案以同一月租估算（同樣經過完整驗證） */
export function simpleCompare(args: { city: City; monthlyRent: number; marginalRate: number; civilFeePct?: number }): SchemeResult[] {
  const R = args.monthlyRent;
  return compareSchemes({
    city: args.city,
    mode: "simple",
    marginalRate: args.marginalRate,
    schemes: {
      general: { monthlyRent: R },
      publicLandlord: { monthlyRent: R },
      civilAgent: { monthlyRent: R, ...(args.civilFeePct !== undefined ? { mgmtFeePct: args.civilFeePct } : {}) },
      socialMaster: { monthlyRent: R },
      socialAgent: { monthlyRent: R },
    },
  });
}

/** 網站靜態範例與 Skill 範例共用的固定輸入（確保輸出一致） */
export const EXAMPLES: Record<"sameRent" | "socialNotBest", CompareInput> = {
  sameRent: {
    city: "ntpc",
    mode: "simple",
    marginalRate: 0.12,
    schemes: {
      general: { monthlyRent: 25000 },
      publicLandlord: { monthlyRent: 25000 },
      civilAgent: { monthlyRent: 25000, mgmtFeePct: 10 },
      socialMaster: { monthlyRent: 25000 },
      socialAgent: { monthlyRent: 25000 },
    },
  },
  socialNotBest: {
    city: "ntpc",
    mode: "simple",
    marginalRate: 0.05,
    schemes: {
      general: { monthlyRent: 32000, vacancyMonths: 1 },
      socialMaster: { monthlyRent: 26000 },
      socialAgent: { monthlyRent: 26000 },
    },
  },
};
