import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Harbour gate sorter (size words): the child tries each parcel at a gate and sorts it with a size word.
// The gate's shape says which measure matters.
// Tier 1: a square hole; parcels are clearly smaller or bigger both ways (small / big).
// Tier 2: a bridge (only height counts: short / tall) or a wagon bed with flat parcels (only length counts:
//         short / long). The other measure varies freely, so a big-looking parcel may go through.
// Tier 3: the wagon again, but parcels may arrive standing up: the child turns them to lie flat, because a parcel's
//         length is its longest side however it arrives (short enough / too long).

export type GateKind = "hole" | "bridge" | "wagon" | "flat";

/** The opening; a missing limit does not count (a bridge has no width limit, a wagon no height limit). */
export interface Gate {
  kind: GateKind;
  w?: number;
  h?: number;
}

export interface Parcel {
  id: string;
  w: number;
  h: number;
}

export const BINS = ["small", "big"] as const;
export type Bin = (typeof BINS)[number];

/** Whether the parcel, as it is drawn, goes through. */
export const fitsAsIs = (gate: Gate, w: number, h: number): boolean => (gate.w === undefined || w <= gate.w) && (gate.h === undefined || h <= gate.h);

/** Whether a parcel belongs in the first chute: in tier 3 it is judged lying flat, on its longest side. */
export const goesThrough = (gate: Gate, p: { w: number; h: number }): boolean => (gate.kind === "flat" ? fitsAsIs(gate, Math.max(p.w, p.h), Math.min(p.w, p.h)) : fitsAsIs(gate, p.w, p.h));

export const binOf = (gate: Gate, p: { w: number; h: number }): Bin => (goesThrough(gate, p) ? "small" : "big");

type Size = [w: number, h: number];

function holeRound(rng: Rng): { gate: Gate; sizes: Size[] } {
  const side = ri(rng, 76, 88);
  const small = (): Size => [ri(rng, Math.round(side * 0.4), side - 20), ri(rng, Math.round(side * 0.4), side - 20)];
  const big = (): Size => [ri(rng, side + 24, side + 60), ri(rng, side + 24, side + 60)];
  const smalls = pick(rng, [1, 2, 3]);
  return { gate: { kind: "hole", w: side, h: side }, sizes: [...Array.from({ length: smalls }, small), ...Array.from({ length: 4 - smalls }, big)] };
}

/** One limited measure. The first parcel of each group is a trap: it "looks" like the other group. */
function oneLimitRound(rng: Rng): { gate: Gate; sizes: Size[] } {
  const under = pick(rng, [2, 3]);
  if (pick(rng, [true, false])) {
    const limit = ri(rng, 72, 84);
    const sizes: Size[] = [
      [ri(rng, 110, 140), ri(rng, 40, limit - 18)],
      [ri(rng, 24, 36), ri(rng, limit + 24, 146)],
    ];
    for (let i = 1; i < under; i++) sizes.push([ri(rng, 26, 120), ri(rng, 30, limit - 18)]);
    for (let i = 1; i < 5 - under; i++) sizes.push([ri(rng, 26, 120), ri(rng, limit + 22, 146)]);
    return { gate: { kind: "bridge", h: limit }, sizes };
  }
  const limit = ri(rng, 92, 108);
  /** A parcel lying flat: always clearly longer than it is high. */
  const flat = (w: number, most = 90): Size => [w, ri(rng, 20, Math.min(most, w - 14))];
  const thick = ri(rng, 70, limit - 22);
  const sizes: Size[] = [
    [thick, ri(rng, 50, thick - 14)],
    [ri(rng, limit + 30, 172), ri(rng, 20, 24)],
  ];
  for (let i = 1; i < under; i++) sizes.push(flat(ri(rng, 40, limit - 22)));
  for (let i = 1; i < 5 - under; i++) sizes.push(flat(ri(rng, limit + 30, 172)));
  return { gate: { kind: "wagon", w: limit }, sizes };
}

function flatRound(rng: Rng): { gate: Gate; sizes: Size[] } {
  const limit = ri(rng, 92, 108);
  const short = (standing: boolean): Size => {
    const long = ri(rng, 48, limit - 22);
    const thin = ri(rng, 22, long - 14);
    return standing ? [thin, long] : [long, thin];
  };
  // Standing up, a long parcel is narrow enough to sit between the wagon's ends.
  const long = (standing: boolean): Size => {
    const length = ri(rng, limit + 30, 150);
    const thin = ri(rng, 22, 56);
    return standing ? [thin, length] : [length, thin];
  };
  const extra = pick(rng, [() => long(true), () => short(true), () => short(false)]);
  return { gate: { kind: "flat", w: limit }, sizes: [long(true), long(true), long(false), short(true), short(false), extra()] };
}

export function gateRound(rng: Rng, tier: number): { gate: Gate; parcels: Parcel[] } {
  const round = tier <= 1 ? holeRound(rng) : tier === 2 ? oneLimitRound(rng) : flatRound(rng);
  return { gate: round.gate, parcels: shuffle(rng, round.sizes).map(([w, h], i) => ({ id: `p${i + 1}`, w, h })) };
}

/** Bin words for each gate: [first chute, second chute]. */
export const BIN_WORDS: Record<GateKind, readonly [string, string]> = {
  hole: ["small", "big"],
  bridge: ["short", "tall"],
  wagon: ["short", "long"],
  flat: ["shortenough", "toolong"],
};

const answerOf = (parcels: Parcel[], bins: Bin[]): string => parcels.map((p, i) => `${p.id}=${bins[i]!}`).join(",");

/** Every way of putting `n` parcels in the two chutes. */
const spreads = (n: number): Bin[][] => (n === 0 ? [[]] : spreads(n - 1).flatMap((head) => BINS.map((b) => [...head, b])));

/** The mistake behind a wrong sort, so the reason can name it. */
export function slipOf(gate: Gate, parcels: Parcel[], given: Bin[]): string {
  const right = parcels.map((p) => binOf(gate, p));
  const wrong = parcels.filter((_, i) => given[i] !== right[i]);
  if (wrong.length === parcels.length) return "gate-swapped";
  // Every missed parcel is a long one that was judged standing up.
  if (gate.kind === "flat" && wrong.every((p) => !goesThrough(gate, p) && fitsAsIs(gate, p.w, p.h))) return "gate-stand";
  return `gate-${gate.kind}`;
}

export function gateSorter(rng: Rng, l: Level): Ask {
  const { gate, parcels } = gateRound(rng, l.tier);
  const right = parcels.map((p) => binOf(gate, p));
  const correctId = answerOf(parcels, right);
  const options = [{ id: correctId, label: correctId }];
  const misconception: Record<string, string> = {};
  for (const given of spreads(parcels.length)) {
    const id = answerOf(parcels, given);
    if (id === correctId) continue;
    options.push({ id, label: id });
    misconception[id] = slipOf(gate, parcels, given);
  }
  const [under, over] = BIN_WORDS[gate.kind];
  return {
    game: "gatesorter",
    payload: {
      gate,
      parcels,
      bins: [
        { id: "small", label: `§gs.bin.${under}` },
        { id: "big", label: `§gs.bin.${over}` },
      ],
      words: {
        gate: `§gs.gate.${gate.kind}`,
        parcel: "§gs.parcel",
        queue: "§gs.queue",
        try: "§gs.try",
        turn: "§gs.turn",
        send: "§gs.send",
        back: "§gs.back",
        passes: "§gs.passes",
        bumps: "§gs.bumps",
      },
    },
    correctId,
    options,
    prompt: `gate.${gate.kind}`,
    vars: {},
    title: "mea.gatesorter",
    misconception,
  };
}
