import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { opts, ri } from "../../../../shared/world-games/common.js";
import { defineScriptedGame, type ScriptedAsk } from "../../../../shared/world-games/defineScripted.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria G1: a jar of buttons. Tier 1 groups them in tens, tier 2 leaves them scattered, tier 3 compares guesses.

const BUTTON = "🔘";
const BANDS = [0, 10, 20, 30, 40, 50];
const nearestTen = (n: number): number => Math.round(n / 10) * 10;

/** A jar size from 10 to 49 that is clearly nearer one ten than the other (never ends in 4, 5 or 6). */
function jarSize(rng: Rng): number {
  for (;;) {
    const n = ri(rng, 10, 49);
    if (![4, 5, 6].includes(n % 10)) return n;
  }
}

const words = (n: number): Pick<ScriptedAsk, "right" | "wrong" | "cue"> => ({ right: "est.right", wrong: "est.wrong", cue: { band: nearestTen(n) } });

/** Hop on a 0-50 line, in 10-wide bands, to the ten the jar is closest to. */
function hop(n: number, picture: unknown, prompt: string): ScriptedAsk {
  const answer = nearestTen(n);
  const near = BANDS.filter((b) => b !== answer && Math.abs(b - answer) === 10);
  return {
    game: "hop",
    payload: { ticks: BANDS.map((b) => ({ id: String(b), label: String(b) })), start: 0, picture },
    correctId: String(answer),
    options: opts([String(answer), ...near.map(String)]),
    prompt,
    vars: {},
    heading: "heading.jar",
    ...words(n),
  };
}

/** Two guesses: one within 5 of the jar, one far off. The child picks the better one. */
function betterGuess(rng: Rng, n: number): ScriptedAsk {
  const close = n + ri(rng, -4, 4);
  let far = n + (rng() < 0.5 ? -1 : 1) * ri(rng, 9, 20);
  if (far < 1) far = n + ri(rng, 9, 20);
  const labels = shuffle(rng, [String(close), String(far)]);
  return {
    game: "pick",
    payload: { options: opts(labels), picture: { kind: "dots", count: n, emoji: BUTTON } },
    correctId: String(close),
    options: opts(labels),
    prompt: "p.better",
    vars: {},
    heading: "heading.guess",
    ...words(n),
  };
}

/** Type any estimate within 5 of the real number. */
function closeEnough(rng: Rng, n: number): ScriptedAsk {
  const decoys = shuffle(rng, [n + ri(rng, 8, 14), Math.max(0, n - ri(rng, 8, 14)), n + ri(rng, 15, 25)]).map(String);
  return {
    game: "keypad",
    payload: { expr: "≈ ?", allowNeg: false, allowDot: false, maxLen: 2, picture: { kind: "dots", count: n, emoji: BUTTON } },
    correctId: String(n),
    options: opts(shuffle(rng, [String(n), ...decoys])),
    prompt: "p.typed",
    vars: {},
    rule: { kind: "between", lo: n - 6, hi: n + 6 },
    heading: "heading.guess",
    ...words(n),
  };
}

export default defineScriptedGame({
  manifest,
  strings: { en, fr },
  world: "ns",
  land: "G1",
  roll(tier, rng) {
    const n = jarSize(rng);
    if (tier >= 3) return rng() < 0.5 ? betterGuess(rng, n) : closeEnough(rng, n);
    if (tier === 2) return hop(n, { kind: "dots", count: n, emoji: BUTTON }, "p.hopDots");
    return hop(n, { kind: "blocks", th: 0, h: 0, t: Math.floor(n / 10), o: n % 10 }, "p.hopBlocks");
  },
});
