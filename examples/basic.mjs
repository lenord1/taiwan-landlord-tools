// node examples/basic.mjs（需先 npm run build）
import { compareSchemes } from "../dist/index.mjs";

const results = compareSchemes({
  city: "tpe",
  mode: "advanced",
  baseNetIncome: 900000,
  phase: 5,
  tenantType: "general",
  planVersion: "central",
  contractYear: 1,
  repair: 6000,
  insurance: 3000,
  notaryPaidThisYear: 4500,
  notaryLeaseYears: 1,
  schemes: {
    general: { monthlyRent: 32000, startMonth: 2, brokerFee: 16000 },
    socialMaster: { monthlyRent: 28000 },
    socialAgent: { monthlyRent: 30000 },
  },
});
for (const r of results) console.log(r.name, r.netCashFlow, r.status);
