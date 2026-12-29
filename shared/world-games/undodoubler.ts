import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { Ask, Level } from "./common.js";

// Undo the Doubler (doubles and halves, Zoomia): a turbo machine shows only the number that came out. The child flips
// its lever to the opposite job and picks the number that went in. Tier 1: numbers that go in or come out up to 5, with
// a number sentence as support. Tier 2: 6 to 10, no support. Tier 3: two machines in a row, undone from the last one.

export type UndoJob = "double" | "halve";
export type UndoVerdict = "right" | "job" | "same" | "number" | "stop" | "second";

export interface UndoPick {
  job: UndoJob;
  n: number;
}

export interface UndoCase {
  /** The machines in the order the number went through them. */
  machines: UndoJob[];
  out: number;
}

export const runJob = (job: UndoJob, n: number): number => (job === "double" ? 2 * n : n / 2);
export const undoJob = (job: UndoJob): UndoJob => (job === "double" ? "halve" : "double");

/** Every puzzle of a tier: both jobs, doubles up to 10 + 10 and halves up to 20. */
export function undoCases(tier: number): UndoCase[] {
  const small = tier === 2 ? [6, 7, 8, 9, 10] : [2, 3, 4, 5];
  return small.flatMap((h): UndoCase[] =>
    tier >= 3
      ? [{ machines: ["double", "double"], out: 4 * h }, { machines: ["halve", "halve"], out: h }]
      : [{ machines: ["double"], out: 2 * h }, { machines: ["halve"], out: h }],
  );
}

export const undoSlips = (machines: number): UndoVerdict[] => (machines > 1 ? ["job", "same", "number", "stop", "second"] : ["job", "same", "number"]);

/** Judges the child's way back: one lever and number per machine, the last machine first. */
export function judgeUndo(machines: UndoJob[], out: number, picks: UndoPick[]): UndoVerdict {
  let value = out;
  for (let i = 0; i < machines.length; i++) {
    const machine = machines[machines.length - 1 - i]!;
    const chosen = picks[i];
    if (chosen === undefined) return "stop";
    if (chosen.job !== undoJob(machine)) return "job";
    const back = runJob(chosen.job, value);
    if (chosen.n !== back) {
      if (i === 0) return chosen.n === value ? "same" : "number";
      return chosen.n === value ? "stop" : "second";
    }
    value = back;
  }
  return "right";
}

export function undoDoubler(rng: Rng, l: Level): Ask {
  // A full shuffle rather than one draw: neighbouring seeds then seldom land on the same puzzle.
  const { machines, out } = shuffle(rng, undoCases(l.tier))[0]!;
  const slips = undoSlips(machines.length);
  const words = ["double", "halve", "doubles", "halves", "halfOf", "lever", "numberIn", "lever1", "lever2", "middle", "start", "out", "belt"];
  return {
    game: "undodoubler",
    payload: { machines, out, support: l.tier <= 1, words: Object.fromEntries(words.map((w) => [w, `§undodoubler.${w}`])) },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§undodoubler.slip.${id}` })),
    prompt: `undo${machines[0] === "double" ? "Double" : "Halve"}${machines.length > 1 ? "Twice" : ""}`,
    vars: { n: out },
    title: "fl.undodoubler",
    misconception: Object.fromEntries(slips.map((id) => [id, id])),
  };
}
