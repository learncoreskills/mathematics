import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, tagWrong, type Ask, type Level } from "./common.js";

// Camel caravan: a camel walks a path of stops through a routine. One stop glows (first, next or last) and the child
// puts one of three picture cards there.

/** The pictures of each story, in their true order; the words are the strings `cv.<story>.<step>`. */
export const CARAVAN_STORIES: readonly (readonly string[])[] = [
  // tier 1: four pictures
  ["🥚", "🐣", "🐥", "🐔"],
  ["✏️", "✉️", "📮", "📬"],
  ["🌰", "💧", "🌱", "🌷"],
  ["🛁", "👕", "🛏️", "😴"],
  // tier 2: five pictures
  ["😴", "⏰", "🥣", "🚌", "🏫"],
  ["🛒", "🥚", "🥣", "🔥", "😋"],
  ["🧳", "🚕", "🛫", "☁️", "🛬"],
  ["📝", "🛒", "💳", "🏠", "🍽️"],
  // tier 3: five pictures, the walk starts in the middle of the story
  ["🌱", "🌾", "🚜", "🍞", "🥪"],
  ["🌸", "🐝", "🍯", "🥄", "😋"],
  ["🌸", "🍎", "🧺", "🥧", "😋"],
];

export type CaravanAsk = "first" | "next" | "last";

const STORIES: readonly (readonly number[])[] = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [8, 9, 10],
];

/**
 * Tier 1: four pictures, the camel has seen the first one. Tier 2: five pictures, it has seen two.
 * Tier 3: it starts at the second picture, so "first" lies behind it and "next" is between the other cards.
 */
export function caravan(rng: Rng, l: Level): Ask {
  const story = pick(rng, STORIES[byTier(l.tier, 0, 1, 2)]!);
  const pics = CARAVAN_STORIES[story]!;
  const count = pics.length;
  const from = byTier(l.tier, 0, 0, 1);
  const seen = byTier(l.tier, 1, 2, 2);
  const kinds: CaravanAsk[] = l.tier >= 3 ? ["first", "next", "last"] : ["next", "last"];
  const kind = kinds[ri(rng, 0, kinds.length - 1)]!;

  const next = from + seen;
  const answer = kind === "first" ? 0 : kind === "next" ? next : count - 1;
  // the same three cards whatever is asked, so the cards never give the question away
  const unseen = Array.from({ length: count }, (_, i) => i).filter((i) => i < from || i >= next);
  const cards = shuffle(rng, unseen).map(String);

  const stops = pics.map((pic, i) => {
    const word = i === 0 ? "§cv.first" : i === count - 1 ? "§cv.last" : i === answer ? "§cv.next" : "";
    const shown = i >= from && i < next;
    return shown ? { id: String(i), word, pic, label: `§cv.${story}.${i}` } : { id: String(i), word };
  });

  const slip = (card: number): string => {
    if (kind === "first") return "notStart";
    if (kind === "last") return "notEnd";
    return card < answer ? "already" : "tooFar";
  };

  const ask: Ask = {
    game: "caravan",
    payload: {
      stops,
      glow: answer,
      cards: cards.map((id) => ({ id, pic: pics[Number(id)]!, label: `§cv.${story}.${id}` })),
      words: { path: "§cv.path", cards: "§cv.cards", hidden: "§cv.hidden", glow: "§cv.glow", tip: "§cv.tip", check: "§cv.check" },
    },
    correctId: String(answer),
    options: cards.map((id) => ({ id, label: `§cv.${story}.${id}` })),
    prompt: kind === "first" ? "cvFirst" : kind === "next" ? "cvNext" : "cvLast",
    vars: { $story: `cv.${story}.title` },
    title: "tim.caravan",
  };
  return tagWrong(ask, cards.filter((id) => id !== String(answer)).map((id) => [id, slip(Number(id))]));
}
