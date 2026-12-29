import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";

// Touch Once (one-to-one correspondence, Counting Creek): the child touches each pond animal exactly once, then says
// how many without seeing the pond: the last number heard. Tier 1: 3-5 spread out, a star stays on each. Tier 2: 6-10,
// close together. Tier 3: touch one kind only, among one other kind. Tier 4: more animals among two other kinds,
// closer together, and the star on each touched one is tiny.
// The scene sends the number of animals when every one was touched once and the number is right; otherwise the slip.

export type TouchSlip = "missed" | "extra" | "under" | "over";

export interface Critter {
  x: number;
  y: number;
  emoji: string;
  name: string;
  target: boolean;
}

const KINDS = [
  { key: "frog", emoji: "🐸" },
  { key: "duck", emoji: "🦆" },
  { key: "fish", emoji: "🐟" },
  { key: "turtle", emoji: "🐢" },
];

/** The pond is this tall for a width of 100, so distances are fair in both directions. */
export const POND_RATIO = 0.85;

/** `n` spots (percent of the pond) at least `gap` widths-percent apart, left to right. */
function spots(rng: Rng, n: number, gap: number): { x: number; y: number }[] {
  for (;;) {
    const out: { x: number; y: number }[] = [];
    for (let tries = 0; tries < 400 && out.length < n; tries++) {
      const p = { x: ri(rng, 10, 90), y: ri(rng, 12, 88) };
      if (out.every((q) => Math.hypot(p.x - q.x, (p.y - q.y) * POND_RATIO) >= gap)) out.push(p);
    }
    if (out.length === n) return out.sort((a, b) => a.x - b.x || a.y - b.y);
  }
}

export function touchOnce(rng: Rng, l: Level): Ask {
  const tier = Math.min(4, Math.max(1, l.tier));
  // Each tier reads its own stretch of the seeded stream, far from the others, so no tier replays another's pond.
  // The first draws are skipped too: nearby seeds can start alike.
  for (let skip = 0; skip < 7 + (tier - 1) * 211; skip++) ri(rng, 0, 1);
  const [lo, hi] = [[3, 5], [6, 10], [5, 9], [7, 10]][tier - 1]!;
  const n = ri(rng, lo!, hi!);
  const others = tier === 3 ? ri(rng, 3, 5) : tier === 4 ? ri(rng, 4, 5) : 0;
  const [kind, second, third] = shuffle(rng, KINDS);
  // The animals to leave: one other kind at tier 3, two other kinds in turn at tier 4.
  const rest = tier === 4 ? [second!, third!] : [second!];
  const roles = shuffle(rng, Array.from({ length: n + others }, (_, i) => i));
  const gap = tier === 1 ? 26 : tier === 4 ? 13 : 15;
  const critters: Critter[] = spots(rng, n + others, gap).map((p, i) => {
    const role = roles[i]!;
    const target = role < n;
    const k = target ? kind! : rest[(role - n) % rest.length]!;
    return { ...p, emoji: k.emoji, name: `§touch.one.${k.key}`, target };
  });

  const slips: TouchSlip[] = ["missed", "under", "over"];
  if (others > 0) slips.push("extra");

  return {
    game: "touchonce",
    payload: {
      critters,
      tiny: tier === 4,
      only: others > 0 ? kind!.emoji : "",
      rack: Array.from({ length: tier === 1 ? 6 : 12 }, (_, i) => i + 1),
      words: {
        lang: "§touch.lang",
        pond: "§touch.pond",
        star: "§touch.star",
        done: "§touch.done",
        again: "§touch.again",
        tags: "§touch.tags",
        hidden: "§touch.hidden",
        already: "§touch.already",
      },
    },
    correctId: String(n),
    options: [{ id: String(n), label: String(n) }, ...slips.map((s) => ({ id: s, label: `§touch.opt.${s}` }))],
    prompt: `touchonce.${others > 0 ? "only" : "marks"}`,
    vars: { $one: `touch.one.${kind!.key}`, $kind: `touch.many.${kind!.key}` },
    title: "ns.touchonce",
    misconception: Object.fromEntries(slips.map((s) => [s, s])),
  };
}
