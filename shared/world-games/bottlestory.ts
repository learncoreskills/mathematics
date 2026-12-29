import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, type Ask, type Level } from "./common.js";

// Bottle Story (full, half full, empty and comparison words, Pour & Balance Pier): the cards of one bottle's story lie
// jumbled. Some cards are pictures, some are only words. The child puts them in order: the water goes down (a sailor
// drinks) or up (the pump fills). A word card can only be placed by knowing what the word says about the water.
// Tier 1: 3 cards (full, half full, empty), drinking only. Tier 2: 4 cards with "almost full" or "almost empty", either
// story. Tier 3: 5 cards with "more than half" or "less than half", and no half mark on the pictures.

export type BottleWord = "empty" | "almostEmpty" | "lessHalf" | "half" | "moreHalf" | "almostFull" | "full";
export type BottleStory = "drink" | "fill";

export interface BottleCard {
  id: string;
  /** A strings token: the word on a word card, the description of a picture card. */
  name: string;
  /** Set on word cards. */
  word?: BottleWord;
  /** Set on picture cards: eighths of the bottle that hold water. */
  level?: number;
}

/** The eighths of water each word can mean. */
export const WORD_RANGE: Record<BottleWord, readonly [number, number]> = {
  empty: [0, 0],
  almostEmpty: [1, 1],
  lessHalf: [1, 3],
  half: [4, 4],
  moreHalf: [5, 7],
  almostFull: [7, 7],
  full: [8, 8],
};

const LEVELS = [0, 2, 4, 6, 8];

export const rangeOf = (c: BottleCard): readonly [number, number] => (c.word !== undefined ? WORD_RANGE[c.word] : [c.level ?? 0, c.level ?? 0]);

const wordCard = (word: BottleWord): BottleCard => ({ id: `w-${word}`, name: `§bottlestory.w.${word}`, word });
const pictureCard = (level: number): BottleCard => ({ id: `p-${level}`, name: `§bottlestory.p${level}`, level });

function choose<T>(list: readonly T[], k: number): T[][] {
  if (k === 0) return [[]];
  return list.flatMap((x, i) => choose(list.slice(i + 1), k - 1).map((rest) => [x, ...rest]));
}

/** True when no two cards can mean the same water, and no picture looks "almost" like a word it is not. */
function clear(cards: BottleCard[]): boolean {
  const has = (id: string): boolean => cards.some((c) => c.id === id);
  if ((has("w-almostFull") && has("p-6")) || (has("w-almostEmpty") && has("p-2"))) return false;
  return cards.every((a, i) =>
    cards.slice(i + 1).every((b) => {
      const [aLo, aHi] = rangeOf(a);
      const [bLo, bHi] = rangeOf(b);
      return aHi < bLo || bHi < aLo;
    }),
  );
}

interface Deal {
  words: readonly BottleWord[];
  wordCount: number;
  pictureCount: number;
  /** Every deal holds at least one of these. */
  needs: readonly BottleWord[];
}

const DEALS: [Deal, Deal, Deal] = [
  { words: ["full", "half", "empty"], wordCount: 2, pictureCount: 1, needs: ["full", "half", "empty"] },
  { words: ["full", "almostFull", "half", "almostEmpty", "empty"], wordCount: 2, pictureCount: 2, needs: ["almostFull", "almostEmpty"] },
  { words: ["full", "almostFull", "moreHalf", "half", "lessHalf", "almostEmpty", "empty"], wordCount: 3, pictureCount: 2, needs: ["moreHalf", "lessHalf"] },
];

/** Every set of cards a tier can deal. */
export function bottleDeals(tier: number): BottleCard[][] {
  const deal = DEALS[tier <= 1 ? 0 : tier === 2 ? 1 : 2];
  return choose(deal.words, deal.wordCount)
    .filter((words) => words.some((w) => deal.needs.includes(w)))
    .flatMap((words) => choose(LEVELS, deal.pictureCount).map((levels) => [...words.map(wordCard), ...levels.map(pictureCard)]))
    .filter(clear);
}

export function bottleStory(rng: Rng, l: Level): Ask {
  const cards = pick(rng, bottleDeals(l.tier));
  const story: BottleStory = l.tier <= 1 ? "drink" : pick(rng, ["drink", "fill"] as const);
  const sign = story === "drink" ? -1 : 1;
  const right = [...cards].sort((a, b) => sign * (rangeOf(a)[0] - rangeOf(b)[0]));
  const seq = (xs: BottleCard[]): string => xs.map((c) => c.id).join(",");
  const correctId = seq(right);
  let tray = shuffle(rng, cards);
  if (seq(tray) === correctId) tray = [...tray].reverse();

  const misconception: Record<string, string> = {};
  const wrong: BottleCard[][] = [];
  const add = (xs: BottleCard[], tag: string): void => {
    wrong.push(xs);
    misconception[seq(xs)] = tag;
  };
  add([...right].reverse(), "backwards");
  for (let i = 0; i + 1 < right.length; i++) add([...right.slice(0, i), right[i + 1]!, right[i]!, ...right.slice(i + 2)], "swap");
  add([...right.slice(1), right[0]!], "moved");
  add([right[right.length - 1]!, ...right.slice(0, -1)], "moved");
  const option = (xs: BottleCard[]) => ({ id: seq(xs), label: xs.map((c) => c.name).join(" + ") });

  return {
    game: "bottlestory",
    payload: {
      story,
      cards: tray,
      halfMark: l.tier < 3,
      words: {
        cards: "§bottlestory.cards",
        strip: "§bottlestory.strip",
        place: "§bottlestory.place",
        back: "§bottlestory.back",
        first: "§bottlestory.first",
        last: "§bottlestory.last",
        how: "§bottlestory.how",
      },
    },
    correctId,
    options: shuffle(rng, [right, ...wrong].map(option)),
    prompt: `bottlestory.${story}`,
    vars: {},
    title: "mea.bottlestory",
    misconception,
  };
}
