import { pick, ri, type Ask, type Level } from "./common.js";

// Hundred Grid Cruise (10 more, 10 less, Zoomia): a boat waits on a number of a hundred chart whose numbers are under
// fog. The child steers the boat and then writes the number of the square where it stops.
// Tier 1: the boat's own row of numbers is written. Tier 2: only the boat's number, and it may end its row (50, 70).
// Tier 3: the trip is already done; the child sails back to where it began and writes that number.

export type CruiseVerdict = "right" | "way" | "side" | "rows" | "name";

export const CRUISE_SLIPS: CruiseVerdict[] = ["way", "side", "rows", "name"];

/** Where the boat stopped, counted from its first square, and the number the child wrote. */
export interface Cruise {
  rows: number;
  cols: number;
  written: number;
}

/** `rows` is the move wanted: 1 is one row down (bigger numbers), -1 one row up. `target` is the number there. */
export function judgeCruise(rows: number, target: number, cruise: Cruise): CruiseVerdict {
  if (cruise.cols !== 0) return "side";
  if (cruise.rows === -rows) return "way";
  if (cruise.rows !== rows) return "rows";
  return cruise.written === target ? "right" : "name";
}

export function gridCruise(rng: Parameters<typeof ri>[0], l: Level): Ask {
  const more = pick(rng, [true, false]);
  const back = l.tier >= 3;
  // The way the boat has to be steered: forward trips follow the words, a trip home goes the other way.
  const rows = more !== back ? 1 : -1;
  // The boat's square and the square it must reach are both two-digit numbers, or 2 to 9 just above them.
  const lo = rows === 1 ? 10 : 12;
  const hi = rows === 1 ? 89 : 99;
  let start = ri(rng, lo, hi);
  // Tier 2 often starts at the end of a row, where the row's name changes (50 is in the row of 41).
  if (l.tier === 2 && ri(rng, 0, 3) === 0) start = ri(rng, 2, rows === 1 ? 8 : 9) * 10;
  const words = ["grid", "boat", "up", "down", "left", "right", "number", "erase", "fog", "arrived"];
  return {
    game: "gridcruise",
    payload: {
      start,
      rows,
      showRow: l.tier <= 1,
      arrived: back,
      words: Object.fromEntries(words.map((w) => [w, `§gridcruise.${w}`])),
    },
    correctId: "right",
    options: ["right", ...CRUISE_SLIPS].map((id) => ({ id, label: `§gridcruise.slip.${id}` })),
    prompt: `${back ? "cruiseHome" : "cruise"}${more ? "More" : "Less"}`,
    vars: { n: start },
    title: "fl.gridcruise",
    misconception: Object.fromEntries(CRUISE_SLIPS.map((id) => [id, id])),
  };
}
