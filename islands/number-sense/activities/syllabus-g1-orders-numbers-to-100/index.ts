import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { opts, pick, ri } from "../../../../shared/world-games/common.js";
import { defineScriptedGame, type ScriptedAsk } from "../../../../shared/world-games/defineScripted.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria G1: number cards on a train. Tier 1 puts 3 cards to 20 in order, tier 2 four cards to 99, tier 3 five
// cards biggest to smallest. From tier 2 some rounds ask which number fits the empty carriage.

/** 38 -> 83 (digits swapped); undefined when the swap is not a different two-digit number. */
function swapped(n: number): number | undefined {
  const s = String(n);
  if (s.length !== 2 || s[0] === s[1] || s[1] === "0") return undefined;
  return Number(`${s[1]}${s[0]}`);
}

/** `k` distinct numbers from lo..hi; with `withSwap` two of them are digit-swapped (38 and 83). */
function cards(rng: Rng, lo: number, hi: number, k: number, withSwap: boolean): number[] {
  const out = new Set<number>();
  if (withSwap) {
    for (let tries = 0; tries < 100 && out.size === 0; tries++) {
      const a = ri(rng, Math.max(lo, 10), Math.min(hi, 99));
      const b = swapped(a);
      if (b !== undefined && b >= lo && b <= hi) {
        out.add(a);
        out.add(b);
      }
    }
  }
  while (out.size < k) out.add(ri(rng, lo, hi));
  return shuffle(rng, [...out]);
}

/** The two cards to ask about after a miss: a digit-swapped pair when there is one, else the closest pair. */
function askPair(rng: Rng, nums: number[]): [number, number] {
  const sorted = [...nums].sort((a, b) => a - b);
  let best: [number, number] = [sorted[0]!, sorted[1]!];
  for (let i = 0; i + 1 < sorted.length; i++) if (sorted[i + 1]! - sorted[i]! < best[1] - best[0]) best = [sorted[i]!, sorted[i + 1]!];
  const swap = sorted.find((n) => swapped(n) !== undefined && sorted.includes(swapped(n)!));
  const pair: [number, number] = swap === undefined ? best : [Math.min(swap, swapped(swap)!), Math.max(swap, swapped(swap)!)];
  return rng() < 0.5 ? pair : [pair[1], pair[0]];
}

function train(rng: Rng, lo: number, hi: number, k: number, dir: "asc" | "desc", withSwap: boolean): ScriptedAsk {
  const nums = cards(rng, lo, hi, k, withSwap);
  const sorted = [...nums].sort((a, b) => (dir === "asc" ? a - b : b - a));
  const [x, y] = askPair(rng, nums);
  const labels = nums.map(String);
  return {
    game: "order",
    payload: { items: opts(labels), dir },
    correctId: sorted.join(","),
    options: opts([sorted.join(","), [...sorted].reverse().join(","), shuffle(rng, sorted).join(",")]),
    prompt: dir === "asc" ? "p.asc" : "p.desc",
    vars: {},
    heading: "heading.train",
    right: "or.right",
    wrong: "or.small.wrong",
    cue: { x, y },
  };
}

/** A row in order with one empty carriage; which number fits? */
function gap(rng: Rng, length: 3 | 5): ScriptedAsk {
  let row: number[];
  if (length === 3) {
    const lo = ri(rng, 10, 79);
    const hi = lo + ri(rng, 8, 20);
    row = [lo, ri(rng, lo + 3, hi - 3), hi];
  } else {
    row = [ri(rng, 1, 40)];
    for (let i = 1; i < 5; i++) row.push(row[i - 1]! + ri(rng, 3, 14));
  }
  const at = length === 3 ? 1 : ri(rng, 1, 3);
  const answer = row[at]!;
  const [lo, hi] = [row[at - 1]!, row[at + 1]!];
  const fits = (n: number): boolean => n > lo && n < hi;
  const swap = swapped(answer);
  // Digit-swapped first (38 for 83), then numbers outside the gap; the neighbours themselves are the last resort.
  const pool = [...(swap !== undefined ? [swap] : []), ...shuffle(rng, [lo - ri(rng, 1, 6), hi + ri(rng, 1, 9), hi + ri(rng, 10, 20)]), lo, hi];
  const wrong = [...new Set(pool.filter((n) => n >= 1 && n <= 100 && !fits(n) && n !== answer))].slice(0, 2);
  const labels = shuffle(rng, [answer, ...wrong].map(String));
  return {
    game: "pick",
    payload: { options: opts(labels), picture: { kind: "text", text: row.map((n, i) => (i === at ? "?" : String(n))).join(", ") } },
    correctId: String(answer),
    options: opts(labels),
    prompt: "p.gap",
    vars: {},
    heading: "heading.train",
    right: "or.gap.right",
    wrong: "or.gap.wrong",
    cue: { lo, hi, n: answer },
  };
}

export default defineScriptedGame({
  manifest,
  strings: { en, fr },
  world: "ns",
  land: "G1",
  look: { vehicle: "🚂" },
  roll(tier, rng) {
    if (tier >= 3) return rng() < 0.35 ? gap(rng, 5) : train(rng, 1, 100, 5, "desc", rng() < 0.7);
    if (tier === 2) return rng() < 0.35 ? gap(rng, 3) : train(rng, 10, 99, 4, pick(rng, ["asc", "desc"] as const), rng() < 0.4);
    return train(rng, 1, 20, 3, pick(rng, ["asc", "desc"] as const), false);
  },
});
