import { pick, ri, type Ask, type Level } from "./common.js";

// Which Lift Moved? (10 more, 10 less, Zoomia): the red lift is shown before and after it moved. The child taps the card
// that tells what it did, then uses the same card on the blue lift and writes a floor.
// Tier 1: up 10 or down 10, floors also drawn as ten rods and cubes. Tier 2: numbers only, with one-floor cards as traps.
// Tier 3: one or two tens, and the blue lift has already moved: the child writes the floor it started from.

export type LiftVerdict = "right" | "way" | "size" | "place" | "forward" | "floor";

/** The red lift's move, the blue lift's written floor, and whether the blue lift's start is the question. */
export interface Lift {
  move: number;
  shown: number;
  back: boolean;
}

export const liftAnswer = (lift: Lift): number => (lift.back ? lift.shown - lift.move : lift.shown + lift.move);

export function judgeLift(lift: Lift, card: number, written: number): LiftVerdict {
  if (card !== lift.move) return Math.sign(card) !== Math.sign(lift.move) ? "way" : "size";
  if (written === liftAnswer(lift)) return "right";
  if (lift.back && written === lift.shown + lift.move) return "forward";
  // Tens changed as ones, or ones as tens.
  const size = Math.abs(lift.move);
  const slip = size >= 10 ? size / 10 : size * 10;
  const way = Math.sign(lift.move) * (lift.back ? -1 : 1);
  return written === lift.shown + way * slip ? "place" : "floor";
}

export const liftCards = (tier: number): number[] => (tier <= 1 ? [10, -10] : tier === 2 ? [10, -10, 1, -1] : [10, -10, 20, -20]);

export function liftMove(rng: Parameters<typeof ri>[0], l: Level): Ask {
  const cards = liftCards(l.tier);
  // The lifts always move by tens; the one-floor cards of tier 2 are there to tell a ten from a one.
  const move = pick(rng, cards.filter((card) => Math.abs(card) >= 10));
  const back = l.tier >= 3;
  // The floor a lift starts on is a two-digit number; it ends on one too (the top tier may go down to 1-9).
  const before = ri(rng, Math.max(10, (back ? 1 : 10) - move), Math.min(99, 99 - move));
  const after = before + move;
  // The blue lift's floors never repeat a red number or its last digit, so nothing can be copied across.
  let shown: number;
  let answer: number;
  do {
    const start = ri(rng, Math.max(10, 10 - move), Math.min(99, 99 - move));
    shown = back ? start + move : start;
    answer = back ? start : start + move;
  } while ([shown, answer].some((n) => n === before || n === after) || shown % 10 === before % 10 || shown % 10 === after % 10);
  const slips: LiftVerdict[] = ["way", ...(l.tier >= 2 ? (["size"] as const) : []), "place", ...(back ? (["forward"] as const) : []), "floor"];
  const words = ["red", "blue", "before", "after", "start", "end", "up", "down", "cards", "floor", "erase", "mine"];
  return {
    game: "liftmove",
    payload: {
      before,
      after,
      shown,
      back,
      cards,
      blocks: l.tier <= 1,
      words: Object.fromEntries(words.map((w) => [w, `§liftmove.${w}`])),
    },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§liftmove.slip.${id}` })),
    prompt: back ? "liftmoveBack" : "liftmove",
    vars: { n: shown },
    title: "fl.liftmove",
    misconception: Object.fromEntries(slips.map((id) => [id, id])),
  };
}
