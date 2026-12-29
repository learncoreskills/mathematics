import { ri, type Ask, type Level } from "./common.js";

// Turbo Hopscotch (bridge the ten when adding, Zoomia): the child splits the number being added into two hops, so that
// hop 1 stops on the big square (the next ten), and writes where hop 2 ends.
// Tier 1: the small squares up to the big square are drawn, small numbers. Tier 2: no small squares, bigger numbers.
// Tier 3: the big square is blank too, so the child also names the next ten.

export type HopVerdict = "right" | "ten" | "whole" | "first" | "again" | "split" | "lostten" | "land";

/** The sum a + b, where b is one digit and crosses the next ten after a. */
export interface HopSum {
  a: number;
  b: number;
  /** True when the child also writes the number of the big square. */
  findTen: boolean;
}

/** What the child wrote: the big square (only read when `findTen`), the two hops and where they end. */
export interface HopEntry {
  ten: number;
  first: number;
  second: number;
  total: number;
}

export const nextTen = (a: number): number => Math.floor(a / 10) * 10 + 10;

export function judgeHopSplit({ a, b, findTen }: HopSum, { ten, first, second, total }: HopEntry): HopVerdict {
  if (findTen && ten !== nextTen(a)) return "ten";
  const gap = nextTen(a) - a;
  if (first !== gap) return first === b ? "whole" : "first";
  if (second !== b - gap) return second === b ? "again" : "split";
  if (total === a + b) return "right";
  return total === a + b - 10 ? "lostten" : "land";
}

export function hopSplit(rng: Parameters<typeof ri>[0], l: Level): Ask {
  const tens = l.tier <= 1 ? ri(rng, 1, 4) : ri(rng, 2, l.tier === 2 ? 7 : 8);
  // The last digit leaves 1 to 5 to the ten at tier 1 (few squares), 1 to 8 afterwards.
  const units = ri(rng, l.tier <= 1 ? 5 : 2, 9);
  const a = tens * 10 + units;
  const b = ri(rng, 10 - units + 1, 9);
  const findTen = l.tier >= 3;
  const slips: HopVerdict[] = [...(findTen ? (["ten"] as const) : []), "whole", "first", "again", "split", "lostten", "land"];
  const words = ["path", "start", "big", "end", "ten", "hop1", "hop2", "total", "empty", "digit", "erase", "keys", "slots"];
  return {
    game: "hopsplit",
    payload: {
      a,
      b,
      findTen,
      squares: l.tier <= 1,
      words: Object.fromEntries(words.map((w) => [w, `§hopsplit.${w}`])),
    },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§hopsplit.slip.${id}` })),
    prompt: findTen ? "hopsplitTen" : "hopsplit",
    vars: { a, b, ten: nextTen(a) },
    title: "fl.hopsplit",
    misconception: Object.fromEntries(slips.map((id) => [id, id])),
  };
}
