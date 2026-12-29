import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { Ask, Level } from "./common.js";

// Ten Card Rally (make ten to add, Zoomia): fill the start card up to 10 with part of the other card, then add what is
// left. Tier 1: start 9 or 8, the cards shown as dots in a ten frame. Tier 2: start 9 down to 6, numbers only. Tier 3:
// the smaller card is written first and the child chooses which card to start from. The two cards always differ, so a
// sentence such as "what is left of the 7" names one card only.

export type Pair = readonly [number, number];

const TIER1: Pair[] = [[9, 3], [9, 4], [9, 5], [9, 6], [8, 4], [8, 5]];
const TIER2: Pair[] = [[8, 6], [8, 7], [9, 7], [9, 8], [7, 4], [7, 5], [7, 6], [6, 5]];
const TIER3: Pair[] = [
  [3, 8], [3, 9], [4, 7], [4, 8], [4, 9], [5, 6], [5, 7], [5, 8], [5, 9], [6, 7], [6, 8], [6, 9], [7, 8], [7, 9], [8, 9],
];

export const rallyPairs = (tier: number): Pair[] => (tier <= 1 ? TIER1 : tier === 2 ? TIER2 : TIER3);

export type RallyVerdict = "right" | "not-ten" | "whole-card" | "rest" | "total";

const LABEL_KEYS: Record<RallyVerdict, string> = {
  right: "right",
  "not-ten": "notTen",
  "whole-card": "wholeCard",
  rest: "rest",
  total: "total",
};

/** Judges the child's route: start card, the part that fills the ten, the part left over, and the finish number. */
export function judgeRally(cards: Pair, start: number, partner: number, rest: number, total: number): RallyVerdict {
  const other = start === cards[0] ? cards[1] : cards[0];
  if (start + partner !== 10) return "not-ten";
  if (rest !== other - partner) return rest === other ? "whole-card" : "rest";
  return total === 10 + rest ? "right" : "total";
}

export function tenRally(rng: Rng, l: Level): Ask {
  // A full shuffle rather than one draw: neighbouring seeds then seldom land on the same sum.
  const [a, b] = shuffle(rng, rallyPairs(l.tier))[0]!;
  const choose = l.tier >= 3;
  const slips: RallyVerdict[] = ["not-ten", "whole-card", "rest", "total"];
  return {
    game: "tenrally",
    payload: {
      cards: [a, b],
      choose,
      frames: l.tier <= 1,
      words: {
        route: "§tenrally.route",
        hand: "§tenrally.hand",
        fan: "§tenrally.fan",
        start: "§tenrally.start",
        card: "§tenrally.card",
        flag: "§tenrally.flag",
        dots: "§tenrally.dots",
        empty: "§tenrally.empty",
      },
    },
    correctId: "right",
    // A `§key` token ends at a hyphen, so the label keys are written without one.
    options: [{ id: "right", label: "§tenrally.right" }, ...slips.map((id) => ({ id, label: `§tenrally.${LABEL_KEYS[id]}` }))],
    prompt: choose ? "tenRallyPick" : "tenRally",
    vars: { a, b },
    misconception: Object.fromEntries(slips.map((id) => [id, id])),
  };
}
