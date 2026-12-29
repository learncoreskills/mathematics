import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { opts, pick, pickAsk, ri, tagWrong } from "../../../../shared/world-games/common.js";
import { defineScriptedGame, type ScriptedAsk } from "../../../../shared/world-games/defineScripted.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria G1: a hungry crocodile (tiers 1-2) and balloons (tier 3). Compare two-digit numbers tens first.

const tens = (n: number): number => Math.floor(n / 10);
const ones = (n: number): number => n % 10;
const signOf = (a: number, b: number): string => (a < b ? "<" : a > b ? ">" : "=");

/** What to say when the child looks again: tens decide when the tens differ, else the ones do. */
function reason(a: number, b: number): Pick<ScriptedAsk, "wrong" | "right" | "cue"> {
  const [big, small] = a > b ? [a, b] : [b, a];
  if (a === b) return { wrong: "cmp.same.wrong", right: "cmp.same.right", cue: {} };
  if (tens(a) !== tens(b)) return { wrong: "cmp.tens.wrong", right: "cmp.right", cue: { big: tens(big), small: tens(small), bigNum: big, smallNum: small } };
  return { wrong: "cmp.ones.wrong", right: "cmp.right", cue: { big: ones(big), small: ones(small), bigNum: big, smallNum: small } };
}

/** Two different numbers (or, sometimes, the same one twice). */
function pair(rng: Rng, lo: number, hi: number, equal: boolean, trap: boolean): [number, number] {
  const a = ri(rng, lo, hi);
  if (equal) return [a, a];
  for (let tries = 0; tries < 200; tries++) {
    let b = ri(rng, lo, hi);
    // A reversal such as 57 and 75, or a bigger tens digit with a smaller ones digit such as 82 and 79.
    if (trap && tries < 100) b = rng() < 0.5 && tens(a) !== ones(a) ? ones(a) * 10 + tens(a) : (ri(rng, tens(lo), tens(hi)) * 10 + ri(rng, 0, 9));
    if (b >= lo && b <= hi && b !== a) return [a, b];
  }
  return [a, a === hi ? a - 1 : a + 1];
}

function sign(rng: Rng, a: number, b: number): ScriptedAsk {
  const answer = signOf(a, b);
  const base = pickAsk(rng, answer, ["<", ">", "="].filter((s) => s !== answer), "p.sign", {}, { kind: "text", text: `${a}   🐊   ${b}` });
  // The usual slip: the ones digits are compared first (47 > 39 read as 7 < 9).
  const slip = tens(a) !== tens(b) && ones(a) !== ones(b) ? signOf(ones(a), ones(b)) : "";
  const ask = slip !== "" && slip !== answer ? tagWrong(base, [[slip, "compared-ones-first"]]) : base;
  return { ...ask, heading: "heading.croc", ...reason(a, b) };
}

function duel(a: number, b: number): ScriptedAsk {
  return {
    game: "duel",
    payload: { a: { label: String(a) }, b: { label: String(b) }, ask: "bigger", allowEqual: true },
    correctId: a === b ? "eq" : a > b ? "a" : "b",
    options: opts(["a", "b", "eq"]),
    prompt: "p.duel",
    vars: {},
    heading: "heading.balloons",
    ...reason(a, b),
  };
}

/** Three numbers; the biggest or smallest is picked. Two or three share a tens digit. */
function three(rng: Rng): ScriptedAsk {
  const t = ri(rng, 2, 9);
  const trap = rng() < 0.4;
  let nums: number[];
  if (trap) {
    // 29, 31, 34: the number with the biggest ones digit has the fewest tens.
    const [x, y] = shuffle(rng, [0, 1, 2, 3, 4, 5, 6]).slice(0, 2) as [number, number];
    nums = [(t - 1) * 10 + ri(rng, 7, 9), t * 10 + x, t * 10 + y];
  } else {
    nums = shuffle(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3).map((o) => t * 10 + o);
  }
  const smallest = rng() < 0.4;
  const win = smallest ? Math.min(...nums) : Math.max(...nums);
  const labels = shuffle(rng, nums.map(String));
  const base = { game: "pick" as const, payload: { options: opts(labels) }, correctId: String(win), options: opts(labels), heading: "heading.balloons", vars: {} };
  if (trap) {
    const oddTens = t - 1;
    return { ...base, prompt: smallest ? "p.small3" : "p.big3", wrong: "cmp.tens.wrong", right: smallest ? "cmp.small3.right" : "cmp.big3.right", cue: { big: t, small: oddTens, win } };
  }
  return { ...base, prompt: smallest ? "p.small3" : "p.big3", wrong: smallest ? "cmp.small3.ones.wrong" : "cmp.big3.ones.wrong", right: smallest ? "cmp.small3.right" : "cmp.big3.right", cue: { t, win } };
}

export default defineScriptedGame({
  manifest,
  strings: { en, fr },
  world: "ns",
  land: "G1",
  look: { style: "balloon" },
  roll(tier, rng) {
    if (tier >= 3) return three(rng);
    if (tier === 2) {
      const [a, b] = pair(rng, 10, 99, rng() < 0.2, rng() < 0.5);
      return sign(rng, a, b);
    }
    const [a, b] = pair(rng, 10, 49, rng() < 0.2, rng() < 0.3);
    return pick(rng, [sign, (_: Rng, x: number, y: number) => duel(x, y)])(rng, a, b);
  },
});
