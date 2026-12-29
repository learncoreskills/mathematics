import { pick, ri, type Ask, type Level } from "./common.js";

// Hidden Start (missing start or subtrahend, Balance Bay): a little story about a cave. Something happened, and the
// child runs it backwards. "out": ? − b = c. "in": ? + b = c. "gone": a − ? = c. Tier 1: within 10, the story is drawn.
// Tier 2: within 20, the story shows numbers only. Tier 3: crossing ten, the cave is dark and nothing can be moved.

export type CaveMode = "out" | "in" | "gone";
export type CaveCritter = "bat" | "crab";

const MODES: readonly CaveMode[] = ["out", "in", "gone"];
const CRITTERS: readonly CaveCritter[] = ["bat", "crab"];

/** A story is `whole − part = rest`; part and rest always differ, so no number on screen is the answer. */
function numbers(rng: Parameters<typeof ri>[0], tier: number): { whole: number; part: number } {
  for (;;) {
    const whole = tier === 1 ? ri(rng, 5, 10) : ri(rng, 11, tier === 2 ? 20 : 17);
    const part = tier === 1 ? ri(rng, 2, whole - 2) : ri(rng, 3, 9);
    const rest = whole - part;
    if (part !== rest && (tier < 3 || rest <= 9)) return { whole, part };
  }
}

/** The likely slip behind a wrong number. `shown` is the number the story ends with. */
function slip(mode: CaveMode, n: number, answer: number, part: number, shown: number, whole: number): string {
  if (mode === "gone") {
    if (n < 0) return "wrongway";
    if (n === shown) return "stayed";
    if (n === whole) return "start";
    if (n === whole + shown) return "added";
  } else {
    if (n === shown) return "now";
    if (n === part) return "event";
    if (mode === "out" && n === Math.abs(shown - part)) return "again-out";
    if (mode === "in" && n === shown + part) return "again-in";
  }
  if (Math.abs(n - answer) === 1) return "one-off";
  return n < answer ? "short" : "long";
}

export function batCave(rng: Parameters<typeof ri>[0], l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const mode = pick(rng, MODES);
  const critter = pick(rng, CRITTERS);
  const { whole, part } = numbers(rng, tier);
  const rest = whole - part;
  const answer = mode === "out" ? whole : mode === "in" ? rest : part;
  const shown = mode === "in" ? whole : rest;
  const max = tier === 1 ? 10 : 20;
  // In a "gone" story a child may send more out, which counts below zero.
  const lowest = mode === "gone" ? -max : 0;
  const options = Array.from({ length: max - lowest + 1 }, (_, i) => String(i + lowest)).map((v) => ({ id: v, label: v }));
  const misconception: Record<string, string> = {};
  for (const o of options) if (o.id !== String(answer)) misconception[o.id] = slip(mode, Number(o.id), answer, part, shown, whole);
  const vars: Record<string, number> = mode === "gone" ? { a: whole, c: rest } : { b: part, c: shown };
  return {
    game: "batcave",
    payload: {
      mode,
      critter,
      icon: critter === "bat" ? "🦇" : "🦀",
      draw: tier === 1,
      dark: tier === 3,
      max,
      now: shown,
      ...(mode === "gone" ? { before: whole } : { moved: part }),
      words: {
        first: "§cave.first",
        then: "§cave.then",
        last: "§cave.last",
        out: "§cave.out",
        cameIn: "§cave.cameIn",
        cave: "§cave.cave",
        outside: "§cave.outside",
        sendIn: "§cave.sendIn",
        sendOut: "§cave.sendOut",
        stone: "§cave.stone",
        how: tier === 3 ? "§cave.how.dark" : mode === "gone" ? "§cave.how.gone" : "§cave.how.start",
        replay: "§cave.replay",
        ends: "§cave.ends",
      },
    },
    correctId: String(answer),
    options,
    prompt: `batcave.${critter}.${mode}`,
    vars,
    title: "alg.batcave",
    misconception,
  };
}
