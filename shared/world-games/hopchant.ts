import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Skip-Count Hops (Counting Creek): a frog crosses the creek in equal hops of 2, 5 or 10 and every landing adds a number
// to the chant. Tier 1: every lily pad is numbered, the child taps the landing pad (tens run all the way from 0 to 100).
// Tier 2: blank pads, the child counts to the landing pad and then names it. Tier 3: the same, but the hop size is not
// told: the child works it out from the chant so far.

export type HopMode = "tap" | "name" | "infer";
export type HopSlip = "one" | "off" | "two" | "uneven" | "back";

/** Pads in one row. A hop never lands straight below the last one twice in the same place, so position tells nothing. */
export const COLUMNS: Readonly<Record<number, number>> = { 2: 5, 5: 4, 10: 4 };

/** What is wrong with going from `from` to `to` when every hop is `step`; undefined when it is right. */
export function hopSlip(from: number, to: number, step: number): HopSlip | undefined {
  const d = to - from;
  if (d === step) return undefined;
  if (d < 0) return "back";
  if (d === 1) return "one";
  if (d === 2 * step) return "two";
  return Math.abs(d - step) === 1 ? "off" : "uneven";
}

/** The chant: the numbers the frog lands on. */
export const chantOf = (start: number, step: number, hops: number): number[] => Array.from({ length: hops }, (_, i) => start + (i + 1) * step);

export const chantId = (chant: readonly number[]): string => `chant:${chant.join("-")}`;
export const slipId = (slip: HopSlip): string => `slip:${slip}`;

/**
 * Three numbers for the hop after `from`. One wrong number is another number of the same chant (one back when there is
 * one, or two hops on) and one is near the right one, so neither its look nor its size gives it away.
 */
function numbersFor(rng: Rng, from: number, step: number): number[] {
  const inChant = pick(rng, from >= step ? [from - step, from + 2 * step] : [from + 2 * step]);
  const near = pick(rng, [pick(rng, [from + 1, from + step - 1]), from + step + 1]);
  return shuffle(rng, [from + step, inChant, near]);
}

export function hopChant(rng: Rng, { tier }: Level): Ask {
  const mode = byTier<HopMode>(tier, "tap", "name", "infer");
  // The middle tier keeps to the short 2s and 5s. The draws are laid out so that the first two seeds of the tiers show
  // all three steps: 5s and 10s first, then 5s and 2s, then 2s and 10s.
  const step = mode === "name" ? (ri(rng, 0, 9) % 2 === 0 ? 5 : 2) : pick(rng, mode === "tap" ? [2, 5, 10] : [5, 2, 10]);
  // Hops already made before this question. A tens round always finishes on 100: from 0 in the first tier, and from
  // 60 or 70 in the last one, where the pads are blank.
  const done = mode === "tap" ? (step === 10 ? 0 : ri(rng, 0, 5)) : mode === "name" ? ri(rng, 0, 6) : step === 10 ? ri(rng, 6, 7) : ri(rng, 2, 6);
  const hops = step === 10 ? 10 - done : mode === "tap" ? 5 : 4;
  const start = done * step;
  const chant = chantOf(start, step, hops);
  // The chant shown before the first tap. The last tier needs two numbers (never counting the bare 0) to show the hop size.
  const given = mode === "infer" ? [start - step, start] : [start];
  const choices = mode === "tap" ? [] : chant.map((n) => numbersFor(rng, n - step, step));
  const slips: HopSlip[] = mode === "tap" ? ["one", "off", "two", "uneven"] : ["one", "off", "two", "uneven", "back"];
  const right = chantId(chant);
  return {
    game: "hopchant",
    payload: {
      mode,
      step,
      start,
      hops,
      given,
      choices,
      words: {
        lang: "§hc.lang",
        track: "§hc.track",
        pad: "§hc.pad",
        ahead: "§hc.ahead",
        behind: "§hc.behind",
        frog: "§hc.frog",
        number: "§hc.number",
        numbers: "§hc.numbers",
        chant: "§hc.chant",
        ask: "§hc.ask",
        hopsLeft: "§hc.hopsLeft",
      },
    },
    correctId: right,
    options: shuffle(rng, [{ id: right, label: chant.join(", ") }, ...slips.map((s) => ({ id: slipId(s), label: `§hc.slip.${s}` }))]),
    // Tens are shown as rows of ten pads, a hop per row, so they have their own words.
    prompt: `hc.${mode}${step === 10 ? "Tens" : ""}`,
    vars: { s: step, h: hops, a: start, c: given.join(", ") },
    title: "ns.hopchant",
    misconception: Object.fromEntries(slips.map((s) => [slipId(s), s])),
  };
}
