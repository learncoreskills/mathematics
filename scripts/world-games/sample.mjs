// Prints one rolled question per kind of a world, in English, to eyeball content. Run from subjects/mathematics:
//   node scripts/world-games/sample.mjs <file> <rollFn> <worldId> <lv> <tier> [family:kind ...]   (no kinds = all kinds in the matching *.test.ts KINDS table)
/* global process, console */
import { spawnSync } from "node:child_process";
import fs from "node:fs";

const [file, roll, world, lv, tier, ...picks] = process.argv.slice(2);
let kinds = picks;
if (kinds.length === 0) {
  const src = fs.readFileSync(`shared/world-games/${file}.test.ts`, "utf8");
  const body = src.slice(src.indexOf("KINDS"), src.indexOf("const SPECS"));
  kinds = [...body.matchAll(/(\w+): \[([^\]]*)\]/g)].flatMap((m) => [...m[2].matchAll(/"(\w+)"/g)].map((k) => `${m[1]}:${k[1]}`));
}
const test = `import { createRng } from "@learncoreskills/activity-kit";
import { it } from "vitest";
import { ${roll} } from "./${file}.js";
import { WORLD_STRINGS_EN as EN } from "./strings.js";
import { localizeText } from "./text.js";
it("sample", () => {
  const t = (k: string, v?: Record<string, unknown>) => { let s = (EN as Record<string, string>)[k] ?? k; for (const [a, b] of Object.entries(v ?? {})) s = s.split("{" + a + "}").join(String(b)); return s; };
  const out: string[] = [];
  for (const fk of ${JSON.stringify(kinds)}) {
    const [family, kind] = fk.split(":");
    const a = (${roll} as any)({ world: "${world}", family, kind }, createRng(11), { lv: ${lv}, tier: ${tier} });
    const vars: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(a.vars)) vars[k.startsWith("$") ? k.slice(1) : k] = k.startsWith("$") ? t(String(v)) : v;
    const opt = a.options.map((o: { id: string }) => o.id).join(" | ");
    const pl = JSON.stringify(a.payload).replace(/"(ticks|options|items|bins)":\\[.*?\\]/g, "$1[..]").slice(0, 110);
    out.push(fk + ": " + localizeText(t("q." + a.prompt, vars), "en", t) + " :: " + localizeText(pl, "en", t) + " :: opts " + localizeText(opt, "en", t).slice(0, 100) + " => " + localizeText(a.correctId, "en", t).slice(0, 60));
  }
  require("fs").writeFileSync(process.env.SAMPLE_OUT!, out.join("\\n"));
});
`;
const target = `shared/world-games/zz-sample.test.ts`;
fs.writeFileSync(target, test);
const outFile = `${process.env.TEMP ?? "/tmp"}/sample-out.txt`;
fs.rmSync(outFile, { force: true });
spawnSync("npx", ["vitest", "run", target], { env: { ...process.env, SAMPLE_OUT: outFile }, shell: true, stdio: "ignore" });
fs.rmSync(target, { force: true });
console.log(fs.existsSync(outFile) ? fs.readFileSync(outFile, "utf8") : "sample failed");
