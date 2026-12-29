import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, tagWrong, type Ask, type Level } from "./common.js";

/**
 * The Lonely Sock: three loads of socks tumble into one washer, one after another. The child predicts whether every sock
 * will find a friend (`e`) or one will be left alone (`o`), presses Wash to see them paired, then takes the next load.
 * Tier 1: 2 to 7 socks
 * to see, jumbled. Tier 2: 4 to 9 socks to see. Tier 3: the doors are shut and only the number shows (3 to 10, in sets
 * of its own). Each load is even or odd independently. The answer is the three predictions, e.g. `eoe`.
 */
export interface SockLoad {
  n: number;
  /** Which of the 12 places in the drum hold a sock: scattered, so the arrangement never shows the pairs. */
  spots: number[];
}

export const SOCK_ANSWERS = ["eee", "eeo", "eoe", "eoo", "oee", "oeo", "ooe", "ooo"] as const;

/** Every set of three different numbers from `lo` to `hi`. */
function triples(lo: number, hi: number): number[][] {
  const all: number[][] = [];
  for (let a = lo; a <= hi; a++) for (let b = a + 1; b <= hi; b++) for (let c = b + 1; c <= hi; c++) all.push([a, b, c]);
  return all;
}

// The number sets of each tier. Tier 3 has its own: each holds a 3 or a 10, which the picture rounds never show
// together with these numbers (tier 2 stays within 4 to 9), and adds up to 17 or more, so the numbers run large.
const SEEN_SMALL = triples(2, 7);
const SEEN_BIG = triples(4, 9);
const NUMBERS_ONLY = triples(3, 10).filter(([a, b, c]) => (a === 3 || c === 10) && a! + b! + c! >= 17);

/** The slip in a wrong answer: a lonely sock missed, one made up, or both. */
export function sockSlip(truth: string, said: string): "missed-lonely" | "saw-lonely" | "mixed-both" {
  const missed = [...truth].some((t, i) => t === "o" && said[i] === "e");
  const madeUp = [...truth].some((t, i) => t === "e" && said[i] === "o");
  return missed && madeUp ? "mixed-both" : missed ? "missed-lonely" : "saw-lonely";
}

export function lonelySock(rng: Rng, { tier }: Level): Ask {
  const mode = tier >= 3 ? "num" : "see";
  // Each tier starts further along the stream, so the same seed does not repeat its pattern in the next tier.
  for (let i = 1; i < tier; i++) ri(rng, 0, 1);
  // One draw for each load: even or odd independently of the others.
  const truth = Array.from({ length: 3 }, () => (ri(rng, 0, 999) < 500 ? "e" : "o")).join("");
  const oddCount = [...truth].filter((c) => c === "o").length;
  const set = pick(
    rng,
    byTier(tier, SEEN_SMALL, SEEN_BIG, NUMBERS_ONLY).filter((s) => s.filter((n) => n % 2 === 1).length === oddCount),
  );
  const odds = shuffle(rng, set.filter((n) => n % 2 === 1));
  const evens = shuffle(rng, set.filter((n) => n % 2 === 0));
  const loads: SockLoad[] = [...truth].map((kind) => {
    const n = (kind === "o" ? odds : evens).pop()!;
    return { n, spots: shuffle(rng, Array.from({ length: 12 }, (_, i) => i)).slice(0, n) };
  });
  const words = Object.fromEntries(["washer", "load", "of", "socks", "pairs", "alone", "wash", "next", "right", "look"].map((k) => [k, `§ls.${k}`]));
  const question: Ask = {
    game: "lonelysock",
    payload: { mode, loads, words },
    correctId: truth,
    options: SOCK_ANSWERS.map((id) => ({ id, label: [...id].map((c) => (c === "e" ? "§ls.pairs" : "§ls.alone")).join(" · ") })),
    prompt: `lonelysock.${mode}`,
    vars: {},
    title: "nt.lonelysock",
  };
  return tagWrong(question, SOCK_ANSWERS.filter((a) => a !== truth).map((a): [string, string] => [a, sockSlip(truth, a)]));
}
