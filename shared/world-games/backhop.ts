import { ri, type Ask, type Level } from "./common.js";

// Back Over Ten Hop (subtract a one-digit number across a ten, Zoomia): the child sets the length of two hops back, so
// that hop 1 lands on the flag (the ten) and hop 2 uses up the rest, then writes where the rabbit stops.
// Tier 1: small squares drawn, small numbers. Tier 2: no small squares, bigger numbers.
// Tier 3: the flag is blank too, so the child also names the ten.

export type BackVerdict = "right" | "ten" | "whole" | "first" | "again" | "split" | "digits" | "tenoff" | "land";

/** The difference a - b, where b is one digit and bigger than the ones of a. */
export interface BackSum {
  a: number;
  b: number;
  /** True when the child also writes the number on the flag. */
  findTen: boolean;
}

/** What the child set: the flag (only read when `findTen`), the two hop lengths and where they end. */
export interface BackEntry {
  ten: number;
  first: number;
  second: number;
  end: number;
}

export const tenBelow = (a: number): number => Math.floor(a / 10) * 10;

export function judgeBackHop({ a, b, findTen }: BackSum, { ten, first, second, end }: BackEntry): BackVerdict {
  if (findTen && ten !== tenBelow(a)) return "ten";
  const gap = a - tenBelow(a);
  if (first !== gap) return first === b ? "whole" : "first";
  if (second !== b - gap) return second === b ? "again" : "split";
  if (end === a - b) return "right";
  // Counting hop 2 up from the ten: 52 - 7 answered 55 (the same as taking the small digit from the big one).
  if (end === tenBelow(a) + second) return "digits";
  return Math.abs(end - (a - b)) === 10 ? "tenoff" : "land";
}

export function backHop(rng: Parameters<typeof ri>[0], l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const tens = tier === 1 ? ri(rng, 2, 5) : ri(rng, tier === 2 ? 3 : 4, 9);
  const units = tier === 1 ? ri(rng, 1, 4) : ri(rng, 2, tier === 2 ? 7 : 8);
  const a = tens * 10 + units;
  const b = ri(rng, units + 1, 9);
  const findTen = tier === 3;
  const slips: BackVerdict[] = [...(findTen ? (["ten"] as const) : []), "whole", "first", "again", "split", "digits", "tenoff", "land"];
  const words = ["path", "start", "flag", "end", "ten", "hop1", "hop2", "more", "less", "empty", "digit", "erase", "keys", "slots"];
  return {
    game: "backhop",
    payload: {
      a,
      b,
      findTen,
      squares: tier === 1,
      words: Object.fromEntries(words.map((w) => [w, `§backhop.${w}`])),
    },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§backhop.slip.${id}` })),
    prompt: findTen ? "backhopTen" : "backhop",
    vars: { a, b },
    title: "fl.backhop",
    misconception: Object.fromEntries(slips.map((id) => [id, id])),
  };
}
