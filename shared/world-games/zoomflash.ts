import type { Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, type Ask, type Level } from "./common.js";

// Zoom Flash (quick facts within 10, Zoomia K): a lap of flash cards. The child answers each card on the number pad
// and the car drives one stretch further; there is no timer. Tier 1: 3 cards within 5 with counting dots on the card.
// Tier 2: 3 cards within 10, dots only when the child asks for a peek. Tier 3: 4 harder cards within 10, numbers only.
// Every lap mixes + and −, and no two cards of a lap have the same answer.

export interface FlashCard {
  a: number;
  b: number;
  add: boolean;
}

export const cardAnswer = (c: FlashCard): number => (c.add ? c.a + c.b : c.a - c.b);

/** The largest number on the pad. */
const PAD = 10;

/** Every card of one operation that a tier may deal. */
function deck(tier: number, add: boolean): FlashCard[] {
  const top = byTier(tier, 5, 10, 10);
  const small = byTier(tier, 1, 1, 2);
  const low = byTier(tier, 2, 4, 6);
  const out: FlashCard[] = [];
  for (let a = 1; a <= top; a++) {
    for (let b = small; b <= top; b++) {
      const card = { a, b, add };
      const answer = cardAnswer(card);
      if (add ? a >= small && answer >= low && answer <= top : a >= low && answer >= small) out.push(card);
    }
  }
  return out;
}

/** The likely wrong numbers for one card, each with the slip it shows (the first slip to claim a number keeps it). */
function slips(c: FlashCard): [number, string][] {
  const right = cardAnswer(c);
  const other = c.add ? Math.abs(c.a - c.b) : c.a + c.b;
  const all: [number, string][] = [
    [other, "wrong-sign"],
    [right - 1, "off-one"],
    [right + 1, "off-one"],
    [c.a, "said-number"],
    [c.b, "said-number"],
  ];
  const seen = new Set<number>([right]);
  return all.filter(([n]) => {
    if (n < 0 || n > PAD || seen.has(n)) return false;
    seen.add(n);
    return true;
  });
}

export function zoomFlash(rng: Rng, l: Level): Ask {
  const count = byTier(l.tier, 3, 3, 4);
  // Both operations are in every lap, at places the child cannot predict.
  const adds = Array.from({ length: count }, () => rng() < 0.5);
  if (adds.every((x) => x === adds[0])) {
    const at = Math.floor(rng() * count);
    adds[at] = !adds[at];
  }
  const cards: FlashCard[] = [];
  for (const add of adds) {
    const used = new Set(cards.map(cardAnswer));
    cards.push(pick(rng, deck(l.tier, add).filter((c) => !used.has(cardAnswer(c)))));
  }
  const answers = cards.map(cardAnswer);
  const correctId = answers.join(",");
  const options = [{ id: correctId, label: answers.join(" · ") }];
  const misconception: Record<string, string> = {};
  cards.forEach((card, i) => {
    for (const [n, tag] of slips(card)) {
      const wrong = answers.map((x, k) => (k === i ? n : x));
      const id = wrong.join(",");
      options.push({ id, label: wrong.join(" · ") });
      misconception[id] = tag;
    }
  });
  return {
    game: "zoomflash",
    payload: {
      cards,
      dots: byTier(l.tier, "shown", "peek", "none"),
      pad: PAD,
      words: {
        card: "§zf.card",
        of: "§zf.of",
        plus: "§zf.plus",
        minus: "§zf.minus",
        answer: "§zf.answer",
        pad: "§zf.pad",
        peek: "§zf.peek",
        ready: "§zf.ready",
        laps: "§zf.laps",
        right: "§zf.right",
        again: "§zf.again",
      },
    },
    correctId,
    options,
    prompt: "zoomFlash",
    vars: {},
    title: "fl.zoomflash",
    misconception,
  };
}
