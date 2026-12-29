import { ri, type Ask, type Level } from "./common.js";

// Climb the Gap (subtract within 20 by thinking addition, Zoomia): 13 − 8 is the climb from 8 up to 13. The child picks
// a ladder from 8 to the rest floor at 10, a ladder from 10 to 13, then says how many rungs the whole climb has.
// Tier 1: the floors are written and each chosen ladder is drawn rung by rung; 8 + ? = 13 is shown.
// Tier 2: bigger climbs, numbers only. Tier 3: the two end floors are blank, so the child reads them from 16 − 7.

export type ClimbVerdict = "right" | "ten" | "top" | "sum";

export const CLIMB_SLIPS: ClimbVerdict[] = ["ten", "top", "sum"];

/** The two ladders the child chose and the length of the whole climb. */
export interface Climb {
  first?: number;
  second?: number;
  total?: number;
}

/** `low` is the number taken away (bottom floor), `high` the number it is taken from (top floor). */
export function judgeClimb(low: number, high: number, climb: Climb): ClimbVerdict {
  if (climb.first !== 10 - low) return "ten";
  if (climb.second !== high - 10) return "top";
  return climb.total === high - low ? "right" : "sum";
}

export const climbTiers = (tier: number): { low: [number, number]; high: [number, number]; floors: boolean; rungs: boolean; prompt: string } =>
  tier <= 1
    ? { low: [6, 9], high: [11, 15], floors: true, rungs: true, prompt: "towerShow" }
    : tier === 2
      ? { low: [4, 8], high: [12, 17], floors: true, rungs: false, prompt: "towerGap" }
      : { low: [3, 8], high: [14, 18], floors: false, rungs: false, prompt: "towerBlind" };

export function towerClimb(rng: Parameters<typeof ri>[0], l: Level): Ask {
  const cfg = climbTiers(l.tier);
  const low = ri(rng, ...cfg.low);
  const high = ri(rng, ...cfg.high);
  const words = ["tower", "first", "second", "total", "rest", "rungs"];
  return {
    game: "towerclimb",
    payload: { low, high, floors: cfg.floors, rungs: cfg.rungs, words: Object.fromEntries(words.map((w) => [w, `§towerclimb.${w}`])) },
    correctId: "right",
    options: ["right", ...CLIMB_SLIPS].map((id) => ({ id, label: `§towerclimb.slip.${id}` })),
    prompt: cfg.prompt,
    vars: { a: high, b: low },
    title: "fl.towerclimb",
    misconception: Object.fromEntries(CLIMB_SLIPS.map((id) => [id, id])),
  };
}
