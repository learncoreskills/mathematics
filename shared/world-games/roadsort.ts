import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Cove Road Depot (straight and curved lines, Corner Cove): drawn pieces of road and rope go into crates.
// Tier 1: flat and upright straight pieces, big curves. Tier 2: leaning straight pieces and gentle curves.
// Tier 3: a third crate for pieces that have a straight part AND a curved part.
// The road or rope look, the turn and the order never tell the answer: only the line itself does.

export type RoadForm = "flat" | "up" | "lean" | "gentle" | "bend" | "arch" | "wave" | "hook" | "cane" | "turnoff";
export type RoadBin = "straight" | "curved" | "both";
export type RoadSlip = "straight" | "lean" | "curved" | "gentle" | "part" | "whole";

export interface RoadPiece {
  id: string;
  form: RoadForm;
  stuff: "road" | "rope";
  /** The line, drawn in a 100 by 100 box, then turned by `turn` degrees about the middle. */
  path: string;
  turn: number;
}

export const ROAD_BINS: Record<RoadForm, RoadBin> = {
  flat: "straight",
  up: "straight",
  lean: "straight",
  gentle: "curved",
  bend: "curved",
  arch: "curved",
  wave: "curved",
  hook: "both",
  cane: "both",
  turnoff: "both",
};

const CURVES: Record<Exclude<RoadForm, "flat" | "up" | "lean">, string> = {
  // Curves are circle arcs only, so they bend evenly from end to end and never look partly straight.
  gentle: "M 12 60 A 46 46 0 0 1 88 60",
  bend: "M 20 30 A 50 50 0 0 1 70 80",
  arch: "M 20 64 A 30 30 0 0 1 80 64",
  wave: "M 10 50 A 20 20 0 0 1 50 50 A 20 20 0 0 0 90 50",
  // Two-part pieces: a long straight stretch (about 40 of the 100), then a tight arc.
  hook: "M 12 30 H 55 A 21 21 0 0 1 55 72",
  cane: "M 28 84 V 40 A 21 21 0 0 1 70 40",
  turnoff: "M 10 68 H 52 A 28 28 0 0 0 80 40",
};

const QUARTERS = [0, 90, 180, 270];
const LEANS = [30, 45, 60, 120, 135, 150];

function piece(rng: Rng, form: RoadForm, i: number): RoadPiece {
  const stuff = pick(rng, ["road", "rope"] as const);
  const half = ri(rng, 30, 40);
  const line = `M ${50 - half} 50 H ${50 + half}`;
  const id = `p${i}`;
  if (form === "flat") return { id, form, stuff, path: line, turn: 0 };
  if (form === "up") return { id, form, stuff, path: line, turn: 90 };
  if (form === "lean") return { id, form, stuff, path: line, turn: pick(rng, LEANS) };
  return { id, form, stuff, path: CURVES[form], turn: pick(rng, QUARTERS) };
}

function forms(rng: Rng, tier: number): RoadForm[] {
  if (tier === 0) {
    const straight = ri(rng, 1, 3);
    return Array.from({ length: 4 }, (_, i) => (i < straight ? pick(rng, ["flat", "up"] as const) : pick(rng, ["bend", "arch", "wave"] as const)));
  }
  if (tier === 1) {
    const any = ["flat", "up", "lean", "gentle", "bend", "arch", "wave"] as const;
    return ["lean", "gentle", pick(rng, any), pick(rng, any), pick(rng, any)];
  }
  const any = ["flat", "lean", "gentle", "arch", "wave", "hook", "cane", "turnoff"] as const;
  return ["lean", pick(rng, ["gentle", "arch", "wave"] as const), pick(rng, ["hook", "cane", "turnoff"] as const), pick(rng, any), pick(rng, any)];
}

/** The slip a piece makes when it is put in `chosen`, or undefined when that crate is right. */
export function roadSlip(form: RoadForm, chosen: RoadBin): RoadSlip | undefined {
  const truth = ROAD_BINS[form];
  if (chosen === truth) return undefined;
  if (truth === "both") return "part";
  if (chosen === "both") return "whole";
  if (truth === "straight") return form === "lean" ? "lean" : "straight";
  return form === "gentle" ? "gentle" : "curved";
}

/** What the depot sends: "right", or the slip of the first piece (in bench order) in a wrong crate. */
export function judgeRoads(pieces: RoadPiece[], placed: Partial<Record<string, RoadBin>>): string {
  for (const p of pieces) {
    const chosen = placed[p.id];
    if (chosen === undefined) return "missing";
    const slip = roadSlip(p.form, chosen);
    if (slip !== undefined) return slip;
  }
  return "right";
}

export function roadSort(rng: Rng, l: Level): Ask {
  const tier = byTier(l.tier, 0, 1, 2);
  const bins: RoadBin[] = tier === 2 ? ["straight", "curved", "both"] : ["straight", "curved"];
  const pieces = shuffle(rng, forms(rng, tier)).map((form, i) => piece(rng, form, i));
  const slips: RoadSlip[] = [];
  for (const p of pieces)
    for (const bin of bins) {
      const slip = roadSlip(p.form, bin);
      if (slip !== undefined && !slips.includes(slip)) slips.push(slip);
    }
  const misconception: Record<string, string> = {};
  for (const slip of slips) misconception[slip] = slip;
  return {
    game: "roadsort",
    payload: {
      pieces,
      bins,
      words: {
        road: "§rd.road",
        rope: "§rd.rope",
        bench: "§rd.bench",
        straight: "§rd.bin.straight",
        curved: "§rd.bin.curved",
        both: "§rd.bin.both",
        back: "§rd.back",
        empty: "§rd.empty",
      },
    },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§rd.said.${id}` })),
    prompt: tier === 2 ? "roadsort.both" : "roadsort",
    vars: {},
    title: "geo.roadsort",
    misconception,
  };
}
