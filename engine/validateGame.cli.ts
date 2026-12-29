import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { validateGamePackage } from "./validateGame.ts";

const dir = process.argv[2];
if (!dir) {
  console.error("usage: npm run game:validate -- islands/<island>/activities/<id>");
  process.exit(2);
}
const competencies = JSON.parse(readFileSync("src/competencies.json", "utf8")) as { id: string }[];
const issues = validateGamePackage(resolve(dir), new Set(competencies.map((c) => c.id)));
for (const i of issues) console.error(`[${i.rule}] ${i.message}`);
console.log(issues.length === 0 ? `ALL PASS: ${dir}` : `FAIL: ${dir} (${issues.length} issue${issues.length === 1 ? "" : "s"})`);
process.exit(issues.length === 0 ? 0 : 1);
