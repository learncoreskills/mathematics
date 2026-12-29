import { createRng } from "@learncoreskills/activity-kit";

import type { Ask } from "./common.js";
import { rollNumeria, type NsSpec } from "./numeria.js";
import { rollOperon, type OpSpec } from "./operon.js";
import { LANDS, type Land } from "./skins.js";

// 093 T014: the real world generators as headless simulator slices. Structural types only (no import of the
// simulator), so this file stays inside the subject; `scripts/sim/simulate.mjs` hands the result to learner-sim.

export interface HeadlessItem {
  id: string;
  skillId: string;
  tier: number;
  options: string[];
  correctId: string;
  misconceptions?: Record<string, string>;
  key: string;
}

export interface HeadlessSkill {
  id: string;
  prereqs: string[];
  tiers: number;
  generate(tier: number, seed: number): HeadlessItem;
}

export interface HeadlessSlice {
  id: string;
  competencyId: string;
  grade: number;
  skills: HeadlessSkill[];
}

/** One simulator skill: a generator family plus its prerequisites. */
interface SkillDef<S> {
  id: string;
  spec: S;
  prereqs: string[];
}

const op = (kind: string, family: string, extra: Record<string, unknown> = {}): OpSpec =>
  ({ world: "op", family, kind, ...extra }) as unknown as OpSpec;

/** Pilot world: Operon's number work in column form, from facts to borrowing across zeros. */
const OPERON: SkillDef<OpSpec>[] = [
  { id: "fact-add", spec: op("type", "fact", { op: "add" }), prereqs: [] },
  { id: "col-add", spec: op("add", "column"), prereqs: ["fact-add"] },
  { id: "col-carry", spec: op("carry", "column"), prereqs: ["col-add"] },
  { id: "col-sub", spec: op("sub", "column"), prereqs: ["col-add"] },
  { id: "col-zeros", spec: op("zeros", "column"), prereqs: ["col-sub"] },
];

/** Numeria's number sense: neighbours and counting patterns, then place value, comparing and ordering. */
const NUMERIA: SkillDef<NsSpec>[] = [
  { id: "neighbour", spec: { world: "ns", family: "neighbour", deltas: [1, -1, 10, -10] }, prereqs: [] },
  { id: "skip-count", spec: { world: "ns", family: "next", steps: [2, 5, 10] }, prereqs: ["neighbour"] },
  { id: "place", spec: { world: "ns", family: "place" }, prereqs: [] },
  { id: "compare", spec: { world: "ns", family: "sign" }, prereqs: ["place"] },
  { id: "order", spec: { world: "ns", family: "order", kind: "int" }, prereqs: ["compare"] },
];

/** What a child chooses between: a keypad question offers its decoys as the choices a child could type. */
export function itemOf(skillId: string, tier: number, seed: number, ask: Ask): HeadlessItem {
  return {
    id: `${skillId}-${tier}-${seed}`,
    skillId,
    tier,
    // An ordering question's shuffled decoy can equal the answer.
    options: [...new Set(ask.options.map((o) => o.id))],
    correctId: ask.correctId,
    ...(ask.misconception !== undefined && { misconceptions: ask.misconception }),
    key: `${ask.prompt}|${JSON.stringify(ask.payload)}`,
  };
}

function build<S>(world: string, land: Land, defs: SkillDef<S>[], roll: (spec: S, rng: () => number, l: { lv: number; tier: number }) => Ask): HeadlessSlice {
  const lv = LANDS.indexOf(land);
  return {
    id: `${world}:${land}`,
    competencyId: world,
    grade: Math.max(1, lv),
    skills: defs.map((d) => ({
      id: d.id,
      prereqs: d.prereqs,
      tiers: 3,
      generate: (tier, seed) => itemOf(d.id, tier, seed, roll(d.spec, createRng(seed), { lv, tier })),
    })),
  };
}

export const SLICE_WORLDS: Record<string, (land: Land) => HeadlessSlice> = {
  op: (land) => build("op", land, OPERON, rollOperon),
  ns: (land) => build("ns", land, NUMERIA, rollNumeria),
};

/** `operon:G3` -> the slice of that world at that grade; throws a helpful error for an unknown id. */
export function headlessSlice(id: string): HeadlessSlice {
  const [worldIn, land] = id.split(":");
  const world = worldIn === "operon" ? "op" : worldIn;
  const make = SLICE_WORLDS[world ?? ""];
  if (make === undefined) throw new Error(`unknown slice world "${world}"; known: ${Object.keys(SLICE_WORLDS).join(", ")}`);
  if (!LANDS.includes(land as Land)) throw new Error(`unknown grade "${land}"; known: ${LANDS.join(", ")}`);
  return make(land as Land);
}
