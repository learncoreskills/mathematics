/* global process */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { activityDir, questionActivityDirs } from "../activityDirs.ts";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const GRADES = ["K", "G1", "G2", "G3", "G4", "G5", "G6"];

export const TOPICS = {
  NS: "Numbers, Numeria", PV: "Place value, Blockopolis", OP: "Operations, Operon Isles", NT: "Number theory, Primoria",
  FR: "Fractions, Fractopia", RP: "Ratios, Proportia", ALG: "Patterns and algebra, Patternia", MEA: "Measurement, Metrovia",
  TIM: "Time, Chronia", MON: "Money, Mintopia", GEO: "Shapes, Geomeria", POS: "Position, Wayfinder Reach",
  DAT: "Data, Chartlands", PRB: "Probability, Chancery", PSR: "Problem solving, Puzzleton", FL: "Fluency, Zoomia",
};

export const readText = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/^\uFEFF/, "");

export { activityDir };
/** What the finish loop works on: the standalone games have their own engine and checks. */
export const activityIds = () => [...questionActivityDirs().keys()].sort();

/** activity id -> { grade, topic, order, skills: [{ id, title, description, referenceRows }] } from the catalogue. */
export function catalogueIndex() {
  const index = new Map();
  for (const grade of GRADES) {
    for (const skill of JSON.parse(readText(`catalogue/${grade}.json`)).skills) {
      for (const { activity } of skill.activities ?? []) {
        const entry = index.get(activity) ?? { grade, topic: skill.topic, order: skill.order, skills: [] };
        entry.skills.push({ id: skill.id, title: skill.title.en, description: skill.description.en, referenceRows: skill.referenceRows });
        index.set(activity, entry);
      }
    }
  }
  return index;
}

/** Share of question kinds two activities have in common (0..1). */
export function similarity(a, b) {
  const other = new Set(b);
  const shared = a.filter((x) => other.has(x)).length;
  return shared === 0 ? 0 : shared / (a.length + b.length - shared);
}

export function run(command, args, options = {}) {
  const r = spawnSync(command, args, { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, ...options });
  return { ok: r.status === 0, out: `${r.stdout ?? ""}${r.stderr ?? ""}${r.error ?? ""}`, stdout: r.stdout ?? "" };
}

export const node = (script, args, options) => run(process.execPath, [script, ...args], options);
export const git = (...args) => run("git", args);

export const changedFiles = () =>
  git("status", "--porcelain", "-uall").stdout.split("\n").filter(Boolean).map((line) => line.slice(3).replace(/^.* -> /, ""));
