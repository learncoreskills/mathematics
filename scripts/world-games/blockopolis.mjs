// Converts the Place Value (Blockopolis) activities to generated world mini-games.
// Run from subjects/mathematics:  node scripts/world-games/blockopolis.mjs [--dry]
// Per activity: the old folder is copied to ../../scratch-backup-world-activities/<id> (once), then index.ts becomes a
// `defineWorldGame` call, bank.json is removed, strings keep only the label, activity.json gets a new major version.
/* global process, console */
import fs from "node:fs";
import path from "node:path";

import { activityDir } from "../activityDirs.ts";

const dry = process.argv.includes("--dry");
const BACKUP = path.resolve("..", "..", "scratch-backup-world-activities");
const WORLD_NAME = "Blockopolis";

const s = (family, extra = {}) => ({ world: "pv", family, ...extra });
const KP = [10, 100, 1000];

// activity id -> [land, spec]
const TABLE = {
  // Kindergarten
  "preschool-ten-frame": ["K", s("frame", { kind: "read" })],
  "fill-the-frame": ["K", s("frame", { kind: "more" })],
  "which-frame-is-right": ["K", s("frame", { kind: "read" })],
  "hide-the-counters": ["K", s("frame", { kind: "hidden" })],
  // Grade 1
  "bundle-the-sticks": ["G1", s("bundle")],
  "ten-frame-trade-up": ["G1", s("tradeUp")],
  "tens-hundred-square-jump": ["G1", s("step", { units: [10], ui: "hop" })],
  "ten-rod-shop": ["G1", s("build", { tensOnly: true })],
  "preschool-teen-numbers": ["G1", s("teen")],
  "teen-towers": ["G1", s("teen")],
  "build-it-with-blocks": ["G1", s("build")],
  "read-the-blocks": ["G1", s("blocks")],
  "place-value-mat-flip": ["G1", s("compose")],
  "digit-value-detective": ["G1", s("digit", { ask: "value" })],
  "swap-the-digits": ["G1", s("swap", { kind: "duel" })],
  // Grade 2
  "syllabus-g2-partitions-three-digit-numbers": ["G2", s("partition", { kind: "std" })],
  "block-builder-trade-mat": ["G2", s("build")],
  "bundle-the-hundred": ["G2", s("bundle")],
  "syllabus-g2-digit-value-in-three-digit-number": ["G2", s("digit", { ask: "value" })],
  "place-value-mystery-number": ["G2", s("compose")],
  "digit-spotlight": ["G2", s("digit", { ask: "digit" })],
  "zero-keeper-game": ["G2", s("compose", { zeros: true })],
  "swap-the-zero": ["G2", s("swap", { kind: "pick", zero: true })],
  "syllabus-g2-partitions-in-non-standard-ways": ["G2", s("partition", { kind: "tens" })],
  "regroup-shuffle": ["G2", s("tradeUp")],
  "many-ways-to-build": ["G2", s("partition", { kind: "ways" })],
  "partition-swap-puzzle": ["G2", s("partition", { kind: "tens" })],
  "syllabus-g2-adds-subtracts-10-or-100": ["G2", s("step", { units: [10, 100] })],
  "ten-more-ten-less-lift": ["G2", s("step", { units: [10], ui: "pick" })],
  "hundred-chart-ten-moves": ["G2", s("step", { units: [10], ui: "hop" })],
  "syllabus-g2-adds-subtracts-100": ["G2", s("step", { units: [100] })],
  "hundred-tower-builder": ["G2", s("step", { units: [100], ui: "hop" })],
  "odometer-100-more": ["G2", s("step", { units: [100], ui: "digit" })],
  // Grade 3
  "syllabus-g3-digit-value-and-partitioning-4-digit": ["G3", s("digit", { ask: "value" })],
  "digit-worth-cards": ["G3", s("digit", { ask: "place" })],
  "digit-spotlight-4-digit": ["G3", s("digit", { ask: "digit" })],
  "partition-puzzle": ["G3", s("partition", { kind: "std" })],
  "zero-placeholder-spot": ["G3", s("zeroPlace")],
  "syllabus-g3-adds-subtracts-1-10-100-1000": ["G3", s("step", { units: [1, 10, 100, 1000] })],
  "odometer-roll": ["G3", s("step", { units: [1, 10, 100, 1000], ui: "pick" })],
  "which-digit-changes-4-digit": ["G3", s("step", { units: [1, 10, 100, 1000], ui: "digit" })],
  "number-hop": ["G3", s("step", { units: KP, ui: "hop" })],
  "syllabus-g3-rounds-to-nearest-10": ["G3", s("round", { to: 10 })],
  "round-to-ten-hill": ["G3", s("round", { to: 10, kind: "look" })],
  "nearest-ten-sort": ["G3", s("round", { to: 10, kind: "sort" })],
  "syllabus-g3-rounds-to-nearest-100": ["G3", s("round", { to: 100 })],
  "which-hundred-snap": ["G3", s("round", { to: 100, kind: "sort" })],
  "round-it-right": ["G3", s("round", { to: 100, kind: "look" })],
  "syllabus-g3-multiplies-by-10-100-mentally": ["G3", s("shift", { ops: ["mul"], factors: [10, 100] })],
  "digit-slide": ["G3", s("shift", { ops: ["mul"], factors: [10, 100], ui: "pick" })],
  "where-did-the-zero-go": ["G3", s("shift", { ops: ["mul"], factors: [10, 100], ui: "undo" })],
  "thousand-block-stack": ["G3", s("blocks", { zeros: true })],
  "four-digit-place-peek": ["G3", s("compose", { zeros: true })],
  // Grade 4
  "syllabus-g4-extends-place-value-to-millions": ["G4", s("digit", { ask: "value" })],
  "digit-value-sort": ["G4", s("digit", { ask: "place" })],
  "expanded-form-builder": ["G4", s("expanded", { dir: "type" })],
  "ten-times-ladder": ["G4", s("tenTimes")],
  "syllabus-g5-extends-place-value-right-of-decimal": ["G4", s("decimal", { ask: "value", upto: 2 })],
  "decimal-place-value-hundredths": ["G4", s("decimal", { ask: "place", upto: 2 })],
  "hundredths-magnifier": ["G4", s("decimal", { ask: "digit", upto: 2 })],
  "round-to-the-landmark": ["G4", s("round", { to: "any" })],
  "rounding-place-chooser": ["G4", s("round", { to: "any", kind: "look" })],
  "syllabus-g4-multiplies-divides-by-10-100-1000": ["G4", s("shift", { ops: ["mul", "div"], factors: KP })],
  "digit-slider-machine": ["G4", s("shift", { ops: ["mul", "div"], factors: KP, ui: "pick" })],
  "undo-the-shift": ["G4", s("shift", { ops: ["mul", "div"], factors: [10, 100], ui: "undo" })],
  "shift-or-zero-trap": ["G4", s("shift", { ops: ["mul"], factors: [10, 100], ui: "pick", decimals: true })],
  // Grade 5
  "powers-of-ten-slider": ["G5", s("shift", { ops: ["mul", "div"], factors: KP, pow: true, decimals: true })],
  "digit-shift-machine": ["G5", s("shift", { ops: ["mul", "div"], factors: KP, ui: "pick", decimals: true })],
  "scale-down-slider": ["G5", s("shift", { ops: ["mul"], factors: [0.1, 0.01], decimals: true })],
  "bigger-or-smaller-sorter": ["G5", s("shift", { ops: ["mul", "div"], factors: [0.1, 0.01], ui: "size" })],
  "ten-power-match": ["G5", s("powers", { kind: "write" })],
  "exponent-tower-tens": ["G5", s("powers", { kind: "read" })],
  "syllabus-g5-rounds-decimals-to-given-places": ["G5", s("roundDec")],
  "nearest-hundredth-hopper": ["G5", s("decLine", { step: 0.01 })],
  "round-to-fit-the-job": ["G5", s("precision")],
  "how-precise-is-enough": ["G5", s("precision")],
  "decimal-place-value-chart": ["G5", s("decimal", { ask: "place", upto: 3 })],
  "thousandths-magnifier": ["G5", s("decimal", { ask: "digit", upto: 3 })],
  "decimal-zoom-line": ["G5", s("decLine", { step: 0.1 })],
  "decimal-order-duel": ["G5", s("compare", { kind: "dec" })],
  // Grade 6
  "which-digits-count": ["G6", s("sigfig", { kind: "count" })],
  "digit-highlighter": ["G6", s("sigfig", { kind: "catch" })],
  "sf-snap": ["G6", s("sigfig", { kind: "round" })],
  "round-or-wrong": ["G6", s("sigfig", { kind: "round" })],
  "measure-to-sf": ["G6", s("precision")],
  "how-precise-headline": ["G6", s("precision")],
  "planet-scale-cards": ["G6", s("standard", { kind: "toStd", big: true })],
  "standard-or-not": ["G6", s("standard", { kind: "isStd" })],
  "biggest-by-exponent": ["G6", s("standard", { kind: "compare" })],
  "giant-showdown": ["G6", s("standard", { kind: "order" })],
  "place-value-ladder": ["G6", s("powers", { kind: "read", neg: true })],
  "exponent-match-up": ["G6", s("powers", { kind: "write", neg: true })],
  "powers-of-ten-zoom": ["G6", s("standard", { kind: "fromStd" })],
};

const stripBom = (text) => (text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
const readJson = (p) => JSON.parse(stripBom(fs.readFileSync(p, "utf8")));
const writeJson = (p, v) => fs.writeFileSync(p, `${JSON.stringify(v, null, 2)}\n`);

/** `{ world: "pv", family: "step", units: [10] }` as one line of TypeScript. */
const literal = (v) => {
  if (Array.isArray(v)) return `[${v.map(literal).join(", ")}]`;
  if (v !== null && typeof v === "object") return `{ ${Object.entries(v).map(([k, x]) => `${k}: ${literal(x)}`).join(", ")} }`;
  return JSON.stringify(v);
};

const indexTs = (land, spec) => `import { defineWorldGame } from "../../../../shared/world-games/blockopolis.js";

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
const HELPERS = ["sigfigs.ts", "standardForm.ts"]; // old per-activity helpers, replaced by the generators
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
