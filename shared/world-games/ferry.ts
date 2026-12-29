import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, type Ask, type Level } from "./common.js";

// Fill the Ferry (K): a ferry takes ten. Some friends are aboard; the child calls exactly the partner that makes 10.
// The child decides how many before anyone boards, so filling until it is full is not possible.
// Tier 1: riders sit in two rows of five, so the empty seats can be counted. Tier 2: riders stand about the deck, no
// seats to count. In both, once the ferry is full the child names how many they called.
// Tier 3: the cabin is shut and a flag shows the number; the child names the partner. Answer: that number.

const FRIENDS = ["🦀", "🐢", "🐧", "🐸"] as const;

/** Riders aboard, per tier. */
export const FERRY_ABOARD = [
  [5, 9],
  [2, 8],
  [1, 9],
] as const;

const MODES = ["seats", "crowd", "flag"] as const;

/** Places a rider can stand on the open deck: four across, three down. */
const DECK = 12;

function slip(n: number, aboard: number): string {
  if (n === aboard) return "same";
  if (n === 10) return "all";
  return n < 10 - aboard ? "less" : "more";
}

export function ferry(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const [lo, hi] = FERRY_ABOARD[tier - 1]!;
  const span = hi - lo + 1;
  // Cut into slices so that neighbouring seeds, such as 1 and 2, roll different numbers.
  const aboard = lo + (Math.floor(rng() * span * 7) % span);
  const mode = MODES[tier - 1]!;
  const correctId = String(10 - aboard);
  const numbers = Array.from({ length: 10 }, (_, i) => String(i + 1));
  // With the ramp, a full ferry is followed by "how many did you call?": a wrong name there is sent as "n<number>".
  const misnamed = mode === "flag" ? [] : numbers.filter((n) => n !== correctId).map((n) => ({ id: `n${n}`, label: `§fy.said ${n}` }));
  const options = [...numbers.map((id) => ({ id, label: id })), ...misnamed];
  return {
    game: "ferry",
    payload: {
      mode,
      aboard,
      icon: pick(rng, FRIENDS),
      deck: shuffle(rng, Array.from({ length: DECK }, (_, i) => i)).slice(0, aboard),
      words: {
        ferry: "§fy.ferry",
        seat: "§fy.seat",
        taken: "§fy.taken",
        empty: "§fy.empty",
        rider: "§fy.rider",
        flag: "§fy.flag",
        friend: "§fy.friend",
        ramp: "§fy.ramp",
        onRamp: "§fy.onRamp",
        pier: "§fy.pier",
        call: "§fy.call",
        how: mode === "flag" ? "§fy.how.flag" : "§fy.how.ramp",
        full: "§fy.full",
        ask: "§fy.ask",
        said: "§fy.said",
        and: "§fy.and",
        make: "§fy.make",
      },
    },
    correctId,
    options,
    prompt: `ferry.${mode}`,
    vars: { a: aboard },
    title: "op.ferry",
    misconception: Object.fromEntries(options.filter((o) => o.id !== correctId).map((o) => [o.id, o.id.startsWith("n") ? "named" : slip(Number(o.id), aboard)])),
  };
}
