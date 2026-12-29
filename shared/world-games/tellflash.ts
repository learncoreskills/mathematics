import type { Rng } from "@learncoreskills/activity-kit";

import { opts, ri, tagWrong, type Ask, type Level } from "./common.js";

// Window Flash (K): ten windows (two floors of 5) flash for a moment, then the child tells both parts of ten.
// Tier 1: 6 to 9 as a full top floor and some more, tell "5 and how many more" and how many are dark. Tier 2: 3 to 9,
// top floor first. Tier 3: 6 to 9, the bottom floor fills first, with a short flash. Tier 4: 4 to 9 in pairs (one above
// the other) that may stand apart. Tier 5: 4 to 7 in an uneven pattern of singles and twos.

export type TellAsk = "more" | "lit" | "dark";

const TEN = Array.from({ length: 10 }, (_, i) => i);
const BOTTOM_FIRST = [5, 6, 7, 8, 9, 0, 1, 2, 3, 4];

/** `n` windows as whole columns (pairs) anywhere, plus one single window in another column when `n` is odd. */
function pairs(rng: Rng, n: number): number[] {
  const free = [0, 1, 2, 3, 4];
  const column = (): number => free.splice(ri(rng, 0, free.length - 1), 1)[0]!;
  const lit = Array.from({ length: Math.floor(n / 2) }, column).flatMap((c) => [c, c + 5]);
  if (n % 2 === 1) lit.push(column() + 5 * ri(rng, 0, 1));
  return lit;
}

/**
 * `n` windows in an uneven pattern of singles and twos: both floors have some lit and some dark, no three lit sit side
 * by side, and at least two have no lit partner above or below.
 */
function uneven(rng: Rng, n: number): number[] {
  for (;;) {
    const left = [...TEN];
    const lit = Array.from({ length: n }, () => left.splice(ri(rng, 0, left.length - 1), 1)[0]!);
    const top = lit.filter((i) => i < 5).length;
    const floorsMixed = [top, n - top].every((k) => k >= 1 && k <= 4);
    const three = lit.some((i) => i % 5 <= 2 && lit.includes(i + 1) && lit.includes(i + 2));
    const unpaired = lit.filter((i) => !lit.includes((i + 5) % 10)).length;
    if (floorsMixed && !three && unpaired >= 2) return lit;
  }
}

/** A full top floor and 1 to 4 more below, counted from the left or the right: eight different frames. */
function fiveAndMore(rng: Rng): number[] {
  // 60 is a multiple of 4, so each count is equally likely.
  const more = 1 + (ri(rng, 0, 59) % 4);
  const start = ri(rng, 0, 1) === 1 ? 10 - more : 5;
  return [...TEN.slice(0, 5), ...TEN.slice(start, start + more)];
}

/** Lit windows (0-4 top floor, 5-9 bottom floor) for a tier. */
function windows(rng: Rng, tier: number): number[] {
  if (tier === 1) return fiveAndMore(rng);
  if (tier === 2) return TEN.slice(0, ri(rng, 3, 9));
  if (tier === 3) return BOTTOM_FIRST.slice(0, ri(rng, 6, 9));
  return tier === 4 ? pairs(rng, ri(rng, 4, 9)) : uneven(rng, ri(rng, 4, 7));
}

export const tellId = (first: number, dark: number): string => `L${String(first)}D${String(dark)}`;

export function tellFlash(rng: Rng, l: Level): Ask {
  const tier = Math.min(5, Math.max(1, l.tier));
  // Each tier reads its own stretch of the seeded stream, and nearby seeds can start alike.
  for (let skip = 0; skip < 31 + (tier - 1) * 223; skip++) ri(rng, 0, 1);
  const lit = windows(rng, tier).sort((a, b) => a - b);
  const n = lit.length;
  const dark = 10 - n;
  const asks: TellAsk[] = [tier === 1 ? "more" : "lit", "dark"];
  const first = tier === 1 ? n - 5 : n;

  const values = Array.from({ length: 11 }, (_, i) => i);
  const options = opts(values.flatMap((a) => values.map((b) => tellId(a, b))));
  const correctId = tellId(first, dark);
  const ask: Ask = {
    game: "tellflash",
    payload: {
      lit,
      asks,
      ms: [2500, 2200, 1600, 2000, 1800][tier - 1]!,
      words: {
        look: "§tellflash.look",
        again: "§tellflash.again",
        shown: "§tellflash.shown",
        hidden: "§tellflash.hidden",
        more: "§tellflash.more",
        lit: "§tellflash.lit",
        dark: "§tellflash.dark",
        number: "§tellflash.number",
        done: "§tellflash.done",
        and: "§tellflash.and",
        make: "§tellflash.make",
      },
    },
    correctId,
    options,
    prompt: tier === 1 ? "tellFlashMore" : "tellFlash",
    vars: {},
    title: "pv.tellflash",
  };

  const slip = (a: number, b: number): string => {
    if (a === dark && b === first) return "swapped";
    if (tier === 1 && a === n) return "allTold";
    if (a !== first && b !== dark) return "bothParts";
    return a !== first ? "litPart" : "darkPart";
  };
  const wrong: [string, string][] = [];
  for (const a of values) for (const b of values) if (tellId(a, b) !== correctId) wrong.push([tellId(a, b), slip(a, b)]);
  return tagWrong(ask, wrong);
}
