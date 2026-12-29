import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Number Hunt (numerals 0-20, Counting Creek): a sign shows a number, and the creek hides cards among reeds and fish.
// The child catches EVERY card with the same number. Two directions: the sign shows dots in ten-frames and the cards
// are numerals, or the sign shows a numeral and the cards are ten-frames. So a match is never a matching shape.
// Other numbers come in twos and threes as well, so "the one that repeats" is no clue.
// Tier 1: 6 cards, numbers 0-9. Tier 2: 8 cards, numbers up to 20 around 5-12, two cards under leaves.
// Tier 3: 9 cards, sign 11-20, look-alikes (ten more or less, one more or less, 6 and 9), three leaves.

export type HuntDirection = "dots" | "numeral";
/** How a ten-frame is filled: along the rows, or two by two down the columns. */
export type FrameFill = "rows" | "pairs";

export interface HuntCard {
  n: number;
  fill: FrameFill;
  covered: boolean;
  tilt: number;
}

const DECOR = ["🐟", "🐸", "🌾", "🐌", "🪨", "🦆"] as const;

const TURNED: Readonly<Record<number, number>> = { 6: 9, 9: 6, 16: 19, 19: 16 };
const turned = (n: number): number | undefined => TURNED[n];

/** The answer text for a set of caught cards: their places, smallest first. */
export const huntAnswer = (places: number[]): string => [...places].sort((a, b) => a - b).join("+");

export function numberHunt(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  // Each tier reads its own stretch of the seeded stream, and nearby seeds can start alike.
  for (let skip = 0; skip < 29 + (tier - 1) * 211; skip++) ri(rng, 0, 1);

  const direction: HuntDirection = pick(rng, ["dots", "numeral"] as const);
  const target = tier === 1 ? (ri(rng, 0, 7) === 0 ? 0 : ri(rng, 1, 7)) : tier === 2 ? ri(rng, 5, 12) : ri(rng, 11, 20);
  const total = tier === 1 ? 6 : tier === 2 ? 8 : 9;
  const top = tier === 1 ? 9 : 20;
  const copies = ri(rng, 2, tier === 3 ? 4 : 3);

  const fits = (v: number | undefined): v is number => v !== undefined && v >= 0 && v <= top && v !== target;
  const flip = direction === "dots" ? turned(target) : undefined;
  const alike = shuffle(rng, [target - 1, target + 1, target - 10, target + 10, flip].filter(fits));
  const near = shuffle(rng, Array.from({ length: 13 }, (_, i) => target - 6 + i).filter((v) => fits(v) && !alike.includes(v)));
  const decoys = [...alike.slice(0, 3), ...near, ...alike.slice(3)];

  const values: number[] = Array.from({ length: copies }, () => target);
  decoys.forEach((v, i) => {
    const want = i === 0 ? ri(rng, 2, 3) : ri(rng, 1, 2);
    for (let c = 0; c < want && values.length < total; c++) values.push(v);
  });

  // Copies of one number take turns at the two fillings, so two equal ten-frame cards need not look alike.
  const first = ri(rng, 0, 1);
  const seen = new Map<number, number>();
  const made = values.map((n) => {
    const k = seen.get(n) ?? 0;
    seen.set(n, k + 1);
    return { n, fill: ((first + k) % 2 === 0 ? "rows" : "pairs") as FrameFill };
  });
  const mixed = shuffle(rng, made);
  const leaves = tier === 1 ? 0 : tier;
  const under = new Set(shuffle(rng, mixed.map((_, i) => i)).slice(0, leaves));
  const cards: HuntCard[] = mixed.map((c, i) => ({ ...c, covered: under.has(i), tilt: ri(rng, -7, 7) }));

  // The creek: every card in reading order, with plants and animals scattered between them.
  const decor = shuffle(rng, [...DECOR]).slice(0, tier === 1 ? 2 : tier === 2 ? 4 : 3);
  const slots = shuffle(rng, [...cards.map(() => true), ...decor.map(() => false)]);
  let card = 0;
  let thing = 0;
  const creek: (number | string)[] = slots.map((isCard) => (isCard ? card++ : decor[thing++]!));

  const places = cards.map((_, i) => i);
  const hits = places.filter((i) => cards[i]!.n === target);
  const rest = places.filter((i) => cards[i]!.n !== target);
  const correctId = huntAnswer(hits);

  const slip = (i: number): string => {
    const v = cards[i]!.n;
    if (direction === "dots" && turned(target) === v) return "turned";
    const gap = Math.abs(v - target);
    return gap === 1 ? "near" : gap === 10 ? "teen" : "other";
  };
  const tags: Record<string, string> = {};
  const add = (caught: number[], tag: string): void => {
    const id = huntAnswer(caught);
    if (caught.length > 0 && id !== correctId) tags[id] ??= tag;
  };
  // Some of the right cards and nothing else: the hunt stopped early.
  for (let mask = 1; mask < (1 << hits.length) - 1; mask++) add(hits.filter((_, i) => (mask >> i) & 1), "missed");
  add(places, "all");
  for (const x of rest) {
    add([...hits, x], slip(x));
    add([x], slip(x));
    for (const h of hits) add([...hits.filter((i) => i !== h), x], slip(x));
    const family = rest.filter((i) => cards[i]!.n === cards[x]!.n);
    add(family, slip(x));
    add([...hits, ...family], slip(x));
  }

  return {
    game: "numberhunt",
    payload: {
      direction,
      target,
      cards,
      creek,
      words: {
        sign: "§numberhunt.sign",
        card: "§numberhunt.card",
        dots: "§numberhunt.dots",
        leaf: "§numberhunt.leaf",
        creek: "§numberhunt.creek",
        all: "§numberhunt.all",
        peek: "§numberhunt.peek",
        check: "§numberhunt.check",
      },
    },
    correctId,
    options: [correctId, ...Object.keys(tags)].map((id) => ({ id, label: id })),
    prompt: `numberhunt.${direction}`,
    vars: {},
    title: "ns.numberhunt",
    misconception: tags,
  };
}
