// 本檔由安收客 ansure.tw 計算核心自動同步，請勿直接修改；以 lib/rental-calc 為準。
// 租賃試算共用參數表：所有稅率、級距、補助上限只在這裡改。
// 每筆數字都附法源與查證日；status = "verified" 才可當正式結果，
// "pending" 代表尚未查到官方依據，介面必須標示「待查證」。
// 最後整體查證：2026-11-20。

export type City = "ntpc" | "tpe";
export type Status = "verified" | "pending";

export const CITY_NAME: Record<City, string> = { ntpc: "新北", tpe: "台北" };

// ── 綜所稅：租賃所得必要費用 ──────────────────────────────
export const INCOME_TAX = {
  // 公益出租人（住宅法第 15 條）：每屋每月 15,000 元以下免稅，超過部分費用率 43%
  publicLandlord: { exempt: 15000, costRate: 0.43, status: "verified" as Status },
  // 民間代管（租賃住宅市場發展及管理條例第 17 條）
  civilAgent: {
    exempt: 6000,
    tierTop: 20000, // 6,000–20,000 元部分費用率 53%；超過 20,000 元部分 43%
    midCostRate: 0.53,
    highCostRate: 0.43,
    status: "verified" as Status,
    // 行政院 112.3.25 院臺建字第 1121005562 號令：112/6/27–117/6/26（2028-06-26），條例限延長一次
    incentiveEndsOn: "2028-06-26",
  },
  // 社會住宅包租代管（住宅法第 23 條）
  social: { exempt: 15000, costRate: 0.6, status: "verified" as Status },
} as const;

export const RATE_BRACKETS = [0.05, 0.12, 0.2, 0.3, 0.4] as const;

// ── 社會住宅包租代管租金上限（元／月）──────────────────────
export const SOCIAL_RENT_CAP: Record<City, number> = { ntpc: 35000, tpe: 39000 };

// ── 政府補助（社會住宅包租代管第三期至第五期計畫執行要點，114.8.27 台內國字第 1140809740 號）──
export const SUBSIDY = {
  repairPerYear: 10000,
  repairPerYearWeak: 15000, // 第五期弱勢戶
  repairMaxYears: 3,
  insurancePerYear: 3500,
  notary3yTotal: 13500, // 北北市三年上限；包租契約不補助，轉租契約與代租契約可補助（第三十七點）。新版計算見 compare.ts notaryCap
  status: "verified" as Status,
} as const;

// ── 地價稅 ──────────────────────────────────────────────
// 累進起點地價（元），每兩年重新規定地價一次。key = 期別起始民國年
export const LAND_PIVOT: Record<City, { from: number; to: number; pivot: number; source: string }[]> = {
  ntpc: [
    { from: 113, to: 114, pivot: 7222000, source: "新北市稅捐處 115.3.19 公告（前期數字）" },
    { from: 115, to: 116, pivot: 7878000, source: "新北市稅捐處 115.3.19 公告" },
  ],
  tpe: [{ from: 115, to: 116, pivot: 43957000, source: "臺北市稅捐處地價稅稅額試算頁（115-116）" }],
};

export function landPivot(city: City, rocYear: number): number | null {
  return LAND_PIVOT[city].find((p) => rocYear >= p.from && rocYear <= p.to)?.pivot ?? null;
}

// 土地稅法第 16 條：課稅地價總額 ÷ 累進起點地價的區間（倍）→ 邊際稅率（‰）
// 未超過起點 10‰；超過未達 5 倍部分 15‰（即總額 1–6 倍）；5–10 倍 25‰（6–11 倍）；
// 10–15 倍 35‰（11–16 倍）；15–20 倍 45‰（16–21 倍）；20 倍以上 55‰（21 倍起）。
export const LAND_TIERS = [
  { fromMult: 0, rate: 10 },
  { fromMult: 1, rate: 15 },
  { fromMult: 6, rate: 25 },
  { fromMult: 11, rate: 35 },
  { fromMult: 16, rate: 45 },
  { fromMult: 21, rate: 55 },
] as const;

// ── 房屋稅 / 地價稅：各情境（%、減徵比例）──────────────────
export type HouseLandRule = {
  houseRatePct: number;
  landReduction: number; // 地價稅減徵比例（0–1）
  houseReduction: number; // 房屋稅減徵比例
  reductionCapPerTax?: number; // 每稅目減徵金額上限（元）
  status: Status;
  note: string;
};

export const HOUSE_LAND_RULES: Record<City, Record<"self" | "general" | "civilAgent" | "social", HouseLandRule>> = {
  ntpc: {
    self: { houseRatePct: 1.2, landReduction: 0, houseReduction: 0, status: "verified", note: "自住 1.2%（全國僅 1 戶且現值未超過上限者可 1%）；地價稅另以自用 2‰ 計" },
    general: { houseRatePct: 1.5, landReduction: 0, houseReduction: 0, status: "verified", note: "出租且租金所得達新北市一般租金標準並依限申報：4 戶以內 1.5%、5–6 戶 2%、7 戶以上 2.4%；未達標或未申報 3.2%–4.8%" },
    civilAgent: { houseRatePct: 1.5, landReduction: 0, houseReduction: 0, status: "pending", note: "房屋稅單一稅率 1.5%（2023 年新聞，現況待查證）；新北對民間代管的地價稅減徵未查到依據，暫不減徵" },
    social: { houseRatePct: 1.2, landReduction: 0.8, houseReduction: 0, status: "verified", note: "新北社宅包租代管：房屋稅比照自住 1.2%、地價稅減徵 80%（自治條例期限待查證）" },
  },
  tpe: {
    self: { houseRatePct: 1.2, landReduction: 0, houseReduction: 0, status: "verified", note: "自住 1.2%；地價稅另以自用 2‰ 計" },
    general: { houseRatePct: 1.5, landReduction: 0, houseReduction: 0, status: "pending", note: "台北非自住房屋稅差別稅率（1.5%–3.2% 等）未逐項核對，暫用 1.5%" },
    civilAgent: { houseRatePct: 1.5, landReduction: 0.4, houseReduction: 0.4, reductionCapPerTax: 10000, status: "pending", note: "減徵規定已查證（臺北市個人租賃住宅委託包租代管減徵自治條例第 2 條：各減徵 40%、每屋各以 1 萬元為上限）；但房屋稅基準稅率（1.5%）未逐項核對，結果標待查證" },
    social: { houseRatePct: 1.0, landReduction: 0.8, houseReduction: 0, status: "verified", note: "臺北市社會住宅興辦及公益出租人出租房屋減免地價稅及房屋稅自治條例第 3 條（114.6.11 修正）：地價稅減徵 80%、房屋稅稅率減徵為 1%；期限依住宅法第 22 條第 4 項" },
  },
};

// 一般自用住宅地價稅（土地稅法第 17 條）
export const LAND_SELF_RATE_PER_MILLE = 2;

export const PARAMS_VERIFIED_ON = "2026-11-20";

// ── 社宅包租代管承租人資格（第五期，115 年度）──────────────────
// 依《社會住宅包租代管第三期至第五期計畫執行要點》第二十一點：申請人及家庭成員所得、財產須低於
// 《住宅補貼對象一定所得及財產標準》附表一；每人每月平均所得上限＝當年度最低生活費 × 3.5。
// 115 年最低生活費：臺北市 20,744、新北市 17,750（衛福部 115 年度公告）。
export const TENANT_LIMITS = {
  tpe: { minLiving: 20744, perPersonMonthly: 72604, realEstate: 9_920_000, movable: 7_560_000, source: "臺北市政府都市發展局（臺北市社會住宅包租代管第 5 期計畫內容）" },
  ntpc: { minLiving: 17750, perPersonMonthly: 62125, realEstate: 7_080_000, movable: 4_710_000, source: "新北市第五期計畫（租屋服務事業公告：每人每月 62,125 元、動產 471 萬、不動產 708 萬）；新北官方頁待對照" },
} as const;

// 住宅法第 4 條第 2 項（115.3.4 公布）：經濟或社會弱勢身分，須同時家庭收入與財產未超過公告標準
export const WEAK_STATUS = [
  { n: 1, text: "低收入戶或中低收入戶", selfOnly: false },
  { n: 2, text: "特殊境遇家庭", selfOnly: false },
  { n: 3, text: "育有未成年子女二人以上", selfOnly: true },
  { n: 4, text: "於安置教養機構或寄養家庭結束安置無法返家，未滿二十五歲", selfOnly: true },
  { n: 5, text: "六十五歲以上之老人", selfOnly: true },
  { n: 6, text: "受家庭暴力或性侵害之受害者及其子女", selfOnly: false },
  { n: 7, text: "身心障礙者", selfOnly: false },
  { n: 8, text: "感染人類免疫缺乏病毒者或罹患後天免疫缺乏症候群者", selfOnly: false },
  { n: 9, text: "原住民", selfOnly: false },
  { n: 10, text: "災民", selfOnly: false },
  { n: 11, text: "遊民", selfOnly: false },
  { n: 12, text: "因懷孕或生育而遭遇困境之未成年人", selfOnly: true },
  { n: 13, text: "其他經主管機關認定者", selfOnly: false },
] as const;
