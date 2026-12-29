import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";

// Creek Card Gap (name the missing card, Counting Creek): number cards hang in counting order on a line over the creek,
// pushed close together, and the creek took one or two. The child finds where the counting jumps, taps the + there and
// gives the lost number. Tier 1: 5 cards within 0-8, one lost inside the row, cards carry dots. Tier 2: 7 cards within
// 0-10, one lost, numerals only. Tier 3: the whole row 0-10, two lost, at the ends too.
// Answer: the finished row, "0-1-2".

export const GAP_MAX = 10;

// Drawn from 0..999 and folded, so that neighbouring seeds (whose first draws are close) give different rows.
const from = (rng: Rng, lo: number, hi: number): number => lo + (ri(rng, 0, 999) % (hi - lo + 1));

/** `size` counts the cards of the finished row; `lastStart` is the biggest first number. */
const SHAPE = [
  { size: 6, lost: 1, lastStart: 3, ends: false },
  { size: 8, lost: 1, lastStart: 3, ends: false },
  { size: 11, lost: 2, lastStart: 0, ends: true },
] as const;

export function cardGap(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const { size, lost, lastStart, ends } = SHAPE[tier - 1]!;
  const start = from(rng, 0, lastStart);
  const line = Array.from({ length: size }, (_, i) => start + i);
  const open = ends ? line : line.slice(1, -1);
  const gone = shuffle(rng, open).slice(0, lost).sort((a, b) => a - b);
  const cards = line.filter((n) => !gone.includes(n));

  const id = (values: number[]): string => values.join("-");
  const correctId = id(line);
  const found = new Map<string, string | undefined>([[correctId, undefined]]);
  /** The row the child ends up with after putting the numbers `added` (in this order) into the gaps before `cards[at]`. */
  const row = (added: { at: number; n: number }[]): number[] =>
    Array.from({ length: cards.length + 1 }, (_, i) => [
      ...added.filter((a) => a.at === i).map((a) => a.n),
      ...(i < cards.length ? [cards[i]!] : []),
    ]).flat();
  const tag = (added: { at: number; n: number }[], name: string): void => {
    const key = id(row(added));
    if (!found.has(key)) found.set(key, name);
  };

  /** The gap (index of the card it sits before) where each lost number belongs. */
  const home = gone.map((n) => cards.filter((c) => c < n).length);
  const right = gone.map((n, k) => ({ at: home[k]!, n }));
  const gaps = ends ? cards.length + 1 : cards.length;
  const first = ends ? 0 : 1;

  if (lost === 2) {
    if (home[0] === home[1]) tag([right[1]!, right[0]!], "gapOrder");
    else tag([{ at: home[0]!, n: gone[1]! }, { at: home[1]!, n: gone[0]! }], "gapOrder");
  }
  // One card at a time goes wrong; with two lost, the other stays right.
  for (let k = 0; k < lost; k++) {
    const swap = (at: number, n: number): { at: number; n: number }[] => right.map((r, i) => (i === k ? { at, n } : r));
    for (let at = first; at < gaps; at++) {
      for (let n = 0; n <= GAP_MAX; n++) {
        if (at === home[k] && n === gone[k]) continue;
        const used = cards.includes(n) || gone.some((g, i) => i !== k && g === n);
        tag(swap(at, n), used ? "gapTwice" :at === home[k] ? "gapNumber" : n === gone[k] ? "gapPlace" : "gapBoth");
      }
    }
  }

  const options = [...found.keys()].map((key) => ({ id: key, label: key.replaceAll("-", " ") }));
  const misconception: Record<string, string> = {};
  for (const [key, name] of found) if (name !== undefined) misconception[key] = name;

  return {
    game: "cardgap",
    payload: {
      cards,
      lost,
      ends,
      dots: tier === 1,
      max: GAP_MAX,
      words: {
        card: "§cardgap.card",
        newCard: "§cardgap.newCard",
        gap: "§cardgap.gap",
        number: "§cardgap.number",
        numbers: "§cardgap.numbers",
        row: "§cardgap.row",
        pickGap: "§cardgap.pickGap",
        pickNumber: "§cardgap.pickNumber",
        full: "§cardgap.full",
      },
    },
    correctId,
    options,
    prompt: lost === 1 ? "cardgap.one" : "cardgap.two",
    vars: {},
    title: "ns.cardgap",
    misconception,
  };
}
