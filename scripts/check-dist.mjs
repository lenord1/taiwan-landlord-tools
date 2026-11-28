// 確認 dist/index.mjs 與 Skill core.mjs 是由目前 src 編譯而成（輸出一致、版本一致）
import { EXAMPLES, CORE_VERSION, LEGAL_DATA_VERSION, compareSchemes } from "../dist/index.mjs";
import * as core from "../skills/taiwan-landlord-calculator/scripts/core.mjs";
let fail = 0;
for (const fx of Object.values(EXAMPLES)) if (JSON.stringify(compareSchemes(fx)) !== JSON.stringify(core.compareSchemes(fx))) fail++;
if (core.CORE_VERSION !== CORE_VERSION || core.LEGAL_DATA_VERSION !== LEGAL_DATA_VERSION) fail++;
console.log(fail ? "dist 與 Skill core 不一致，請 npm run build" : `dist＝Skill core（核心 ${CORE_VERSION}，法規資料 ${LEGAL_DATA_VERSION}）`);
process.exit(fail ? 1 : 0);
