import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, tagWrong, type Ask, type Level } from "./common.js";

/**
 * Pair Them Up: two groups in a meadow. The child joins one animal to one treat until a group runs out, then says
 * which group has more (or fewer), or that both have the same. The answer is `a` (animals), `b` (treats) or `same`.
 */
export const PAIR_KINDS = {
  rabbit: { a: "🐰", b: "🥕" },
  bee: { a: "🐝", b: "🌼" },
  dog: { a: "🐶", b: "🦴" },
  squirrel: { a: "🐿️", b: "🌰" },
} as const;

export type PairKind = keyof typeof PAIR_KINDS;

/** A place in a group's half: column 0..4, row 0..2, plus a small nudge (-1..1) so scattered groups look loose. */
export interface PairSpot {
  col: number;
  row: number;
  dx: number;
  dy: number;
}

const COLS = 5;
const ROWS = 3;

/** Neat rows from the left (tier 1): the pairs still have to be made, but the picture helps. */
const line = (n: number): PairSpot[] => Array.from({ length: n }, (_, i) => ({ col: i % COLS, row: Math.floor(i / COLS), dx: 0, dy: 0 }));

/** Cells anywhere in the half, so where things sit says nothing about which one has a partner. */
function scattered(rng: Rng, n: number, cols: number[]): PairSpot[] {
  const cells = cols.flatMap((col) => Array.from({ length: ROWS }, (_, row) => ({ col, row })));
  return shuffle(rng, cells)
    .slice(0, n)
    .map((c) => ({ ...c, dx: ri(rng, -1, 1), dy: ri(rng, -1, 1) }));
}

export function pairUp(rng: Rng, { tier }: Level): Ask {
  const kind = pick(rng, Object.keys(PAIR_KINDS) as PairKind[]);
  const ask = tier <= 1 ? "more" : pick(rng, ["more", "fewer"] as const);
  const [lo, hi] = byTier(tier, [2, 5], [4, 7], [6, 10]);
  const gap = tier >= 3 ? 1 : ri(rng, 1, 2);
  const truth = pick(rng, ["a", "b", "same"] as const);
  const small = ri(rng, lo!, hi! - (truth === "same" ? 0 : gap));
  const big = truth === "same" ? small : small + gap;
  const count = { a: truth === "a" ? big : small, b: truth === "b" ? big : small };

  // Tier 3: one group is bunched up and small, the other spread out and large, whichever has more.
  const wide = tier >= 3 ? pick(rng, ["a", "b"] as const) : undefined;
  const spots = (side: "a" | "b"): PairSpot[] => {
    const n = count[side];
    if (tier <= 1) return line(n);
    if (wide === undefined || wide === side) return scattered(rng, n, [0, 1, 2, 3, 4]);
    // Bunched: the fewest columns that hold them.
    const width = Math.ceil(n / ROWS);
    const from = ri(rng, 0, COLS - width);
    return scattered(rng, n, Array.from({ length: width }, (_, i) => from + i));
  };

  const correct = truth === "same" || ask === "more" ? truth : truth === "a" ? "b" : "a";
  const options = [
    { id: "a", label: `§pairup.group.${kind}.a` },
    { id: "b", label: `§pairup.group.${kind}.b` },
    { id: "same", label: "§pairup.same" },
  ];
  const question: Ask = {
    game: "pairup",
    payload: {
      kind,
      ask,
      a: { face: PAIR_KINDS[kind].a, spots: spots("a"), size: wide === undefined ? "mid" : wide === "a" ? "big" : "small" },
      b: { face: PAIR_KINDS[kind].b, spots: spots("b"), size: wide === undefined ? "mid" : wide === "b" ? "big" : "small" },
      words: {
        one: `§pairup.one.${kind}.a`,
        two: `§pairup.one.${kind}.b`,
        paired: "§pairup.paired",
        start: `§pairup.start.${kind}`,
        done: "§pairup.done",
        meadow: "§pairup.meadow",
        answers: "§pairup.answers",
        groupA: `§pairup.group.${kind}.a`,
        groupB: `§pairup.group.${kind}.b`,
        same: "§pairup.same",
      },
    },
    correctId: correct,
    options,
    prompt: `pairup.${ask}.${kind}`,
    vars: {},
    title: "ns.pairup",
  };
  return tagWrong(
    question,
    options
      .filter((o) => o.id !== correct)
      .map((o): [string, string] => [o.id, correct === "same" ? "all-paired" : o.id === "same" ? "one-left" : `swapped-${ask}`]),
  );
}
