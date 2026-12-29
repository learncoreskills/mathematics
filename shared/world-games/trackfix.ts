import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";

// Track Repair (order 0-10 and find the gap, Counting Creek): the creek mixed up a number track. The child swaps tiles
// until the track counts up, and gives the number of the one tile that floated away. Tier 1: 5 places within 0-6, two
// neighbours swapped, tiles carry dots. Tier 2: 7 places within 0-10, two tiles far apart swapped, numerals only.
// Tier 3: 8 places within 0-10, two swaps. The lost number is never first or last, so the track has one reading.

export const TRACK_MAX = 10;
/** The place of the lost tile in `tiles`. */
export const HOLE = -1;

export type TrackVerdict = "fixed" | "mixed" | "backward" | "twice" | "skip";
const SLIPS: TrackVerdict[] = ["mixed", "backward", "twice", "skip"];

/** Judges the track as the child left it (`HOLE` marks the lost tile) together with the number given for the hole. */
export function judgeTrack(tiles: readonly number[], given: number): TrackVerdict {
  const shown = tiles.filter((t) => t !== HOLE);
  const steps = shown.slice(1).map((t, i) => t - shown[i]!);
  if (steps.every((s) => s < 0)) return "backward";
  if (steps.some((s) => s < 0)) return "mixed";
  if (shown.includes(given)) return "twice";
  const full = tiles.map((t) => (t === HOLE ? given : t));
  return full.every((t, i) => t === full[0]! + i) ? "fixed" : "skip";
}

// Drawn from 0..999 and folded, so that neighbouring seeds (whose first draws are close) give different tracks.
const from = (rng: Rng, lo: number, hi: number): number => lo + (ri(rng, 0, 999) % (hi - lo + 1));

const SHAPE = [
  { places: 5, lastStart: 2 },
  { places: 7, lastStart: 4 },
  { places: 8, lastStart: 3 },
] as const;

export function trackFix(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const { places, lastStart } = SHAPE[tier - 1]!;
  const start = from(rng, 0, lastStart);
  const hole = from(rng, 1, places - 2);
  const tiles = Array.from({ length: places }, (_, i) => (i === hole ? HOLE : start + i));
  const free = tiles.flatMap((t, i) => (t === HOLE ? [] : [i]));

  const swaps: [number, number][] = [];
  if (tier === 3) {
    const [a, b, c, d] = shuffle(rng, free) as [number, number, number, number];
    // At least one of the two swaps is between tiles that are not neighbours.
    if (Math.abs(a - b) === 1 && Math.abs(c - d) === 1) swaps.push([a, c], [b, d]);
    else swaps.push([a, b], [c, d]);
  } else {
    const pairs = free.flatMap((i) => free.filter((j) => j > i && (tier === 1 ? j - i === 1 : j - i >= 2)).map((j): [number, number] => [i, j]));
    swaps.push(pairs[from(rng, 0, pairs.length - 1)]!);
  }
  for (const [i, j] of swaps) [tiles[i], tiles[j]] = [tiles[j]!, tiles[i]!];

  const verdicts: TrackVerdict[] = ["fixed", ...SLIPS];
  return {
    game: "trackfix",
    payload: {
      tiles,
      dots: tier === 1,
      max: TRACK_MAX,
      words: {
        track: "§trackfix.track",
        tile: "§trackfix.tile",
        hole: "§trackfix.hole",
        pad: "§trackfix.pad",
        number: "§trackfix.number",
        picked: "§trackfix.picked",
        swapped: "§trackfix.swapped",
      },
    },
    correctId: "fixed",
    options: verdicts.map((v) => ({ id: v, label: `§trackfix.v.${v}` })),
    prompt: "trackfix.fix",
    vars: {},
    title: "ns.trackfix",
    misconception: Object.fromEntries(SLIPS.map((v) => [v, v])),
  };
}
