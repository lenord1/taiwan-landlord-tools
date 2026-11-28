# taiwan-landlord-tools

[繁體中文](#繁體中文) ｜ [English](#english)

線上互動版本 / Live calculator：https://www.ansure.tw/tools/net-income-calculator
正式網站 / Website：https://www.ansure.tw/

---

## 繁體中文

台灣（臺北市、新北市）房東出租方案試算核心，以及給 AI Agent 使用的 Skill。比較五種方案的**綜所稅增額**與**年度淨現金流**：

1. 一般自行出租
2. 公益出租人（住宅法第 15 條）
3. 民間包租代管（租賃住宅市場發展及管理條例第 17 條）
4. 社會住宅包租包管（住宅法第 23 條）
5. 社會住宅代租代管（住宅法第 23 條）

### 設計原則

- 各方案可分別設定簽約租金、評定市場租金、起租月份、空置／欠租月數與管理成本。
- 包租案由業者照約付租：房客欠租不減少房東收入。
- 必要費用率只用來算課稅所得，不是現金支出；每項支出只扣一次。
- 補助以實際支出為限、不超過上限；依中央版或雙北地方版判斷資格，不混用；計畫版本未確認時補助不列入。
- 一門牌一租賃住宅、不得分租：分租套房不適用社宅方案。
- 所有入口先做完整 runtime 驗證，不合法輸入拋出 `CompareInputError`。
- 公證費依實際辦理年度、租期與三年內已申領額度計算。
- 只適用自然人房東；法人房東不提供結果。
- 每項法規數字在 `src/legal-sources.ts` 登錄官方來源、查核日、是否已確認；用到未確認參數的結果標示 `status: "pending"`。
- 不預設任何方案最有利。

### 安裝與使用

```bash
npm install
npm run build   # 產生 dist/ 與 Skill 用的 core.mjs
npm test        # 單元測試＋dist 一致性
node examples/basic.mjs
```

```js
import { compareSchemes, validateCompareInput, EXAMPLES } from "taiwan-landlord-tools";
const input = { city: "ntpc", mode: "simple", marginalRate: 0.12,
  schemes: { general: { monthlyRent: 25000 }, socialMaster: { monthlyRent: 25000 } } };
if (validateCompareInput(input).length === 0) console.log(compareSchemes(input));
```

### Agent Skill

`skills/taiwan-landlord-calculator/`（`SKILL.md`＋`references/`＋`scripts/`）：

```bash
node skills/taiwan-landlord-calculator/scripts/calculate.mjs '{"city":"tpe","mode":"simple","marginalRate":0.2,"schemes":{"general":{"monthlyRent":30000},"socialAgent":{"monthlyRent":30000}}}'
```

### 限制

示意試算，不構成稅務或法律意見。未考量其他扣除額、基本生活費差額與稅額抵減的連動；實際以國稅局核定、主管機關公告與正式契約為準。

---

## English

A calculation core for Taiwanese landlords (Taipei and New Taipei) plus an Agent Skill. It compares the **incremental individual income tax** and **annual net cash flow** of five letting schemes: ordinary letting, 公益出租人 (Housing Act Art. 15), private master-lease / property management (Rental Housing Act Art. 17), and social-housing master lease / managed letting (Housing Act Art. 23).

Key rules: each scheme takes its own contract rent, assessed market rent, start month, vacancy and arrears months; statutory expense ratios only affect taxable income, never cash; subsidies are capped by actual spending and only counted once the programme version (central vs. Taipei / New Taipei local) is confirmed; sublet rooms are ineligible for social housing; every entry point runs strict runtime validation and throws `CompareInputError` on bad input; natural-person landlords only. Every legal figure is recorded in `src/legal-sources.ts` with its official source, check date and confirmation status; results that rely on unconfirmed figures carry `status: "pending"`.

```bash
npm install && npm run build && npm test
node skills/taiwan-landlord-calculator/scripts/calculate.mjs '<CompareInput JSON>'
```

Not tax or legal advice. Figures follow official sources as of the date in `LEGAL_DATA_CHECKED_ON`.

---

維護者 / Maintainer：安收客租管 Ansure（https://www.ansure.tw/）。法規數字有誤請開 issue 並附官方來源。
授權 / License：MIT（範圍見 `NOTICE.md`）。版本追蹤見 `VERSIONING.md`。
