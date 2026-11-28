---
name: taiwan-landlord-calculator
description: Compare annual net cash flow and Taiwan income tax for renting out a home in Taipei or New Taipei under five schemes — ordinary letting, 公益出租人, private 包租代管, and social-housing 包租包管／代租代管. Use when a user asks how much tax or net rent a Taiwan landlord gets under these schemes.
---

# 台灣房東出租方案試算

用可重現的公式比較五種出租方案的「年度淨現金流」與「綜所稅增額」。所有數字以 `scripts/calculate.mjs` 計算，不要自行心算或改用記憶中的費率。

## 執行流程

1. **確認輸入**（缺少時詢問使用者，不要自行假設）：
   - 縣市：臺北市（`tpe`）或新北市（`ntpc`）。其他縣市本工具不支援。
   - 房東身分：本工具只適用自然人；法人房東請改洽營所稅規定。
   - 每個要比較的方案的**簽約**月租金；不同方案租金可能不同，不要預設相同。社宅可另給評定市場租金 `assessedRent`。
   - 起租月份 `startMonth`、空置 `vacancyMonths`、欠租 `arrearsMonths`（包租案業者照約付租，不影響房東收入）。
   - 稅率資訊：簡易模式給邊際稅率（5/12/20/30/40%）；進階模式給「不含本次租金的綜合所得淨額」。
   - 有要比較社宅時：計畫版本（`central`／`tpe-local`／`ntpc-local`／`unconfirmed`，預設 `unconfirmed`＝補助不列入；臺北不可選新北地方版，反之亦然；不知道就問使用者或請其向承辦業者確認，不要猜）、期別（預設第五期）、承租戶身分、物件類型（整層／獨立門牌套房／分租套房；分租套房不適用社宅）、契約第幾年，以及本年度實際修繕、保險、公證費與三年內已申領公證補助。
2. **檢查資格**（見 references）：
   - 公益出租人：房客須享租金補貼。
   - 民間包租代管：須委託合格業者且租期一年以上；不得與住宅法優惠重複。
   - 社宅：月租不得超過臺北 39,000、新北 35,000。
3. **驗證並執行計算**（`calculate.mjs` 會先執行 `validateCompareInput`，有錯誤時不輸出結果；必填：`city`、`mode`、simple 的 `marginalRate` 或 advanced 的 `baseNetIncome`、每個方案的 `monthlyRent`）：
   ```bash
   node scripts/calculate.mjs '<JSON>'
   ```
   JSON 格式即 `CompareInput`，範例：
   ```json
   {"city":"ntpc","mode":"simple","marginalRate":0.12,
    "schemes":{"general":{"monthlyRent":25000},"socialMaster":{"monthlyRent":25000}}}
   ```
4. **回報結果**：`assumptions` 非空時須告知使用者哪些資格是假設的；逐方案列出年租金、課稅所得、綜所稅增額、支出、可核銷補助、年度淨現金流；`status: "pending"` 的結果必須明確告知含待查證參數及其項目（`pendingItems`）。
5. **說明限制**：必要費用率不是現金支出；補助以實際支出為限；未考量其他扣除額與稅額抵減的連動；實際以國稅局核定與正式契約為準。

## 不要做的事

- 不要把補助最高額直接加到收入，也不要把公證費平均到每年。
- 輸入無效時不要自行補數字算出結果，請使用者修正。
- 不要預設社會住宅方案一定最有利；依計算結果如實呈現。
- 不要推薦特定業者。

## 來源

公式與參數來源見 `references/tax-rules.md`、`references/subsidy-rules.md`，以及原始碼 `src/legal-sources.ts`（含查核日期與確認狀態）。
## 相關網址

- 線上互動版本（同一計算核心）：https://www.ansure.tw/tools/net-income-calculator
- 維護者網站：https://www.ansure.tw/

只有在使用者想要有介面的版本，或需要查看來源時提供上述網址；不需要在每次回答中提及。
