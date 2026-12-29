// Shared converter for the world mini-game scripts. Run a world script from subjects/mathematics:  node scripts/world-games/<world>.mjs [--dry]
// Per activity: the old folder is copied to ../../scratch-backup-world-activities/<id> (once), then index.ts becomes a
// `defineWorldGame` call, bank.json is removed, strings keep only the label, activity.json gets a new major version.
/* global process, console */
import fs from "node:fs";
import path from "node:path";

import { activityDir } from "../activityDirs.ts";

export function convertWorld({ worldName, table, helpers = [] }) {
const dry = process.argv.includes("--dry");
const BACKUP = path.resolve("..", "..", "scratch-backup-world-activities");
const WORLD_NAME = worldName;
const TABLE = table;
const stripBom = (text) => (text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
const readJson = (p) => JSON.parse(stripBom(fs.readFileSync(p, "utf8")));
const writeJson = (p, v) => fs.writeFileSync(p, `${JSON.stringify(v, null, 2)}\n`);

/** `{ world: "nt", family: "pairs" }` as one line of TypeScript. */
const literal = (v) => {
  if (Array.isArray(v)) return `[${v.map(literal).join(", ")}]`;
  if (v !== null && typeof v === "object") return `{ ${Object.entries(v).map(([k, x]) => `${k}: ${literal(x)}`).join(", ")} }`;
  return JSON.stringify(v);
};

/** The file of a world's rules, by the id its specs carry. */
const FILES = { ns: "numeria", tim: "chronia", mon: "mintopia", pv: "blockopolis", nt: "primoria", op: "operon", rp: "proportia", prb: "chancery", fl: "zoomia", alg: "patternia", mea: "metrovia", geo: "geomeria", pos: "wayfinder", dat: "chartlands", psr: "puzzleton" };

const indexTs = (land, spec) => `import { defineWorldGame } from "../../../../shared/world-games/${FILES[spec.world]}.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// ${WORLD_NAME}, ${land}: a mini-game whose numbers are rolled fresh from the seeded rng for every question.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "${land}",
  spec: ${literal(spec)},
});
`;

const testTs = (id) => `import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("${id}", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "${id}" }).failures).toEqual([]);
  });

  it("accepts its own correct answer and refuses a wrong one", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 12; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { correctAnswer } = activity.toPresentation!(q, "en");
        expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
        expect(activity.validateAnswer(q, "not-an-answer").correct).toBe(false);
      }
    }
  });

  it("speaks English and French and rolls new numbers for new seeds", () => {
    const shown = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const q = activity.generateQuestion(1, seed);
      const { presentation } = activity.toPresentation!(q, "en");
      shown.add(JSON.stringify(presentation));
      const fr = activity.toPresentation!(q, "fr").presentation;
      expect(JSON.stringify(fr)).not.toContain("undefined");
    }
    expect(shown.size).toBeGreaterThan(1);
  });
});
`;

const ALLOWED = new Set(["activity.json", "bank.json", "generate.test.ts", "index.ts", "strings.en.json", "strings.fr.json"]);
const HELPERS = helpers;
let done = 0;
for (const [id, [land, spec]] of Object.entries(TABLE)) {
  const dir = activityDir(id);
  if (!fs.existsSync(dir)) {
    console.log("MISSING", id);
    continue;
  }
  const odd = fs.readdirSync(dir).filter((f) => !ALLOWED.has(f) && !HELPERS.includes(f));
  if (odd.length) {
    console.log("SKIP (extra files)", id, odd);
    continue;
  }
  if (/defineWorldGame/.test(fs.readFileSync(path.join(dir, "index.ts"), "utf8"))) {
    console.log("already converted", id);
    continue;
  }
  const manifest = readJson(path.join(dir, "activity.json"));
  const en = readJson(path.join(dir, "strings.en.json"));
  const fr = readJson(path.join(dir, "strings.fr.json"));
  if (dry) {
    console.log("would convert", id, land, spec.family);
    done++;
    continue;
  }
  const backup = path.join(BACKUP, id);
  if (!fs.existsSync(backup)) fs.cpSync(dir, backup, { recursive: true });
  manifest.format = "choice";
  manifest.version = `${Number(String(manifest.version).split(".")[0]) + 1}.0.0`;
  writeJson(path.join(dir, "activity.json"), manifest);
  writeJson(path.join(dir, "strings.en.json"), { label: en.label });
  writeJson(path.join(dir, "strings.fr.json"), { label: fr.label ?? en.label });
  fs.writeFileSync(path.join(dir, "index.ts"), indexTs(land, spec));
  fs.writeFileSync(path.join(dir, "generate.test.ts"), testTs(id));
  if (fs.existsSync(path.join(dir, "bank.json"))) fs.rmSync(path.join(dir, "bank.json"));
  for (const h of HELPERS) if (fs.existsSync(path.join(dir, h))) fs.rmSync(path.join(dir, h));
  done++;
}
console.log(`${dry ? "would convert" : "converted"} ${done} of ${Object.keys(TABLE).length}`);
}

/** Built catalogue activities of a topic (e.g. "RP") that the table does not mention, with the first continent each appears in. */
export function uncovered(topic, table) {
  const found = new Map();
  for (const land of ["K", "G1", "G2", "G3", "G4", "G5", "G6"]) {
    const cat = JSON.parse(fs.readFileSync(path.join("catalogue", `${land}.json`), "utf8").replace(/^\uFEFF/, ""));
    for (const skill of cat.skills) {
      if (skill.topic !== topic) continue;
      for (const a of skill.activities) if (a.status === "built" && !found.has(a.activity)) found.set(a.activity, land);
    }
  }
  const missing = [...found].filter(([id]) => !(id in table));
  const extra = Object.keys(table).filter((id) => !found.has(id));
  if (missing.length) console.log("NOT IN TABLE", missing.map(([id, land]) => `${land}:${id}`));
  if (extra.length) console.log("NOT IN CATALOGUE", extra);
  return found;
}
