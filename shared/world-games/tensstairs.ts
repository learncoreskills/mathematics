import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Tens Staircase (Counting Creek): every step of the staircase has one more ten-rod than the step before, so the steps
// chant 10, 20, 30 ... 100. Tier 1 ("chant"): add a step and pick its number, up to 100; every earlier sign stays.
// Tier 2 ("on"): one sign to start from; each new step stays blank until the child finds its number among all ten tens,
// mixed up, and the child stops at the flag number. Tier 3 ("find"): no sign at all and no numbers to pick; count the
// steps already there by tens, then build on and stop at the flag number.

export type StairMode = "chant" | "on" | "find";
export type StairSlip = "one" | "teen" | "two" | "again" | "behind" | "skip" | "early" | "late";

/** Columns the staircase has room for: two past 100, so a full staircase is never the answer. */
export const ROOM = 12;

export const chantId = (from: number): string => `chant:${Array.from({ length: 10 - from }, (_, i) => (from + i + 1) * 10).join("-")}`;
export const topId = (steps: number): string => `top:${String(steps * 10)}`;
export const slipId = (slip: StairSlip): string => `slip:${slip}`;

/** The wrong numbers for step `k` (its right number is 10k): one more, a teen, two tens on, the step before again. */
export function wrongNumbers(k: number): Partial<Record<StairSlip, number>> {
  const before = (k - 1) * 10;
  return { one: before + 1, ...(k < 10 && { teen: 10 + k, two: before + 20 }), again: before };
}

/** What is wrong with number `n`, picked from all the tens, for step `k`; undefined when it is right. */
export function boardSlip(n: number, k: number): StairSlip | undefined {
  if (n === k * 10) return undefined;
  if (n === (k - 1) * 10) return "again";
  return n < k * 10 ? "behind" : "skip";
}

/** Three signs for step `k`: the right one, one that is not a ten, and one that is (so "ends in 0" is not enough). */
function signsFor(rng: Rng, k: number): number[] {
  const w = wrongNumbers(k);
  // For the first step the teen is 11 and "one more" is 1.
  const unit = pick(rng, [w.one, w.teen].filter((n): n is number => n !== undefined));
  const ten = pick(rng, [w.again, w.two].filter((n): n is number => n !== undefined));
  return shuffle(rng, [k * 10, unit, ten]);
}

export function tensStairs(rng: Rng, { tier }: Level): Ask {
  const mode = byTier<StairMode>(tier, "chant", "on", "find");
  // Steps already standing, and the number to reach.
  const built = mode === "chant" ? ri(rng, 0, 3) : mode === "on" ? ri(rng, 2, 5) : ri(rng, 3, 6);
  // Tier 2 stops at 90 at most: filling the numbered staircase to 100 must not be the way to stop.
  const goal = mode === "chant" ? 10 : mode === "on" ? ri(rng, built + 3, 9) : ri(rng, built + 2, 10);
  const choices = mode === "chant" ? Array.from({ length: 10 - built }, (_, i) => signsFor(rng, built + i + 1)) : [];
  const board = mode === "on" ? shuffle(rng, Array.from({ length: 10 }, (_, i) => (i + 1) * 10)) : [];
  const right = mode === "chant" ? chantId(built) : topId(goal);
  let wrong: { id: string; label: string; slip: StairSlip }[];
  if (mode === "chant") {
    wrong = (["one", "teen", "two", "again"] as const).map((slip) => ({ id: slipId(slip), label: `§ts.slip.${slip}`, slip }));
  } else {
    wrong = Array.from({ length: ROOM }, (_, i) => i + 1)
      .filter((steps) => steps !== goal)
      .map((steps) => ({ id: topId(steps), label: String(steps * 10), slip: steps < goal ? "early" : "late" }));
    if (mode === "on") wrong.push(...(["again", "behind", "skip"] as const).map((slip) => ({ id: slipId(slip), label: `§ts.slip.${slip}`, slip })));
  }
  const label = mode === "chant" ? "§ts.slip.done" : String(goal * 10);
  return {
    game: "tensstairs",
    payload: {
      mode,
      built,
      target: goal * 10,
      choices,
      board,
      words: {
        lang: "§ts.lang",
        stairs: "§ts.stairs",
        step: "§ts.step",
        add: "§ts.add",
        remove: "§ts.remove",
        done: "§ts.done",
        number: "§ts.number",
        numbers: "§ts.numbers",
        ask: "§ts.ask",
        added: "§ts.added",
        removed: "§ts.removed",
        goal: "§ts.goal",
      },
    },
    correctId: right,
    options: shuffle(rng, [{ id: right, label }, ...wrong.map(({ id, label: l }) => ({ id, label: l }))]),
    prompt: `ts.${mode}`,
    vars: { a: built * 10, t: goal * 10 },
    title: "ns.tensstairs",
    misconception: Object.fromEntries(wrong.map((w) => [w.id, w.slip])),
  };
}
