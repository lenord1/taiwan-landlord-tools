# 版本與法規資料追蹤 / Versioning

| 欄位 | 位置 | 何時更新 |
|---|---|---|
| 套件版本 `version` | `package.json` | 任何發布；公式或 API 變動升 minor |
| 核心版本 `CORE_VERSION` | `src/compare.ts` | 計算公式或輸入輸出欄位變動 |
| 法規資料版本 `LEGAL_DATA_VERSION`、`LEGAL_DATA_CHECKED_ON` | `src/legal-sources.ts` | 任何法規數字、來源或查核狀態變動 |
| 每筆來源 `checkedOn`、`confirmed` | `src/legal-sources.ts` | 每次重新查核 |
| 變更紀錄 | `CHANGELOG.md` | 每次發布 |

`src/` 由安收客網站私人倉庫 `lib/rental-calc/` 以 `scripts/export-oss.mjs` 同步產生；兩邊以 `verify-oss-consistency.mjs` 驗證 site＝dist＝Skill core。請勿直接修改 `src/`，法規修正請開 issue 並附官方來源。

`src/` is generated from the maintainer's private site repository. Please open an issue with an official source for any legal-data correction instead of editing `src/` directly.
