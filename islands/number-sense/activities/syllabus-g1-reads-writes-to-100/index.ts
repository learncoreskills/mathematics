import { type Rng } from "@learncoreskills/activity-kit";

import { keypadAsk, ri, tagWrong, type Ask } from "../../../../shared/world-games/common.js";
import { defineScriptedGame, type ScriptedAsk } from "../../../../shared/world-games/defineScripted.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria G1: write numbers to 100 on the digit pad. Tier 1 reads a rocket on a number line, tier 2 a number word or
// blocks, tier 3 blocks only (with 10 tens = 100 and numbers that end in a zero).

const swapDigits = (n: number): number => Number(String(n).split("").reverse().join(""));

/** Writes the number the child sees: a rocket, a word or blocks. The slips are tagged so a repeat is recognised. */
function write(rng: Rng, n: number, picture: unknown | undefined, expr: string, prompt: string, wrong: string, cue: ScriptedAsk["cue"]): ScriptedAsk {
  const base = keypadAsk(rng, n, prompt, {}, expr, { maxLen: 3, spread: 12 });
  const slips: [number, string][] = [];
  const swap = swapDigits(n);
  if (n < 100 && swap !== n && swap >= 10) slips.push([swap, "digits-reversed"]);
  if (n % 10 === 0) slips.push([n === 100 ? 10 : n / 10, "forgot-the-zero"]);
  const ask: Ask = tagWrong({ ...base, payload: { ...base.payload, ...(picture !== undefined && { picture }) } }, slips);
  return { ...ask, heading: "heading.rocket", right: "rw.right", wrong, cue: { ...cue, n } };
}

const blocks = (t: number, o: number): unknown => ({ kind: "blocks", th: 0, h: 0, t, o });

/** Rocket on a 10-wide stretch of the 0-100 line (60 ... 70); the child types the rocket's number. */
function onLine(rng: Rng): ScriptedAsk {
  const start = ri(rng, 1, 9) * 10;
  const hop = ri(rng, 1, 9);
  const ticks = Array.from({ length: 11 }, (_, i) => ({ label: i === 0 || i === 5 || i === 10 ? String(start + i) : "" }));
  return write(rng, start + hop, { kind: "line", ticks, marker: hop }, "🚀 = ?", "p.line", "rw.line.wrong", { b: start });
}

function fromBlocks(rng: Rng, n: number): ScriptedAsk {
  const t = Math.floor(n / 10);
  const o = n % 10;
  const wrong = n === 100 ? "rw.hundred.wrong" : o === 0 ? "rw.zero.wrong" : "rw.blocks.wrong";
  return write(rng, n, blocks(t, o), "?", "p.blocks", wrong, { t });
}

function fromWord(rng: Rng, n: number): ScriptedAsk {
  const wrong = n % 10 === 0 ? "rw.zero.wrong" : "rw.digits.wrong";
  return write(rng, n, undefined, `⟦w:${n}⟧`, "p.words", wrong, { t: Math.floor(n / 10) });
}

export default defineScriptedGame({
  manifest,
  strings: { en, fr },
  world: "ns",
  land: "G1",
  roll(tier, rng) {
    if (tier >= 3) {
      const roll = rng();
      // 10 tens = 100, tens with no ones (40), and ordinary numbers; the blocks stand alone, with no line to lean on.
      if (roll < 0.25) return fromBlocks(rng, 100);
      if (roll < 0.6) return fromBlocks(rng, ri(rng, 1, 9) * 10);
      return fromBlocks(rng, ri(rng, 11, 99));
    }
    if (tier === 2) {
      if (rng() < 0.55) return fromWord(rng, rng() < 0.2 ? ri(rng, 2, 9) * 10 : ri(rng, 21, 99));
      return fromBlocks(rng, ri(rng, 11, 99));
    }
    return onLine(rng);
  },
});
