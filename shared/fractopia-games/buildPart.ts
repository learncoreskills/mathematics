import { randInt, shuffle, type ActivityQuestion, type Rng } from "@learncoreskills/activity-kit";

import type { Ask } from "./families.js";

// Build the Part: a bakery order asks for a third or a quarter (then two thirds or three quarters) of a pile of sugar
// cubes, and the child stacks exactly that many on a tower. Answer: the number of cubes in the tower.

/** `columns`: the pile stands in as many columns as there are parts. `plates`: loose cubes, one plate per part to share them on. `heap`: loose cubes only. */
export type PartHelp = "columns" | "plates" | "heap";

export interface BuildPartPayload {
  help: PartHelp;
  total: number;
  /** The fraction ordered: `n`/`d` of the pile. */
  n: number;
  d: number;
  /** The cell of a `columns`-wide grid each cube lies on. */
  spots: number[];
  columns: number;
}

export interface PartCase {
  n: number;
  d: number;
  total: number;
}

const cases = (n: number, d: number, totals: number[]): PartCase[] => totals.map((total) => ({ n, d, total }));

export const PART_LEVELS: Record<1 | 2 | 3, { help: PartHelp; cases: PartCase[] }> = {
  // Every part holds 2 cubes or more, so the answer is never just the top number.
  1: { help: "columns", cases: [...cases(1, 3, [6]), ...cases(1, 4, [16]), ...cases(1, 3, [12]), ...cases(1, 4, [8]), ...cases(1, 3, [9]), ...cases(1, 4, [12])] },
  // Unit orders stay in, so "all the plates but one" is not a way through.
  2: { help: "plates", cases: [...cases(1, 3, [12]), ...cases(1, 4, [8]), ...cases(2, 3, [6, 12]), ...cases(3, 4, [8]), ...cases(1, 4, [16])] },
  // No order from the plates tier comes back here. Harder by taking the help away: a set stays small (16 at most).
  3: { help: "heap", cases: [...cases(1, 3, [15]), ...cases(1, 4, [12]), ...cases(2, 3, [15]), ...cases(3, 4, [12]), ...cases(2, 3, [9]), ...cases(3, 4, [16])] },
};

/** Makes thirds and quarters take turns, so a session meets both and never gets the same order twice in a row. */
export function thirdsAndQuartersInTurn(): (question: ActivityQuestion) => string {
  let parts = 0;
  let key = "";
  return (question) => {
    const { d } = question["payload"] as BuildPartPayload;
    if (d !== parts) {
      parts = d;
      key = question.id;
    }
    return key;
  };
}

/** Why a tower of `cubes` is wrong; the most telling slip wins when two fit the same number. */
function slip({ n, d, total }: PartCase, cubes: number): string {
  const part = total / d;
  const right = part * n;
  if (n > 1 && cubes === part) return "onePart";
  if (cubes === total) return "allCubes";
  if (cubes === total - right) return "leftPart";
  if (cubes === d) return "bottomNumber";
  if (cubes === n) return "topNumber";
  if (Math.abs(cubes - right) === 1) return "near";
  return cubes < right ? "less" : "more";
}

export function buildPart(rng: Rng, tier: number): Ask {
  const level = PART_LEVELS[Math.min(3, Math.max(1, tier)) as 1 | 2 | 3];
  const order = level.cases[randInt(rng, 0, level.cases.length - 1)]!;
  const { n, d, total } = order;
  const tidy = level.help === "columns";
  // The loose heap lies on a narrower table than the pile beside the plates, so their layouts differ.
  const columns = tidy ? d : level.help === "plates" ? 6 : 5;
  const cells = Array.from({ length: tidy ? total : 30 }, (_, i) => i);
  const spots = tidy ? cells : shuffle(rng, cells).slice(0, total).sort((a, b) => a - b);

  const correctId = String((total / d) * n);
  const options = Array.from({ length: total }, (_, i) => String(i + 1)).map((id) => ({ id, label: id }));
  const misconception = Object.fromEntries(options.filter((o) => o.id !== correctId).map((o) => [o.id, slip(order, Number(o.id))]));
  const payload: BuildPartPayload = { help: level.help, total, n, d, spots, columns };
  return {
    game: "build-part",
    payload: { ...payload },
    correctId,
    options,
    prompt: "buildPart",
    vars: { n, d, total },
    misconception,
  };
}
