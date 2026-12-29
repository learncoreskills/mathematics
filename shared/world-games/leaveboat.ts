import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, tagWrong, uniqOpts, type Ask, type Level } from "./common.js";

/**
 * Leave Exactly: the creek boat is too full, and the child makes animals hop off until exactly the asked number stays.
 * Tier 1: leave 1 to 4 of one animal, with dots on the request. Tier 2: leave 5 to 9, numeral only. Tier 3: two kinds
 * mixed on the seats, each with its own number. The number that must hop off is never the number asked, so "take that
 * many away" never wins. The answer is the count left on the boat of each kind (`3` or `4,2`).
 */
export const BOAT_RIDERS = { duck: "🦆", frog: "🐸", turtle: "🐢" } as const;
export type BoatRider = keyof typeof BOAT_RIDERS;

const KINDS = ["duck", "frog", "turtle"] as const;
const PAIRS: readonly [BoatRider, BoatRider][] = [["duck", "frog"], ["frog", "turtle"], ["turtle", "duck"]];

const upTo = (n: number): number[] => Array.from({ length: n + 1 }, (_, i) => i);

export function leaveboat(rng: Rng, { tier }: Level): Ask {
  const riders: BoatRider[] = tier >= 3 ? [...pick(rng, PAIRS)] : [pick(rng, KINDS)];
  const wants: number[] = [];
  const starts: number[] = [];
  for (const [i] of riders.entries()) {
    const range = tier <= 1 ? [1, 2, 3, 4] : tier === 2 ? [5, 6, 7, 8, 9] : [2, 3, 4, 5];
    const want = pick(rng, range.filter((n) => i === 0 || n !== wants[0]));
    const most = tier >= 3 ? 3 : 4;
    const extra = pick(rng, Array.from({ length: most }, (_, k) => k + 1).filter((n) => n !== want));
    wants.push(want);
    starts.push(want + extra);
  }
  const seated = starts.flatMap((n, kind) => Array.from({ length: n }, () => kind));
  // Two kinds sit mixed up, so each one has to be picked out and counted.
  const seats = riders.length === 1 ? seated : shuffle(rng, seated);
  const correct = wants.join(",");

  const slips: [string, string][] = [];
  if (riders.length === 1) {
    const [want, start] = [wants[0]!, starts[0]!];
    for (const n of upTo(start)) {
      if (n === want) continue;
      let tag: string;
      if (n === start) tag = "untouched";
      else if (n === start - want) tag = "took-n";
      else if (n === want + 1) tag = "one-over";
      else if (n === want - 1) tag = "one-short";
      else tag = n > want ? "too-many" : "too-few";
      slips.push([String(n), tag]);
    }
  } else {
    const [a, b, sa, sb] = [wants[0]!, wants[1]!, starts[0]!, starts[1]!];
    for (const x of upTo(sa)) {
      for (const y of upTo(sb)) {
        if (x === a && y === b) continue;
        let tag: string;
        if (x === sa && y === sb) tag = "untouched";
        else if (x === sa - a && y === sb - b) tag = "took-n";
        else if (x === b && y === a) tag = "swapped";
        else if (x === a || y === b) tag = x < a || y < b ? "kind-short" : "kind-over";
        else if (x < a && y < b) tag = "too-few";
        else if (x > a && y > b) tag = "too-many";
        else tag = "mixed";
        slips.push([`${String(x)},${String(y)}`, tag]);
      }
    }
  }

  const question: Ask = {
    game: "leaveboat",
    payload: {
      riders: riders.map((rider, i) => ({
        emoji: BOAT_RIDERS[rider],
        want: wants[i]!,
        words: { want: `§boat.want.${rider}`, off: `§boat.off.${rider}`, back: `§boat.back.${rider}` },
      })),
      seats,
      dots: tier <= 1,
      words: {
        say: "§boat.say",
        boat: "§boat.boat",
        water: "§boat.water",
        left: "§boat.left",
        returned: "§boat.returned",
        check: "§boat.check",
      },
    },
    correctId: correct,
    options: uniqOpts([correct, ...slips.map(([id]) => id)]),
    prompt: riders.length === 1 ? `boat.${riders[0]!}` : `boat2.${riders[0]!}`,
    vars: wants.length === 1 ? { n: wants[0]! } : { a: wants[0]!, b: wants[1]! },
    title: "ns.leaveboat",
  };
  return tagWrong(question, slips);
}
