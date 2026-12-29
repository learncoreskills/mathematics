import { randInt, type Rng } from "@learncoreskills/activity-kit";

import type { Ask } from "./families.js";

/** A paper strip piece: a whole strip, a half or a quarter. */
export type Piece = "w" | "h" | "q";
/** The length of each piece, counted in quarters. */
export const QUARTERS: Record<Piece, number> = { w: 4, h: 2, q: 1 };
/** The written goals of tier 3. `same` asks how many quarters are the same as one half. */
export type Card = "half" | "same" | "halfQ" | "twoHalves";
export const CARD_PIECES: Record<Card, Piece[]> = { half: ["h"], same: ["h"], halfQ: ["h", "q"], twoHalves: ["h", "h"] };

/** The most quarters the child can add, so a full pile never gives the answer away. */
export const PILE_MAX = 6;

export interface StripStackPayload {
  /** Tier 1: each quarter slides straight onto the strip. Later the pile waits aside until the child commits. */
  live: boolean;
  /** Tiers 1 and 2: the strip to cover or copy. Empty in tier 3, where the goal is a written card. */
  model: Piece[];
  card: Card | null;
  /** Pieces already lying on the child's strip. */
  start: Piece[];
}

type Case = { start: Piece[] } & ({ model: Piece[]; card?: never } | { card: Card; model?: never });

export const STRIP_CASES: Record<1 | 2 | 3, Case[]> = {
  1: [
    { model: ["w"], start: [] },
    { model: ["h"], start: [] },
    { model: ["h", "h"], start: ["h"] },
  ],
  2: [
    { model: ["h", "h"], start: ["q"] },
    { model: ["h", "h"], start: [] },
    { model: ["q", "h"], start: [] },
    { model: ["h", "q"], start: [] },
    { model: ["h", "q"], start: ["q"] },
    { model: ["h", "h"], start: ["h"] },
  ],
  3: [
    { card: "half", start: ["q"] },
    { card: "twoHalves", start: [] },
    { card: "halfQ", start: ["q"] },
    { card: "same", start: [] },
    { card: "halfQ", start: [] },
    { card: "half", start: [] },
  ],
};

/** The number of parts a card shows: copying it instead of trading halves for quarters is a slip. */
const CARD_PARTS: Record<Card, number> = { half: 1, same: 1, halfQ: 2, twoHalves: 2 };

const length = (pieces: Piece[]): number => pieces.reduce((sum, p) => sum + QUARTERS[p], 0);

/**
 * Strip Stack: the child adds quarter strips until they are as long as half strips.
 * Tier 1: cover a half (or a whole) strip, watching each quarter slide on. Tier 2: work out the pile for a picture of
 * halves and quarters before sliding it over. Tier 3: no picture, only the written goal. Answer: `<quarters added>q`.
 */
export function stripStack(rng: Rng, tier: number): Ask {
  const level = Math.min(3, Math.max(1, tier)) as 1 | 2 | 3;
  const cases = STRIP_CASES[level];
  const chosen = cases[randInt(rng, 0, cases.length - 1)]!;
  const { start } = chosen;
  const card = chosen.card ?? null;
  const model = chosen.model ?? [];
  const goal = length(card === null ? model : CARD_PIECES[card]);
  const count = goal - length(start);
  const copied = card === null ? model.length : CARD_PARTS[card];

  const correct = `${count}q`;
  const options: Ask["options"] = [];
  const misconception: Record<string, string> = {};
  for (let n = 1; n <= PILE_MAX; n++) {
    const id = `${n}q`;
    options.push({ id, label: `${n} × 1/4` });
    if (n === count) continue;
    misconception[id] = start.length > 0 && n === goal ? "forgot" : n === copied ? "samecount" : n < count ? "short" : "long";
  }

  const live = level === 1;
  const payload: StripStackPayload = { live, model, card, start };
  const vars: Record<string, string> = {};
  if (card !== null && card !== "same") vars["$goal"] = `ss.goal.${card}`;
  if (start.length > 0) vars["$start"] = `ss.start.${start[0]!}`;
  const head = start.length > 0 ? "Head" : "";
  const prompt =
    card === "same"
      ? "stripStackSame"
      : card !== null
        ? `stripStackCard${head}`
        : !live
          ? `stripStackPic${head}`
          : model[0] === "w"
            ? "stripStackWhole"
            : `stripStackCover${head}`;
  return { game: "strip-stack", payload: { ...payload }, correctId: correct, options, prompt, vars, misconception };
}
