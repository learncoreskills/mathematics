import { pick, ri, type Ask, type Level } from "./common.js";

// Frog Hop Gap (missing addend or result, G1): start + hop = flag. The main round hides the hop (the child sets the
// size of the jump); the other hides where the frog lands. Tier 1: within 10, every lily pad is numbered. Tier 2: teen
// pads, only the landmark numbers are written. Tier 3: no pads to count, and the hop crosses ten.

export type FrogMode = "hop" | "end";
export type FrogPads = "all" | "marks" | "none";

/** A hop is never larger than this, so the hop choices are 1..10 in every tier. */
const HOPS = 10;

/** Two rounds in three ask for the hop. */
const MODES: readonly FrogMode[] = ["hop", "hop", "end"];

function numbers(rng: Parameters<typeof ri>[0], tier: number): { start: number; hop: number; flag: number } {
  if (tier <= 1) {
    const start = ri(rng, 2, 8);
    const hop = ri(rng, 2, 10 - start);
    return { start, hop, flag: start + hop };
  }
  if (tier === 2) {
    const flag = ri(rng, 11, 20);
    const hop = ri(rng, 3, 9);
    return { start: flag - hop, hop, flag };
  }
  const start = ri(rng, 3, 9);
  const hop = ri(rng, Math.max(3, 11 - start), 9);
  return { start, hop, flag: start + hop };
}

/** The likely slip behind a wrong number. */
function slip(mode: FrogMode, n: number, answer: number, start: number, hop: number, flag: number): string {
  if (mode === "hop" && n === flag) return "hop-flag";
  if (mode === "hop" && n === flag + start) return "hop-added";
  if (mode === "end" && n === Math.abs(start - hop)) return "end-back";
  if (mode === "end" && (n === start || n === hop)) return "end-part";
  if (Math.abs(n - answer) === 1) return "one-off";
  return `${mode}-${n < answer ? "short" : "long"}`;
}

export function frogPond(rng: Parameters<typeof ri>[0], l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const mode = pick(rng, MODES);
  const { start, hop, flag } = numbers(rng, tier);
  const answer = mode === "hop" ? hop : flag;
  const max = tier === 1 ? 10 : 20;
  const pads: FrogPads = tier === 1 ? "all" : tier === 2 ? "marks" : "none";
  const choices = mode === "hop" ? HOPS : max;
  const options = Array.from({ length: choices }, (_, i) => ({ id: String(i + 1), label: String(i + 1) }));
  const misconception: Record<string, string> = {};
  for (let n = 1; n <= choices; n++) if (n !== answer) misconception[String(n)] = slip(mode, n, answer, start, hop, flag);
  const known: Record<string, number> = { start };
  if (mode === "hop") known["flag"] = flag;
  else known["hop"] = hop;
  return {
    game: "frogpond",
    payload: {
      mode,
      pads,
      max,
      choices,
      ...known,
      words: {
        pond: "§frog.pond",
        pad: "§frog.pad",
        jump: "§frog.jump",
        pick: `§frog.pick.${mode}`,
        start: "§frog.start",
        hop: "§frog.hop",
        flag: "§frog.flag",
        lands: "§frog.lands",
      },
    },
    correctId: String(answer),
    options,
    prompt: `frog.${mode}`,
    vars: known,
    title: "alg.froghop",
    misconception,
  };
}
