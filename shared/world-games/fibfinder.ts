import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, type Ask, type Level } from "./common.js";

// Fib Detective (Chartlands, Pictogram Park): a graph of three things and three suspects, each saying how many more
// or fewer one thing has than another. Exactly one claim is false: the child catches that suspect and fixes the claim.
// Claims say "more" or "fewer" on every tier.
// Tier 1: picture towers standing on one ground line, the fib is a wrong number, the child fixes the number.
// Tier 2: picture rows, the fib is a wrong number or a swapped word; the child sets the word and the number.
// Tier 3: solid bars read against a number scale (nothing to count one by one), bigger numbers.

export type FibWord = "more" | "fewer";
export interface FibGroup {
  id: string;
  emoji: string;
  /** Plural name, a strings token. */
  name: string;
  count: number;
}
export interface FibClaim {
  /** The claim reads: there are `n` `word` of group `a` than of group `b`. */
  a: number;
  b: number;
  word: FibWord;
  n: number;
}

const THINGS = [
  { key: "apple", emoji: "🍎" },
  { key: "balloon", emoji: "🎈" },
  { key: "duck", emoji: "🦆" },
  { key: "kite", emoji: "🪁" },
  { key: "flower", emoji: "🌼" },
  { key: "bike", emoji: "🚲" },
] as const;

export const FIB_SUSPECTS = [
  { emoji: "🦊", name: "§fib.fox" },
  { emoji: "🐸", name: "§fib.frog" },
  { emoji: "🦉", name: "§fib.owl" },
] as const;

/** The numbers a child can put in a claim. */
export const FIB_NUMBERS = [2, 3, 4, 5, 6, 7, 8, 9, 10];

export const fibAnswer = (suspect: number, word: FibWord, n: number): string => `${suspect}:${word}:${n}`;

/** Three different heights, every two at least 2 apart (so every claim is about "2 or more"). */
function heights(rng: Rng, max: number): number[] {
  const all: number[][] = [];
  for (let low = 1; low <= max; low++) for (let mid = low + 2; mid <= max; mid++) for (let top = mid + 2; top <= max; top++) all.push([low, mid, top]);
  return shuffle(rng, pick(rng, all));
}

export function fibFinder(rng: Rng, l: Level): Ask {
  const tier = l.tier;
  // Who fibs and which word the repaired claim uses are drawn first, each uniform. The tier turns the draw, so one
  // seed does not put the fib in the same place with the same word on every tier.
  const liar = (pick(rng, [0, 1, 2]) + tier) % 3;
  const fixWord: FibWord = (pick(rng, [0, 1]) + tier) % 2 === 0 ? "more" : "fewer";
  const max = tier <= 1 ? 8 : tier === 2 ? 10 : 11; // the widest gap (max − 1) must be one of FIB_NUMBERS
  const counts = heights(rng, max);
  const groups: FibGroup[] = shuffle(rng, THINGS)
    .slice(0, 3)
    .map((t, i) => ({ id: t.key, emoji: t.emoji, name: `§fib.${t.key}`, count: counts[i]! }));

  // One claim per pair of groups. A true claim names the word that fits the order it speaks in.
  // A "fewer" claim names the smaller group first.
  const words: FibWord[] = [0, 1, 2].map((i) => (i === liar ? fixWord : pick(rng, ["more", "fewer"] as const)));
  const truths: FibClaim[] = shuffle(rng, [[0, 1], [0, 2], [1, 2]] as const).map(([x, y], i) => {
    const [big, small] = counts[x]! > counts[y]! ? [x, y] : [y, x];
    const word = words[i]!;
    return { a: word === "more" ? big : small, b: word === "more" ? small : big, word, n: counts[big]! - counts[small]! };
  });

  const truth = truths[liar]!;
  // The fib: a swapped word (tiers 2 and 3, one time in two) or a number near the true one.
  const swapped = tier > 1 && pick(rng, [true, false]);
  const nearby = [-2, -1, 1, 2].map((d) => truth.n + d).filter((n) => n >= 2 && n <= 10);
  const said: FibClaim = swapped ? { ...truth, word: truth.word === "more" ? "fewer" : "more" } : { ...truth, n: pick(rng, nearby) };
  const claims = truths.map((c, i) => (i === liar ? said : c));

  const correctId = fibAnswer(liar, truth.word, truth.n);
  const options: Ask["options"] = [];
  const misconception: Record<string, string> = {};
  const sum = counts[truth.a]! + counts[truth.b]!;
  for (let s = 0; s < 3; s++) {
    // Tier 1 keeps the friend's own word; only the number changes.
    for (const word of tier <= 1 ? [claims[s]!.word] : (["more", "fewer"] as const)) {
      for (const n of FIB_NUMBERS) {
        const id = fibAnswer(s, word, n);
        options.push({ id, label: id });
        if (id === correctId) continue;
        misconception[id] =
          s !== liar ? "true-claim"
          : word !== truth.word ? "wrong-word"
          : n === counts[truth.a] || n === counts[truth.b] ? "one-group"
          : n === sum ? "added"
          : Math.abs(n - truth.n) === 1 ? "off-by-one"
          : "wrong-gap";
      }
    }
  }

  return {
    game: "fibfinder",
    payload: {
      style: tier <= 1 ? "towers" : tier === 2 ? "rows" : "bars",
      groups,
      max,
      claims,
      suspects: FIB_SUSPECTS.map((s) => ({ ...s })),
      editWord: tier > 1,
      numbers: FIB_NUMBERS,
      words: {
        graph: "§fib.graph",
        suspects: "§fib.suspects",
        more: "§fib.claim.more",
        fewer: "§fib.claim.fewer",
        fix: "§fib.fix",
        wordPick: "§fib.wordPick",
        numberPick: "§fib.numberPick",
        sayMore: "§fib.say.more",
        sayFewer: "§fib.say.fewer",
        catch: "§fib.catch",
      },
    },
    correctId,
    options,
    prompt: tier <= 1 ? "fibNumber" : "fibFix",
    vars: {},
    title: "dat.fibfinder",
    misconception,
  };
}
