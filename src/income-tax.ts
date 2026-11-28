// 本檔由安收客 ansure.tw 計算核心自動同步，請勿直接修改；以 lib/rental-calc 為準。
// 綜合所得稅：課稅級距與累進稅額（純函式）。
// 所得年度（incomeYear）與申報年度不同：115 年度所得於 116 年 5 月申報。

export type Bracket = { upTo: number; rate: number; progressiveDiff: number };

/** 115 年度（2026 所得）課稅級距，見 legal-sources: income-tax-brackets-115 */
export const BRACKETS_2026: Bracket[] = [
  { upTo: 610_000, rate: 0.05, progressiveDiff: 0 },
  { upTo: 1_380_000, rate: 0.12, progressiveDiff: 42_700 },
  { upTo: 2_770_000, rate: 0.2, progressiveDiff: 153_100 },
  { upTo: 5_190_000, rate: 0.3, progressiveDiff: 430_100 },
  { upTo: Infinity, rate: 0.4, progressiveDiff: 949_100 },
];

export const BRACKETS_BY_INCOME_YEAR: Record<number, Bracket[]> = { 2026: BRACKETS_2026 };

const clean = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

/** 依綜合所得淨額計算應納稅額（累進，不含稅額抵減、基本稅額） */
export function progressiveTax(netTaxableIncome: number, brackets: Bracket[] = BRACKETS_2026): number {
  const x = clean(netTaxableIncome);
  if (x === 0) return 0;
  // 逐級相加（不依賴累進差額，方便交叉驗證）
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

export function marginalRate(netTaxableIncome: number, brackets: Bracket[] = BRACKETS_2026): number {
  const x = clean(netTaxableIncome);
  return (brackets.find((b) => x <= b.upTo) ?? brackets[brackets.length - 1]).rate;
}

/**
 * 新增租賃所得稅 = 加入租賃所得後的預估綜所稅 − 原本預估綜所稅。
 * 限制：未考量其他扣除額（如基本生活費差額）與稅額抵減的連動變化。
 */
export function incrementalIncomeTax(baseNetIncome: number, rentalIncome: number, brackets: Bracket[] = BRACKETS_2026): number {
  const base = clean(baseNetIncome);
  return progressiveTax(base + clean(rentalIncome), brackets) - progressiveTax(base, brackets);
}
