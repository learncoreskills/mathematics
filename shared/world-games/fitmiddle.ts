import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Fit in the Middle (order 3 to 5 objects and find the one in the middle, Metrovia K). A line on the quay goes in order
// by length, by how much it holds or by weight, from small to big or from big to small. The child fills the gap(s).
// Tier 1: three places, both ends standing; one of three loose things fits between them. Length or capacity, big steps.
// Tier 2: five places, only the middle one empty; a thing can lie between the two ends and still not fit between the
// two neighbours. Weight joins, differences are smaller.
// Tier 3: five places, only the ends standing; order three of five loose things, two of which do not belong.
// Misfits fall below the gap as often as above it (tier 3: at least one below), so no size rank is always right.

export type FitAttr = "length" | "capacity" | "weight";

export interface FitPiece {
  id: string;
  /** How long, how much it holds or how heavy: 1 (least) to LEVELS. */
  v: number;
}

export const LEVELS = 16;
/** The least difference between two things of one puzzle: one step is too hard to see at this age. */
const STEP = 2;

/** `count` values from 1 to `top`, at least STEP apart, from small to big. */
function spaced(rng: Rng, count: number, top: number): number[] {
  const room = top - (STEP - 1) * (count - 1);
  const all = Array.from({ length: room }, (_, i) => i + 1);
  return shuffle(rng, all)
    .slice(0, count)
    .sort((a, b) => a - b)
    .map((v, i) => v + i * (STEP - 1));
}

/** The line from small to big (null = a gap) and the loose values, the fitting ones first. */
function lineFor(rng: Rng, tier: number): { line: (number | null)[]; fit: number[]; misfit: number[] } {
  // The values are rolled before `below`: the first draws of small seeds are alike, and would always pick one side.
  const s = tier <= 1 ? spaced(rng, 5, 10) : spaced(rng, 7, LEVELS);
  // How many of the two misfits are on the small side. With one gap: about half the time one on each side (the answer is
  // the middle-sized choice), else both small or both big. With three gaps: always at least one small one, so "take the
  // three smallest" never wins. The bands differ by tier so that the first puzzles of the tiers show different patterns.
  const roll = ri(rng, 0, 19);
  const below =
    tier >= 3 ? (roll < 10 ? 1 : 2) : tier === 2 ? (roll < 5 ? 0 : roll < 8 ? 1 : roll < 14 ? 2 : 1) : roll < 5 ? 0 : roll < 15 ? 1 : 2;
  if (tier <= 1) {
    const [lo, mid, hi] = s.slice(below, below + 3) as [number, number, number];
    return { line: [lo, null, hi], fit: [mid], misfit: [...s.slice(0, below), ...s.slice(below + 3)] };
  }
  const inner = s.slice(below, below + 5) as [number, number, number, number, number];
  const outer = [...s.slice(0, below), ...s.slice(below + 5)];
  if (tier >= 3) return { line: [inner[0], null, null, null, inner[4]], fit: inner.slice(1, 4), misfit: outer };
  // Tier 2: the two neighbours are the closest values on each side, so nothing else fits between them; a misfit may
  // still lie between an end and its neighbour.
  const smallSide = s.slice(0, below + 2);
  const bigSide = s.slice(below + 3);
  const left = smallSide.pop()!;
  const right = bigSide.shift()!;
  const first = pick(rng, smallSide);
  const last = pick(rng, bigSide);
  return {
    line: [first, left, null, right, last],
    fit: [s[below + 2]!],
    misfit: [...smallSide.filter((v) => v !== first), ...bigSide.filter((v) => v !== last)],
  };
}

const THING: Record<FitAttr, string> = { length: "pole", capacity: "bucket", weight: "sack" };
/** The slip names for a thing that is under or over its place. */
export const SLIPS: Record<FitAttr, [string, string]> = { length: ["short", "long"], capacity: ["little", "much"], weight: ["light", "heavy"] };

/** Every way to fill `n` gaps with different loose things. */
const fills = (ids: string[], n: number): string[][] =>
  n === 0 ? [[]] : ids.flatMap((id) => fills(ids.filter((x) => x !== id), n - 1).map((rest) => [id, ...rest]));

export function fitMiddle(rng: Rng, l: Level): Ask {
  // The order of each list makes the first puzzles of the three tiers show all three attributes.
  const attr = pick<FitAttr>(rng, byTier<FitAttr[]>(l.tier, ["capacity", "length"], ["length", "capacity", "weight"], ["weight", "length", "capacity"]));
  const { line, fit, misfit } = lineFor(rng, l.tier);
  const falling = ri(rng, 0, 1) === 1;
  const loose = shuffle(rng, [...fit, ...misfit]);
  const pieces: FitPiece[] = loose.map((v, i) => ({ id: `p${i + 1}`, v }));
  const shown = falling ? [...line].reverse() : line;
  // 0 is a gap: the scene's data holds no empty values.
  const places = shown.map((v) => v ?? 0);
  const need = falling ? [...fit].sort((a, b) => b - a) : [...fit].sort((a, b) => a - b);
  const correctId = need.map((v) => pieces.find((p) => p.v === v)!.id).join(",");

  const name = `§fm.${THING[attr]}`;
  const value = new Map(pieces.map((p) => [p.id, p.v]));
  const [lo, hi] = [Math.min(...fit), Math.max(...fit)];
  const options: { id: string; label: string }[] = [];
  const misconception: Record<string, string> = {};
  for (const got of fills(pieces.map((p) => p.id), fit.length)) {
    const id = got.join(",");
    options.push({ id, label: got.map((g) => `${name} ${g.slice(1)}`).join(" + ") });
    if (id === correctId) continue;
    const out = got.map((g) => value.get(g)!).find((v) => !fit.includes(v));
    misconception[id] = out === undefined ? "order" : SLIPS[attr][out < lo ? 0 : out > hi ? 1 : 0];
  }

  const many = fit.length > 1;
  return {
    game: "fitmiddle",
    payload: {
      attr,
      places,
      pieces,
      words: {
        item: name,
        size: `§fm.size.${attr}`,
        line: "§fm.line",
        loose: "§fm.loose",
        gap: "§fm.gap",
        back: "§fm.back",
        put: "§fm.put",
      },
    },
    correctId,
    options,
    prompt: `fitmiddle.${attr}.${many ? "three" : "one"}`,
    vars: {},
    title: "mea.fitmiddle",
    misconception,
  };
}
