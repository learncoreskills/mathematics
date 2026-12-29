import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, tagWrong, type Ask, type Level } from "./common.js";

/**
 * More, Fewer, Same Chute: rafts come down Counting Creek, each with the otter's finds above and the beaver's below.
 * The child sends every raft down the chute that says whether the otter has more, fewer or the same.
 * The answer is one chute per raft, in order: `more,same,fewer`.
 */
export const CHUTE_THINGS = { fish: "🐟", shell: "🐚", nut: "🌰", apple: "🍎", flower: "🌼" } as const;
export const CHUTES = ["more", "same", "fewer"] as const;

export type Chute = (typeof CHUTES)[number];
export type ChuteThing = keyof typeof CHUTE_THINGS;

export interface ChuteSpot {
  col: number;
  row: number;
  dx: number;
  dy: number;
}

export interface ChuteSide {
  size: "big" | "mid" | "small";
  spots: ChuteSpot[];
}

const COLS = 6;
const ROWS = 2;

/** One neat row from the left, so the two sides line up one above the other. */
const line = (n: number): ChuteSpot[] => Array.from({ length: n }, (_, col) => ({ col, row: 0, dx: 0, dy: 0 }));

/** Loose cells in the given columns. */
function loose(rng: Rng, n: number, cols: number[]): ChuteSpot[] {
  const cells = cols.flatMap((col) => Array.from({ length: ROWS }, (_, row) => ({ col, row })));
  return shuffle(rng, cells)
    .slice(0, n)
    .map((c) => ({ ...c, dx: ri(rng, -1, 1), dy: ri(rng, -1, 1) }));
}

/** Every possible way to send `n` rafts. */
const allSends = (n: number): Chute[][] => (n === 0 ? [[]] : allSends(n - 1).flatMap((s) => CHUTES.map((c) => [...s, c])));

/** What a wrong set of sends most likely means; it names the first raft that went astray. */
function slip(sent: Chute[], truth: Chute[]): string {
  if (sent.every((c) => c === sent[0])) return "one-chute";
  const i = sent.findIndex((c, k) => c !== truth[k]);
  const kind = truth[i] === "same" ? "miss-same" : sent[i] === "same" ? "false-same" : "swapped";
  return `${kind}-${String(i + 1)}`;
}

export function moreChute(rng: Rng, { tier }: Level): Ask {
  const rafts = byTier(tier, 3, 4, 4);
  const [lo, hi] = byTier(tier, [1, 5], [3, 7], [5, 10]);

  let truth: Chute[];
  do truth = Array.from({ length: rafts }, () => pick(rng, CHUTES));
  while (truth.every((c) => c === truth[0]));

  const things = shuffle(rng, Object.keys(CHUTE_THINGS) as ChuteThing[]);
  const used = new Set<string>();
  const load = truth.map((rel, r) => {
    let otter: number;
    let beaver: number;
    do {
      // Tier 3 differs by one only; tier 1 may differ by a lot.
      const gap = rel === "same" ? 0 : byTier(tier, ri(rng, 1, 3), ri(rng, 1, 2), 1);
      const small = ri(rng, lo!, hi! - gap);
      otter = rel === "more" ? small + gap : small;
      beaver = rel === "fewer" ? small + gap : small;
    } while (used.has(`${String(otter)}:${String(beaver)}`));
    used.add(`${String(otter)}:${String(beaver)}`);

    // Tier 3: one side is bunched up, the other spread out, and the pieces differ in size, whichever side has more.
    const wide = tier >= 3 ? pick(rng, ["otter", "beaver"] as const) : undefined;
    const big = tier >= 3 ? pick(rng, ["otter", "beaver"] as const) : undefined;
    const side = (who: "otter" | "beaver", n: number): ChuteSide => {
      const size = big === undefined ? "mid" : big === who ? "big" : "small";
      if (tier <= 1) return { size, spots: line(n) };
      const width = wide === undefined || wide === who ? COLS : Math.ceil(n / ROWS);
      const from = ri(rng, 0, COLS - width);
      return { size, spots: loose(rng, n, Array.from({ length: width }, (_, i) => from + i)) };
    };
    const thing = things[r]!;
    return { face: CHUTE_THINGS[thing], thing: `§morechute.thing.${thing}`, otter: side("otter", otter), beaver: side("beaver", beaver) };
  });

  const correct = truth.join(",");
  const sends = allSends(rafts);
  const question: Ask = {
    game: "morechute",
    payload: {
      rafts: load,
      words: Object.fromEntries(
        ["say", "done", "more", "same", "fewer", "otter", "beaver", "raft", "belt", "chutes", "sent", "back", "check"].map((w) => [w, `§morechute.${w}`]),
      ),
    },
    correctId: correct,
    options: sends.map((s) => ({ id: s.join(","), label: s.map((c) => `§morechute.${c}`).join(", ") })),
    prompt: "morechute",
    vars: {},
    title: "ns.morechute",
  };
  return tagWrong(
    question,
    sends.filter((s) => s.join(",") !== correct).map((s): [string, string] => [s.join(","), slip(s, truth)]),
  );
}
