#!/usr/bin/env node
// 用法：node calculate.mjs '<CompareInput JSON>'  或  echo '<JSON>' | node calculate.mjs
// 輸出：JSON 陣列（每個方案的結果）。計算核心 core.mjs 由 src/ 編譯產生，與網站共用。
import { compareSchemes, validateCompareInput } from "./core.mjs";

async function readInput() {
  if (process.argv[2]) return process.argv[2];
  let s = "";
  for await (const c of process.stdin) s += c;
  return s;
}

try {
  const raw = (await readInput()).trim();
  if (!raw) throw new Error("請提供 CompareInput JSON");
  const input = JSON.parse(raw);
  if (!input || typeof input !== "object") throw new Error("輸入必須是 JSON 物件");
  const errors = validateCompareInput(input);
  if (errors.length) throw new Error(errors.join("；"));
  console.log(JSON.stringify(compareSchemes(input), null, 2));
} catch (e) {
  console.error(JSON.stringify({ error: String(e.message ?? e) }));
  process.exit(1);
}
