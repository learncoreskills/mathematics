import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";

// Crocodile Mouth (compare two numerals to 10, Counting Creek): a crocodile sits between two numbers and opens its
// mouth toward the bigger one, or shuts it when they are the same. Tier 1: turn three mouths, numbers far apart, with a
// number path. Tier 2: close numbers, and one row the other way round (the mouth is set, pick the missing number).
// Tier 3: three rows with a missing number. Tier 4: one missing number between two crocodiles.

export const CROC_MAX = 10;

/** The side of the row the open mouth faces; "shut" for two numbers that are the same. */
export type Mouth = "left" | "right" | "shut";

/** The slot the child fills with a card, and the mouth the child sets. */
export const BLANK = -1;
export const ASK = "ask";
/** A row reads slot, crocodile, slot (, crocodile, slot). */
export type CrocRow = { slots: number[]; mouths: (Mouth | typeof ASK)[]; cards: number[] };
/** What the child has chosen so far; null for not yet. */
export type CrocAnswer = { mouths: (Mouth | null)[]; card: number | null };
export type CrocVerdict = "right" | "empty" | "wrongway" | "notsame" | "shut" | "feed" | "feedsame" | "feedequal" | "between";

export function mouthFor(left: number, right: number): Mouth {
  if (left === right) return "shut";
  return left > right ? "left" : "right";
}

/** What is wrong with one row as the child left it, or "right". */
export function judgeRow(row: CrocRow, answer: CrocAnswer): CrocVerdict {
  const slots = row.slots.map((s) => (s === BLANK ? answer.card : s));
  const mouths = row.mouths.map((m, i) => (m === ASK ? (answer.mouths[i] ?? null) : m));
  if (slots.some((s) => s === null) || mouths.some((m) => m === null)) return "empty";
  const bad = mouths.findIndex((m, i) => m !== mouthFor(slots[i]!, slots[i + 1]!));
  if (bad < 0) return "right";
  if (row.slots.length === 3) return "between";
  if (row.cards.length > 0) {
    if (row.mouths[0] === "shut") return "feedsame";
    return slots[0] === slots[1] ? "feedequal" : "feed";
  }
  if (mouthFor(slots[0]!, slots[1]!) === "shut") return "notsame";
  return mouths[bad] === "shut" ? "shut" : "wrongway";
}

/** Judges the whole board: an unfinished row comes first, then the first wrong one. */
export function judgeCroc(rows: readonly CrocRow[], answers: readonly CrocAnswer[]): CrocVerdict {
  const verdicts = rows.map((row, i) => judgeRow(row, answers[i]!));
  if (verdicts.includes("empty")) return "empty";
  return verdicts.find((v) => v !== "right") ?? "right";
}

// Drawn from 0..999 and folded, so that neighbouring seeds (whose first draws are close) give different rounds.
const from = (rng: Rng, lo: number, hi: number): number => lo + (ri(rng, 0, 999) % (hi - lo + 1));
const one = <T>(rng: Rng, items: readonly T[]): T => items[from(rng, 0, items.length - 1)]!;

/** A row of two numbers whose mouth the child sets. */
function turnRow(rng: Rng, mouth: Mouth, lo: number, hi: number): CrocRow {
  const gap = mouth === "shut" ? 0 : from(rng, lo, hi);
  const small = from(rng, 0, CROC_MAX - gap);
  const slots = mouth === "left" ? [small + gap, small] : [small, small + gap];
  return { slots, mouths: [ASK], cards: [] };
}

/** A row whose mouth is set and one number is missing. */
function feedRow(rng: Rng, mouth: Mouth, blank: 0 | 1, extra: number): CrocRow {
  const given = from(rng, 2, CROC_MAX - 2);
  const slots = blank === 0 ? [BLANK, given] : [given, BLANK];
  let cards: number[];
  if (mouth === "shut") {
    cards = [given - 1, given, given + 1];
    if (extra > 0) cards.push(given + one(rng, [-2, 2]));
  } else {
    // +1: the missing number must be bigger than the given one; -1: smaller.
    const way = (mouth === "left") === (blank === 0) ? 1 : -1;
    cards = [given + way * from(rng, 1, 2), given, given - way * from(rng, 1, 2)];
    while (cards.length < 3 + extra) {
      const next = given + one(rng, [-2, -1, 1, 2]);
      if (!cards.includes(next)) cards.push(next);
    }
  }
  return { slots, mouths: [mouth], cards: shuffle(rng, cards) };
}

type Shape = "up" | "down" | "peak" | "valley";

const SHAPES: Record<Shape, [Mouth, Mouth]> = {
  up: ["right", "right"], // a < x < b
  down: ["left", "left"], // a > x > b
  peak: ["right", "left"], // x bigger than both
  valley: ["left", "right"], // x smaller than both
};

/** One missing number with a crocodile on each side. Each wrong card fails one crocodile or both. */
function chainRow(rng: Rng, shape: Shape): CrocRow {
  const gap = from(rng, 2, 4);
  const low = shape === "peak" ? from(rng, 1, 8 - gap) : shape === "valley" ? from(rng, 2, 9 - gap) : from(rng, 1, 9 - gap);
  const high = low + gap;
  const inside = from(rng, low + 1, high - 1);
  let ends: [number, number];
  let cards: number[];
  if (shape === "up" || shape === "down") {
    ends = shape === "up" ? [low, high] : [high, low];
    const outside = from(rng, 0, 1) === 0 ? from(rng, 0, low - 1) : from(rng, high + 1, CROC_MAX);
    cards = [inside, low, high, outside];
  } else {
    ends = from(rng, 0, 1) === 0 ? [low, high] : [high, low];
    cards =
      shape === "peak"
        ? [from(rng, high + 1, CROC_MAX), high, inside, from(rng, 0, low)]
        : [from(rng, 0, low - 1), low, inside, from(rng, high, CROC_MAX)];
  }
  return { slots: [ends[0], BLANK, ends[1]], mouths: [...SHAPES[shape]], cards: shuffle(rng, cards) };
}

function rowsFor(rng: Rng, tier: number): CrocRow[] {
  const open = (): Mouth => one(rng, ["left", "right"] as const);
  const any = (): Mouth => one(rng, ["left", "right", "shut"] as const);
  const blank = (): 0 | 1 => one(rng, [0, 1] as const);
  if (tier === 1) {
    const third = from(rng, 0, 1) === 0 ? "shut" : open();
    return shuffle(rng, ["left", "right", third] as Mouth[]).map((m) => turnRow(rng, m, 3, 8));
  }
  if (tier === 2) {
    const first = open();
    const second: Mouth = from(rng, 0, 1) === 0 ? "shut" : first === "left" ? "right" : "left";
    const turns = shuffle(rng, [first, second]).map((m) => turnRow(rng, m, 1, 2));
    return [...turns, feedRow(rng, any(), blank(), 0)];
  }
  if (tier === 3) {
    // One row needs a bigger number, one a smaller number, and the third may be anything.
    const wants = (bigger: boolean): CrocRow => {
      const side = blank();
      return feedRow(rng, bigger === (side === 0) ? "left" : "right", side, 1);
    };
    return shuffle(rng, [wants(true), wants(false), feedRow(rng, from(rng, 0, 1) === 0 ? "shut" : open(), blank(), 1)]);
  }
  return shuffle(rng, [chainRow(rng, one(rng, ["up", "down"] as const)), chainRow(rng, one(rng, ["peak", "valley"] as const))]);
}

const VERDICTS: Record<number, CrocVerdict[]> = {
  1: ["right", "empty", "wrongway", "notsame", "shut"],
  2: ["right", "empty", "wrongway", "notsame", "shut", "feed", "feedsame", "feedequal"],
  3: ["right", "empty", "feed", "feedsame", "feedequal"],
  4: ["right", "empty", "between"],
};

const WORDS = [
  "rule",
  "creek",
  "row",
  "question",
  "number",
  "croc",
  "openLeft",
  "openRight",
  "shut",
  "asleep",
  "put",
  "path",
] as const;

export function crocMouth(rng: Rng, l: Level): Ask {
  const tier = Math.min(4, Math.max(1, l.tier));
  const rows = rowsFor(rng, tier);
  const verdicts = VERDICTS[tier]!;
  return {
    game: "crocmouth",
    payload: {
      rows,
      path: tier === 1,
      words: { ...Object.fromEntries(WORDS.map((w) => [w, `§crocmouth.${w}`])), how: `§crocmouth.how${String(tier)}` },
    },
    correctId: "right",
    options: verdicts.map((v) => ({ id: v, label: `§crocmouth.v.${v}` })),
    prompt: `crocmouth.t${String(tier)}`,
    vars: {},
    title: "ns.crocmouth",
    misconception: Object.fromEntries(verdicts.flatMap((v) => (v === "right" ? [] : [[v, `croc-${v}`]]))),
  };
}
