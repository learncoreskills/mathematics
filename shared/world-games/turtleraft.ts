import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";

// Turtle Rafts (parts of a number, "another way", Counting Creek): lily pads hold groups of turtles. The child loads a
// raft with two pads that make the raft's number, then does it again with two other numbers. Tier 1: whole 4-6, turtles
// in sight, seats on the raft, 2 ways. Tier 2: whole 6-8, numbers with dots, 3 ways. Tier 3: whole 8-10, numbers only,
// and the child decides when no new way is left.

/** The two numbers on one loaded raft. */
export type Raft = readonly [number, number];

export type RaftVerdict = "right" | "empty" | "total" | "same" | "few" | "missing";

/** The different ways `cards` can make `whole` with two of them; a way is named by its smaller part (2+3 is 3+2). */
export function waysIn(whole: number, cards: readonly number[]): number[] {
  const ways = new Set<number>();
  cards.forEach((a, i) => {
    if (cards.some((b, j) => i !== j && a + b === whole)) ways.add(Math.min(a, whole - a));
  });
  return [...ways].sort((a, b) => a - b);
}

export function judgeRafts(whole: number, want: number, every: boolean, rafts: readonly Raft[]): RaftVerdict {
  if (rafts.length === 0) return "empty";
  if (rafts.some(([a, b]) => a + b !== whole)) return "total";
  const ways = new Set(rafts.map(([a, b]) => Math.min(a, b)));
  if (ways.size < rafts.length) return "same";
  if (ways.size < want) return every ? "missing" : "few";
  return "right";
}

// Drawn from 0..999 and folded, so that neighbouring seeds (whose first draws are close) give different rounds.
const from = (rng: Rng, lo: number, hi: number): number => lo + (ri(rng, 0, 999) % (hi - lo + 1));

/** Lily pads holding exactly `want` ways to make `whole`, plus pads that add no new way. */
function deal(rng: Rng, whole: number, want: number, size: number, turned: boolean): number[] {
  const classes = shuffle(rng, Array.from({ length: Math.floor(whole / 2) }, (_, i) => i + 1));
  const used = classes.slice(0, want);
  const cards = used.flatMap((a) => [a, whole - a]);
  const anyUsed = () => used[from(rng, 0, used.length - 1)]!;
  // A whole way once more: picking it gives the same way, turned round or not.
  if (turned && size - cards.length >= 2) {
    const a = anyUsed();
    cards.push(a, whole - a);
  }
  // One part only of a way that is not there: its partner is missing.
  for (const a of classes.slice(want)) if (cards.length < size) cards.push(from(rng, 0, 1) === 0 ? a : whole - a);
  while (cards.length < size) {
    const a = anyUsed();
    cards.push(from(rng, 0, 1) === 0 ? a : whole - a);
  }
  return shuffle(rng, cards);
}

const VERDICTS: Record<number, RaftVerdict[]> = {
  1: ["right", "empty", "total", "same", "few"],
  2: ["right", "empty", "total", "same", "few"],
  3: ["right", "empty", "total", "same", "missing"],
};

const WORDS = ["raft", "pad", "gone", "turtle", "turtles", "climb", "and", "kept"] as const;

export function turtleRaft(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const low = 2 + tier * 2;
  const whole = from(rng, low, low + 2);
  // Tier 3 deals every way there is (4 for 8 and 9, 5 for 10), so "every way" means every way to make the number.
  const want = tier === 1 ? 2 : tier === 2 ? 3 : Math.floor(whole / 2);
  const cards = deal(rng, whole, want, tier === 1 ? 6 : tier === 2 ? 9 : 12, tier > 1);
  const verdicts = VERDICTS[tier]!;
  return {
    game: "turtleraft",
    payload: {
      whole,
      want,
      /** Every way is wanted and the child is not told how many there are. */
      every: tier === 3,
      look: tier === 1 ? "turtles" : tier === 2 ? "dots" : "numbers",
      cards,
      words: { ...Object.fromEntries(WORDS.map((w) => [w, `§turtleraft.${w}`])), how: `§turtleraft.how${String(tier)}` },
    },
    correctId: "right",
    options: verdicts.map((v) => ({ id: v, label: `§turtleraft.v.${v}` })),
    prompt: `turtleraft.t${String(tier)}`,
    vars: { n: whole, w: want },
    title: "ns.turtleraft",
    misconception: Object.fromEntries(verdicts.flatMap((v) => (v === "right" ? [] : [[v, `raft-${v}`]]))),
  };
}
