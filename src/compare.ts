// 本檔由安收客 ansure.tw 計算核心自動同步，請勿直接修改；以 lib/rental-calc 為準。
// 五種出租方案的年度現金流比較（純函式；網站、首頁、開源套件、Agent Skill 共用）。
//
// 原則（規格 V2.0 第四、五節；V2.1 第二節）：
// 1. 每個方案可設定不同的實際月租金、起租月份、空租／欠租月數與管理成本。
// 2. 「必要費用率」只用來算課稅所得，不是現金支出；現金支出只算使用者填的實際金額，每項只扣一次。
// 3. 補助以「實際符合資格的支出」為限，不超過上限；未確認適用的補助不列入正式結果（列為待查證）。
// 4. 公證費依實際辦理年度、契約年限、房東實際支出與已申領額度計算；包租案房東非轉租契約當事人。
// 5. 民間包租代管須符合第 17 條要件，且只在優惠有效期間內的月份適用。
// 6. 包租案由業者按契約付租給房東：次承租人欠租或空置，不減少房東收入。
// 7. 個人綜所稅公式只適用自然人房東；法人房東不提供結果。
// 8. 無效輸入：validateCompareInput 回傳錯誤，介面不得產生可複製、列印的結果。

import { SOCIAL_RENT_CAP, type City } from "./params";
import { incrementalIncomeTax, BRACKETS_BY_INCOME_YEAR } from "./income-tax";

export const CORE_VERSION = "0.2.0";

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
export type TenantType = "general" | "weak" | "relocation"; // 一般戶／弱勢戶／換居（私換私）
/** 計畫版本：雙北為地方政府辦理的地方版；住都中心辦理者為中央版。不得混用。 */
export type PlanVersion = "tpe-local" | "ntpc-local" | "central";
export type UnitType = "whole" | "legalSuite" | "subletRoom"; // 整層住宅／合法獨立套房／分租套房

export const defaultPlan = (city: City): PlanVersion => (city === "tpe" ? "tpe-local" : "ntpc-local");

/** 每年修繕獎勵費上限（phase345-repair）；臺北市地方版長者加碼另計（tpe-elder-bonus） */
export function repairCap(scheme: "socialMaster" | "socialAgent", phase: Phase, tenant: TenantType): number {
  if (phase !== 5) return 10000;
  const master = scheme === "socialMaster";
  if (tenant === "relocation") return master ? 30000 : 10000;
  if (tenant === "weak") return master ? 15000 : 10000;
  return master ? 10000 : 8000;
}
export const TPE_ELDER_BONUS = 1500;
export const REPAIR_MAX_YEARS = 3;
export const INSURANCE_CAP = 3500; // phase345-insurance

/**
 * 代租案保險補助是否「已確認」適用（不得一律套用）：
 * - 中央版：第三十六點第一款第六目明定比照包租 → 適用。
 * - 臺北市地方版：官方計畫頁列「保險費（適用包租包管方案）」→ 不列入。
 * - 新北市地方版：官方頁未區分方案 → 待查證，不列入正式結果。
 */
export function agentInsuranceStatus(plan: PlanVersion): "eligible" | "not-eligible" | "pending" {
  return plan === "central" ? "eligible" : plan === "tpe-local" ? "not-eligible" : "pending";
}

/** 公證費單次補助上限（雙北；phase345-notary）。第五期依該次契約租期；第三、四期每次 4,500。 */
export function notaryCap(phase: Phase, leaseYears: number): number {
  if (phase !== 5) return 4500;
  if (leaseYears <= 1) return 4500;
  if (leaseYears <= 2) return 9000;
  return 13500;
}
export const NOTARY_3Y_CAP = 13500;

// ── 驗證 ─────────────────────────────────────────────────
/** 計算端清洗：任何輸入轉為有限、非負數；NaN/Infinity/負數/空字串 → 0；上限防呆 */
export function num(v: unknown, max = 1e10): number {
  const n = typeof v === "string" ? (v.trim() === "" ? 0 : Number(v)) : Number(v);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(n, max);
}
const int = (v: unknown, lo: number, hi: number, dflt: number) => {
  if (v === undefined || v === null) return dflt;
  const n = Math.floor(num(v, hi));
  return Math.max(lo, Math.min(hi, n));
};

// ── 輸入／輸出型別 ─────────────────────────────────────────
export type SchemeInput = {
  monthlyRent: number; // 房東簽約月租金（包租為業者依包租契約付給房東的租金）
  assessedRent?: number; // 社宅：地方主管機關評定的市場租金（簽約租金不得高於此值）
  startMonth?: number; // 本年度起租月份 1–12（年中開始出租），預設 1
  vacancyMonths?: number; // 契約期間內空置月數（包租案不影響房東收入）
  arrearsMonths?: number; // 契約期間內房客欠租月數（包租案不影響房東收入）
  mgmtFeePct?: number; // 管理費率（%，以實收租金計），如民間代管服務費
  brokerFee?: number; // 本年度仲介費／開發費（房東實際支付）
  otherCost?: number; // 其他管理成本（元／年），不得與修繕、保險、公證重複填寫
  propertyTax?: number; // 房屋稅＋地價稅實際金額（元／年）；未填視為未計入
  leaseOneYearPlus?: boolean; // 民間包租代管：契約約定居住使用一年以上（第 17 條要件）
  tenantHasRentSubsidy?: boolean; // 公益出租人：房客享租金補貼
};

export type CompareInput = {
  city: City;
  taxpayer?: "individual" | "corporate"; // 預設自然人
  incomeYear?: number; // 所得年度（西元），預設 2026
  mode: "simple" | "advanced";
  marginalRate?: number; // 簡易模式：邊際稅率 0–0.4
  baseNetIncome?: number; // 進階模式：不含本次租賃所得的綜合所得淨額
  unitType?: UnitType;
  planVersion?: PlanVersion; // 預設依縣市取地方版
  phase?: Phase; // 社宅計畫期別，預設 5
  tenantType?: TenantType;
  tpeElderBonus?: boolean; // 臺北市地方版：65 歲以上弱勢長者承租電梯大樓或一樓
  contractYear?: number; // 本年度為社宅契約第幾年（1 起），影響修繕補助三年年限
  repair?: number; // 房東本年度實際支出（各方案共用；只有社宅可申請補助）
  insurance?: number;
  notaryPaidThisYear?: number; // 本年度房東實際支付的公證費（代租案；任何一年都可能發生，如續約）
  notaryLeaseYears?: number; // 本年度公證之契約租期（年）
  notaryPriorClaimed?: number; // 同一租賃住宅三年內已申領的公證費補助
  /** @deprecated V2.0 欄位，等同 notaryPaidThisYear */
  notaryPaidByLandlord?: number;
  /** @deprecated V2.0 欄位，等同 notaryLeaseYears */
  leaseYears?: number;
  schemes: Partial<Record<SchemeId, SchemeInput>>;
};

export type SchemeResult = {
  id: SchemeId;
  name: string;
  applicable: boolean;
  reasons: string[];
  status: "verified" | "pending";
  pendingItems: string[];
  contractMonths: number; // 本年度契約期間月數
  collectedMonths: number; // 實際收到租金月數（＝課稅月數）
  incentiveMonths: number; // 適用租稅優惠的月數
  grossRent: number;
  lostRent: number;
  taxableIncome: number;
  incomeTax: number;
  costs: { mgmt: number; broker: number; other: number; repair: number; insurance: number; notary: number; propertyTax: number };
  subsidy: { repair: number; insurance: number; notary: number; total: number };
  netCashFlow: number | null;
  propertyTaxIncluded: boolean;
};

/** 檢查原始輸入；有錯誤時介面不得顯示可複製或列印的結果 */
export function validateCompareInput(input: CompareInput): string[] {
  const errs: string[] = [];
  const isBad = (v: unknown) => {
    if (v === undefined || v === null) return false;
    if (typeof v === "string" && v.trim() === "") return false;
    const n = Number(v);
    return !Number.isFinite(n) || n < 0;
  };
  const chk = (label: string, v: unknown, max?: number) => {
    if (isBad(v)) errs.push(`${label} 必須是 0 以上的數字`);
    else if (max !== undefined && v !== undefined && v !== null && Number(v) > max) errs.push(`${label} 不得超過 ${max.toLocaleString("en-US")}`);
  };
  if (input.city !== "tpe" && input.city !== "ntpc") errs.push("city 必須是 tpe 或 ntpc");
  if (input.mode !== "simple" && input.mode !== "advanced") errs.push("mode 必須是 simple 或 advanced");
  chk("邊際稅率", input.marginalRate, 0.4);
  chk("綜合所得淨額", input.baseNetIncome, 1e9);
  chk("修繕費", input.repair, 1e7);
  chk("保險費", input.insurance, 1e7);
  chk("公證費", input.notaryPaidThisYear ?? input.notaryPaidByLandlord, 1e7);
  chk("已申領公證補助", input.notaryPriorClaimed, NOTARY_3Y_CAP);
  if (!input.schemes || !Object.keys(input.schemes).length) errs.push("至少要有一個方案");
  for (const [id, s] of Object.entries(input.schemes ?? {})) {
    if (!s) continue;
    const n = SCHEME_NAME[id as SchemeId] ?? id;
    chk(`${n} 月租金`, s.monthlyRent, 1_000_000);
    chk(`${n} 評定市場租金`, s.assessedRent, 1_000_000);
    chk(`${n} 起租月份`, s.startMonth, 12);
    chk(`${n} 空置月數`, s.vacancyMonths, 12);
    chk(`${n} 欠租月數`, s.arrearsMonths, 12);
    chk(`${n} 管理費率`, s.mgmtFeePct, 100);
    chk(`${n} 仲介費`, s.brokerFee, 1e7);
    chk(`${n} 其他成本`, s.otherCost, 1e7);
    chk(`${n} 房屋稅地價稅`, s.propertyTax, 1e7);
    if (s.startMonth !== undefined && Number(s.startMonth) < 1) errs.push(`${n} 起租月份必須是 1–12`);
  }
  return errs;
}

/** 民間包租代管優惠有效月數：契約期間（起租月起連續）與 2028-06-26 前月份的交集（6 月視為整月，簡化） */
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

/** 課稅租賃所得 ＝ 每月課稅所得 × 實收月數；民間代管可指定優惠月數，其餘月份按一般 43% */
export function taxableRental(id: SchemeId, monthlyRent: number, collectedMonths: number, civilEligible = true, civilMonths?: number): number {
  const R = num(monthlyRent);
  const m = int(collectedMonths, 0, 12, 0);
  if (id !== "civilAgent") return Math.round(perMonthTaxable(id, R, false) * m);
  const inc = civilEligible ? Math.min(m, civilMonths ?? m) : 0;
  return Math.round(perMonthTaxable(id, R, true) * inc + perMonthTaxable(id, R, false) * (m - inc));
}

export function compareSchemes(input: CompareInput): SchemeResult[] {
  const city: City = input.city === "tpe" ? "tpe" : "ntpc";
  const plan = input.planVersion ?? defaultPlan(city);
  const phase: Phase = input.phase === 3 || input.phase === 4 ? input.phase : 5;
  const tenant: TenantType = input.tenantType ?? "general";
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
    const s = input.schemes[id]!;
    const R = num(s.monthlyRent, 1_000_000);
    const start = int(s.startMonth, 1, 12, 1);
    const contractMonths = 13 - start;
    const master = id === "socialMaster";
    const lostM = master ? 0 : Math.min(contractMonths, int(s.vacancyMonths, 0, 12, 0) + int(s.arrearsMonths, 0, 12, 0));
    const collected = contractMonths - lostM;
    const reasons: string[] = [];
    const pendingItems: string[] = [];
    let applicable = true;

    if (corporate) {
      applicable = false;
      reasons.push("法人房東適用營利事業所得稅，不適用本工具的個人綜所稅公式");
    }

    const social = id === "socialMaster" || id === "socialAgent";
    if (social) {
      const cap = SOCIAL_RENT_CAP[city];
      if (R > cap) {
        applicable = false;
        reasons.push(`簽約月租 ${R.toLocaleString("en-US")} 元超過${city === "tpe" ? "臺北市" : "新北市"}市場租金上限 ${cap.toLocaleString("en-US")} 元`);
      }
      const assessed = s.assessedRent !== undefined ? num(s.assessedRent) : null;
      if (assessed !== null && assessed > 0 && R > assessed) {
        applicable = false;
        reasons.push(`簽約月租高於評定市場租金 ${assessed.toLocaleString("en-US")} 元（第十四點）`);
      }
      if (assessed !== null && assessed > cap && R <= cap) reasons.push("評定市場租金高於上限，但簽約租金在上限內，仍可適用");
      if (input.unitType === "legalSuite") pendingItems.push("合法獨立套房：執行要點未設套房專屬上限，地方評定與適用待確認");
      if (input.unitType === "subletRoom") pendingItems.push("分租套房：須符合建物主要用途與地方受理條件，資格待確認");
      if (plan === "ntpc-local") pendingItems.push("新北市地方版：官方頁未區分包租／代管與一般／弱勢補助，採內政部執行要點數字");
      if (master && (num(s.vacancyMonths) > 0 || num(s.arrearsMonths) > 0)) reasons.push("包租案由業者按包租契約付租，房客空置或欠租不減少房東收入");
    }
    if (id === "publicLandlord" && s.tenantHasRentSubsidy === false) {
      applicable = false;
      reasons.push("房客未享租金補貼，不符住宅法第 15 條公益出租人要件");
    }
    let civilEligible = true;
    let incentiveMonths = social || id === "publicLandlord" ? collected : 0;
    if (id === "civilAgent") {
      if (s.leaseOneYearPlus === false) {
        civilEligible = false;
        reasons.push("契約未約定居住使用一年以上，不適用租賃條例第 17 條，改以一般 43% 計算");
      }
      incentiveMonths = civilEligible ? Math.min(collected, civilIncentiveMonths(incomeYear, start, collected)) : 0;
      if (civilEligible && incentiveMonths < collected) reasons.push(`第 17 條優惠至 2028-06-26，本年度僅 ${incentiveMonths} 個月適用（6 月視為整月）`);
    }
    const uses43 = id === "general" || id === "publicLandlord" || (id === "civilAgent" && (incentiveMonths < collected || R > 20000));
    if (uses43 && (id !== "publicLandlord" || R > 15000)) pendingItems.push("43% 為財政部 115.5.18 解釋令所述現行標準，115 年度專屬公告未確認");
    if (input.mode === "advanced" && !brackets) pendingItems.push(`所得年度 ${incomeYear} 課稅級距尚未登錄`);

    const gross = Math.round(R * collected);
    const lost = Math.round(R * lostM);
    const taxable = taxableRental(id, R, collected, civilEligible, incentiveMonths);
    const incomeTax = corporate ? 0 : input.mode === "advanced" && brackets ? incrementalIncomeTax(baseNet, taxable, brackets) : Math.round(taxable * rate);

    const mgmt = Math.round((gross * Math.min(num(s.mgmtFeePct ?? 0, 100), 100)) / 100);
    const broker = Math.round(num(s.brokerFee ?? 0));
    const other = Math.round(num(s.otherCost ?? 0));
    const propertyTaxIncluded = s.propertyTax !== undefined && s.propertyTax !== null;
    const propertyTax = Math.round(num(s.propertyTax ?? 0));
    const notaryCost = master ? 0 : notaryActual; // 包租案房東非轉租契約當事人

    const sub = { repair: 0, insurance: 0, notary: 0, total: 0 };
    if (social && applicable) {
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

    // 每項現金支出只扣一次：管理費、仲介費、其他、修繕、保險、公證、房地稅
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
      propertyTaxIncluded,
    };
  });
}

/** 簡易模式：所有方案以同一月租估算（介面須提醒實際租金可能不同） */
export function simpleCompare(args: { city: City; monthlyRent: number; marginalRate: number; civilFeePct?: number }): SchemeResult[] {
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
      socialAgent: { monthlyRent: R },
    },
  });
}

/** 網站靜態範例與 Skill 範例共用的固定輸入（確保三處輸出一致） */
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
  // 社宅不一定最有利：稅率 5%、民間行情 32,000（空置 1 個月），社宅評定簽約 26,000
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
