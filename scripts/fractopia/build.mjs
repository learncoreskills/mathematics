// Rebuilds the flagship Fractions activities (one per skill) from question templates.
// Run from subjects/mathematics:  node scripts/fractopia/build.mjs [--dry]
// Writes, per activity: bank.json, strings.en.json, strings.fr.json, index.ts (bank-driven). activity.json keeps
// its id, competencies and tiers. Re-running is safe: the output is fully determined by the seeds.
/* global process, console */
import fs from "node:fs";
import path from "node:path";

import { activityDir } from "../activityDirs.ts";

import { hash, mulberry32, nice } from "./lib.mjs";
import { SPEC } from "./spec.mjs";
import { TEMPLATES } from "./templates.mjs";

const PER_TIER = 16;
const dry = process.argv.includes("--dry");

const INDEX_TS = `import { defineActivity, randInt } from "@learncoreskills/activity-kit";
import type { GenericScene as Scene } from "@learncoreskills/plugin-engine";

import bank from "./bank.json";
import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];

interface Entry {
  key: string;
  tier: number;
  ids: string[];
  correctIndex: number;
  scene?: unknown;
  feedback?: Record<string, string>;
  /** Literal option labels (fractions, numbers), the same in every language. */
  texts?: string[];
  /** String keys of translated option labels. */
  labels?: string[];
}

const ENTRIES = bank as unknown as Entry[];

// Fractopia: questions come from a seeded bank of fraction scenes (pizza slicer, fraction wall, fraction ruler).
export default defineActivity({
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(tier, rng) {
    const pool = ENTRIES.filter((e) => e.tier === tier);
    const entry = pool[randInt(rng, 0, pool.length - 1)]!;
    return {
      entryKey: entry.key,
      optionIds: [...entry.ids],
      correctId: entry.ids[entry.correctIndex]!,
      ...(entry.scene !== undefined && { scene: entry.scene as Scene }),
      ...(entry.feedback && { feedback: entry.feedback }),
    };
  },
  present(question, t) {
    const entry = ENTRIES.find((e) => e.key === question.entryKey)!;
    const ids = question.optionIds!;
    return {
      prompt: t(\`\${entry.key}.prompt\`),
      options: ids.map((id) => {
        const at = entry.ids.indexOf(id);
        return { id, label: entry.texts ? entry.texts[at]! : entry.labels ? t(entry.labels[at]!) : id };
      }),
      ...(question.scene !== undefined && { scene: question.scene }),
    };
  },
});
`;

function generateTier(act, tpl, cfg, tier, lv) {
  const out = [];
  const seen = new Set();
  for (let attempt = 0; attempt < 600 && out.length < PER_TIER; attempt++) {
    const r = mulberry32(hash(`${act}|${tier}|${attempt}`));
    const q = tpl.gen(r, lv, cfg);
    if (!q || !q.ids.includes(q.correct) || new Set(q.ids).size !== q.ids.length) continue;
    if (seen.has(q.sig)) continue;
    seen.add(q.sig);
    out.push(q);
  }
  return out;
}

let total = 0;
const report = [];
for (const [skill, act, tplName, cfg] of SPEC) {
  const tpl = TEMPLATES[tplName];
  if (!tpl) throw new Error(`unknown template ${tplName} for ${act}`);
  const dir = activityDir(act);
  const manifestPath = path.join(dir, "activity.json");
  if (!fs.existsSync(manifestPath)) throw new Error(`missing activity ${act} (${skill})`);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const tiers = manifest.tiers;
  const oldStrings = JSON.parse(fs.readFileSync(path.join(dir, "strings.en.json"), "utf8"));
  const oldFr = JSON.parse(fs.readFileSync(path.join(dir, "strings.fr.json"), "utf8"));

  const bank = [];
  const en = { label: oldStrings.label ?? act };
  const fr = { label: oldFr.label ?? oldStrings.label ?? act };
  for (const [k, v] of Object.entries(tpl.hints ?? {})) {
    en[`${act}.${k}`] = v.en;
    fr[`${act}.${k}`] = v.fr;
  }
  for (const [k, v] of Object.entries(tpl.labels ?? {})) {
    en[`${act}.opt.${k}`] = v.en;
    fr[`${act}.opt.${k}`] = v.fr;
  }

  let n = 0;
  const counts = [];
  tiers.forEach((tier, ti) => {
    const lv = tiers.length === 1 ? 0.5 : ti / (tiers.length - 1);
    const qs = generateTier(act, tpl, cfg, tier, lv);
    counts.push(qs.length);
    for (const q of qs) {
      const key = `b${n++}`;
      const entry = { key, tier, ids: q.ids, correctIndex: q.ids.indexOf(q.correct) };
      if (q.scene) entry.scene = q.scene;
      if (q.feedback && Object.keys(q.feedback).length) entry.feedback = Object.fromEntries(Object.entries(q.feedback).map(([id, h]) => [id, `${act}.${h}`]));
      if (q.texts) entry.texts = q.texts;
      else if (q.ids.some((id) => id.startsWith("-"))) entry.texts = q.ids.map(nice);
      if (q.labelKeys) entry.labels = q.labelKeys.map((l) => `${act}.opt.${l}`);
      bank.push(entry);
      en[`${key}.prompt`] = q.prompt.en;
      fr[`${key}.prompt`] = q.prompt.fr;
    }
  });
  total += bank.length;
  report.push(`${skill.padEnd(9)} ${act.padEnd(52)} ${tplName.padEnd(16)} ${counts.join("/")}`);
  if (counts.some((c) => c < 8)) console.warn(`LOW BANK ${act}: ${counts.join("/")}`);
  if (dry) continue;
  // Redesigned content: new major version, and every Fractopia activity is a choice-format scene activity.
  fs.writeFileSync(manifestPath, JSON.stringify({ ...manifest, version: "2.0.0", format: "choice" }, null, 2) + "\n");
  fs.writeFileSync(path.join(dir, "bank.json"), JSON.stringify(bank, null, 2) + "\n");
  fs.writeFileSync(path.join(dir, "strings.en.json"), JSON.stringify(en, null, 2) + "\n");
  fs.writeFileSync(path.join(dir, "strings.fr.json"), JSON.stringify(fr, null, 2) + "\n");
  fs.writeFileSync(path.join(dir, "index.ts"), INDEX_TS);
}
console.log(report.join("\n"));
console.log(`\n${SPEC.length} activities, ${total} questions${dry ? " (dry run)" : ""}`);
