import { randInt, shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { Ask } from "./families.js";

export type FlipShape = "circle" | "bar" | "square";

export interface FlipPicture {
  shape: FlipShape;
  parts: number;
  /** Indices of the coloured parts. */
  on: number[];
  /** Boundaries (0..1) of a cut into parts of different sizes; absent when the parts are equal. */
  cuts?: number[];
}

export interface FlipPairPayload {
  pics: FlipPicture[];
  /** The fraction cards: each is the bottom number of a unit fraction. */
  cards: number[];
  /** Fraction cards written in words. */
  words: boolean;
}

const DENS = [2, 3, 4] as const;
const SHAPES = ["circle", "bar", "square"] as const;

const one = <T>(rng: Rng, items: readonly T[]): T => items[randInt(rng, 0, items.length - 1)]!;

/** One equal part out of `parts` is coloured: the picture of a unit fraction. */
export const isUnit = (p: FlipPicture): boolean => p.cuts === undefined && p.on.length === 1;

/** What a "match" / "no match" call on a picture and the card `1/d` is worth: "right", or the slip it shows. */
export function judgePair(p: FlipPicture, d: number, yes: boolean): "right" | "bad-parts" | "bad-count" | "bad-unequal" | "bad-missed" {
  const match = isUnit(p) && p.parts === d;
  if (match === yes) return "right";
  if (!yes) return "bad-missed";
  if (p.cuts !== undefined) return "bad-unequal";
  return p.parts === d ? "bad-count" : "bad-parts";
}

/** A coloured picture whose place is new when another picture of the same kind is already on the table. */
function unit(rng: Rng, parts: number, shape: FlipShape, taken: readonly FlipPicture[]): FlipPicture {
  const free = Array.from({ length: parts }, (_, i) => i).filter((i) => !taken.some((t) => t.shape === shape && t.parts === parts && t.on[0] === i));
  return { shape, parts, on: [one(rng, free)] };
}

function unequal(rng: Rng): FlipPicture {
  const parts = one(rng, DENS);
  const sizes = shuffle(rng, parts === 2 ? [0.7, 0.3] : parts === 3 ? [0.6, 0.2, 0.2] : [0.49, 0.17, 0.17, 0.17]);
  const cuts = sizes.slice(0, -1).map((_, i) => Math.round(sizes.slice(0, i + 1).reduce((a, b) => a + b, 0) * 100) / 100);
  return { shape: one(rng, ["circle", "bar"] as const), parts, on: [randInt(rng, 0, parts - 1)], cuts };
}

/**
 * Flip and Pair: turn a picture and a fraction card and call "match" or "no match"; then write the fraction of
 * the unit picture left over. Tier 1: two cards, circles. Tier 2: three cards, three shapes and a picture with
 * more than one part coloured. Tier 3: cards in words and a picture cut into unequal parts.
 */
export function flipPair(rng: Rng, tier: number): Ask {
  const level = Math.min(3, Math.max(1, tier));
  const cards = shuffle(rng, [...DENS]).slice(0, level === 1 ? 2 : 3);
  const shapes = level === 1 ? (["circle", "circle", "circle"] as const) : shuffle(rng, [...SHAPES]);
  const pics: FlipPicture[] = cards.map((d, i) => unit(rng, d, shapes[i]!, []));
  // The spare may be any of the three, so its name cannot be worked out from the cards already paired.
  const spare = one(rng, DENS);
  pics.push(unit(rng, spare, level === 1 ? "circle" : one(rng, SHAPES), pics));
  if (level === 2) {
    const parts = one(rng, [3, 4]);
    const off = randInt(rng, 0, parts - 1);
    pics.push({ shape: one(rng, SHAPES), parts, on: Array.from({ length: parts }, (_, i) => i).filter((i) => i !== off) });
  }
  if (level === 3) pics.push(unequal(rng));

  const correct = `1/${spare}`;
  const misconception: Record<string, string> = { "bad-parts": "parts", "bad-count": "count", "bad-unequal": "unequal", "bad-missed": "missed" };
  for (let n = 1; n <= 4; n++) {
    for (let d = 1; d <= 4; d++) {
      const id = `${n}/${d}`;
      if (id === correct) continue;
      misconception[id] = n === spare && d === 1 ? "flip" : n !== 1 ? "top" : d === spare - 1 ? "rest" : "bottom";
    }
  }
  const payload: FlipPairPayload = { pics: shuffle(rng, pics), cards, words: level === 3 };
  return {
    game: "flip-pair",
    payload: { ...payload },
    correctId: correct,
    options: [correct, ...Object.keys(misconception)].map((id) => (id.startsWith("bad-") ? { id, key: `fp.${id}` } : { id, label: id })),
    prompt: level === 3 ? "flipPairWords" : "flipPair",
    vars: {},
    misconception,
  };
}
