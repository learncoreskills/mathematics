// Converts the Number Theory (Primoria) activities to generated world mini-games.
// Run from subjects/mathematics:  node scripts/world-games/primoria.mjs [--dry]
// Per activity: the old folder is copied to ../../scratch-backup-world-activities/<id> (once), then index.ts becomes a
// `defineWorldGame` call, bank.json is removed, strings keep only the label, activity.json gets a new major version.
/* global process, console */
import fs from "node:fs";
import path from "node:path";

import { activityDir } from "../activityDirs.ts";

const dry = process.argv.includes("--dry");
const BACKUP = path.resolve("..", "..", "scratch-backup-world-activities");
const WORLD_NAME = "Primoria";

const s = (family, extra = {}) => ({ world: "nt", family, ...extra });
const BASIC = [2, 5, 10];
const TESTS = [2, 3, 4, 5, 6, 9, 10];

// activity id -> [land, spec]
const TABLE = {
  // Kindergarten
  "preschool-pairs": ["K", s("pairs", { kind: "count" })],
  "pair-up-partners": ["K", s("pairs", { kind: "left" })],
  "left-over-sock": ["K", s("pairs", { kind: "left" })],
  "even-odd-sort": ["K", s("parity", { kind: "sort" })],
  // Grade 1
  "odd-even-pairing-trains": ["G1", s("parity", { kind: "sort" })],
  "pair-up-party": ["G1", s("parity", { kind: "pick" })],
  "hundred-square-patterns": ["G1", s("parity", { kind: "chart" })],
  "last-digit-sorter": ["G1", s("parity", { kind: "last" })],
  "syllabus-g2-odd-even-numbers-and-doubles": ["G1", s("parity", { kind: "sort" })],
  "double-it-split": ["G1", s("parity", { kind: "double" })],
  // Grade 2
  "multiples-hundred-chart": ["G2", s("multiple", { kind: "catch" })],
  "multiple-or-not-bingo": ["G2", s("multiple", { kind: "pick" })],
  "frog-lands-on-multiples": ["G2", s("multiple", { kind: "hop" })],
  "table-pattern-hunt": ["G2", s("pattern", { kind: "ends" })],
  "even-or-odd-product-predict": ["G2", s("parity", { kind: "product" })],
  "last-digit-clues": ["G2", s("pattern", { kind: "which" })],
  // Grade 3
  "syllabus-g4-finds-factor-pairs-recognizes-multiples": ["G3", s("factor", { kind: "pairsPick" })],
  "multiple-hunt": ["G3", s("multiple", { kind: "nth" })],
  "factor-pair-rectangles": ["G3", s("factor", { kind: "rect" })],
  "factor-pair-sweep": ["G3", s("factor", { kind: "missing" })],
  "factor-or-multiple-sorter": ["G3", s("factor", { kind: "sort" })],
  "which-word-fits": ["G3", s("factor", { kind: "word" })],
  // Grade 4
  "factor-rainbow": ["G4", s("factor", { kind: "catch" })],
  "multiple-hopper": ["G4", s("multiple", { kind: "hop" })],
  "common-factor-venn-sort": ["G4", s("factor", { kind: "common" })],
  "shared-factor-match": ["G4", s("factor", { kind: "common" })],
  "syllabus-g4-decides-prime-or-composite-to-100": ["G4", s("prime", { kind: "sort" })],
  "sieve-sweep": ["G4", s("prime", { kind: "catch" })],
  "syllabus-g4-uses-divisibility-rules-2-5-10": ["G4", s("divis", { kind: "sort", rules: BASIC })],
  "divisible-sort-chutes": ["G4", s("divis", { kind: "catch", rules: BASIC })],
  "square-and-cube-builder": ["G4", s("power", { kind: "calc", p: "both" })],
  "square-number-spotter": ["G4", s("power", { kind: "spot", p: 2 })],
  "cube-stack-counter": ["G4", s("power", { kind: "calc", p: 3 })],
  "power-notation-match": ["G4", s("power", { kind: "notation" })],
  "common-multiple-hopper": ["G4", s("gcdlcm", { kind: "meet" })],
  "shared-multiple-grid": ["G4", s("gcdlcm", { kind: "lcm" })],
  // Grade 5
  "syllabus-g5-finds-factors-common-multiples": ["G5", s("factor", { kind: "common" })],
  "prime-sieve-race": ["G5", s("prime", { kind: "catch" })],
  "prime-or-composite-sorter": ["G5", s("prime", { kind: "sort" })],
  "factor-tree-builder": ["G5", s("primeFactor", { kind: "tree" })],
  "prime-factor-fingerprint": ["G5", s("primeFactor", { kind: "write" })],
  "tile-the-floor-hcf": ["G5", s("gcdlcm", { kind: "tiles" })],
  "coprime-matchmaker": ["G5", s("gcdlcm", { kind: "coprime" })],
  "hcf-lcm-word-puzzles": ["G5", s("gcdlcm", { kind: "meet" })],
  "lcm-lights-flash": ["G5", s("gcdlcm", { kind: "lcm" })],
  "syllabus-g5-knows-divisibility-tests": ["G5", s("divis", { kind: "sort", rules: TESTS })],
  "divisible-or-not-sorter": ["G5", s("divis", { kind: "catch", rules: TESTS })],
  "explore-divisible-by-8-and-11": ["G5", s("divis", { kind: "pick", rules: [8, 11] })],
  "divisibility-detective": ["G5", s("divis", { kind: "detect", rules: TESTS })],
  "square-cube-staircase": ["G5", s("power", { kind: "calc", p: "both" })],
  "square-and-cube-flashmatch": ["G5", s("power", { kind: "notation" })],
  "triangular-number-stairs": ["G5", s("figurate", { kind: "next" })],
  "handshake-triangle-numbers": ["G5", s("figurate", { kind: "handshake" })],
  // Grade 6
  "square-garden": ["G6", s("root", { kind: "sq" })],
  "root-or-not-wall": ["G6", s("power", { kind: "spot", p: 2 })],
  "cube-stack-builder": ["G6", s("root", { kind: "cube" })],
  "root-match-up": ["G6", s("power", { kind: "spot", p: 3 })],
  "root-squeeze": ["G6", s("root", { kind: "est" })],
  "guess-and-square": ["G6", s("root", { kind: "trial" })],
  "factor-tree-forest": ["G6", s("primeFactor", { kind: "write" })],
  "prime-or-break": ["G6", s("primeFactor", { kind: "count" })],
  "overlap-circles-hcf": ["G6", s("gcdlcm", { kind: "hcf", primes: true })],
  "biggest-tile": ["G6", s("gcdlcm", { kind: "tiles" })],
  "gear-meet": ["G6", s("gcdlcm", { kind: "meet" })],
  "overlap-circles-lcm": ["G6", s("gcdlcm", { kind: "lcm", primes: true })],
  "root-by-factors": ["G6", s("root", { kind: "factors" })],
  "perfect-power-test": ["G6", s("power", { kind: "spot", p: "both" })],
  "euclid-rectangles": ["G6", s("gcdlcm", { kind: "euclid" })],
  "factor-count-predictor": ["G6", s("primeFactor", { kind: "nFactors" })],
  "clock-remainders": ["G6", s("remainder", { kind: "weekday" })],
  "sieve-and-pattern-hunt": ["G6", s("figurate", { kind: "which" })],
  "nines-check-clock": ["G6", s("remainder", { kind: "nines" })],
};

const stripBom = (text) => (text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
const readJson = (p) => JSON.parse(stripBom(fs.readFileSync(p, "utf8")));
const writeJson = (p, v) => fs.writeFileSync(p, `${JSON.stringify(v, null, 2)}\n`);

/** `{ world: "nt", family: "pairs" }` as one line of TypeScript. */
const literal = (v) => {
  if (Array.isArray(v)) return `[${v.map(literal).join(", ")}]`;
  if (v !== null && typeof v === "object") return `{ ${Object.entries(v).map(([k, x]) => `${k}: ${literal(x)}`).join(", ")} }`;
  return JSON.stringify(v);
};

const indexTs = (land, spec) => `import { defineWorldGame } from "../../../../shared/world-games/primoria.js";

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
const HELPERS = []; // old per-activity helpers, replaced by the generators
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
