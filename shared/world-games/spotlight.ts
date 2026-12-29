import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, opts, pick, ri, type Ask, type Level } from "./common.js";

/** One school day in its only order, from waking up to the night. */
export const SPOT_DAY = [
  { id: "wake", emoji: "⏰" },
  { id: "breakfast", emoji: "🥣" },
  { id: "school", emoji: "🚌" },
  { id: "lunch", emoji: "🥪" },
  { id: "nap", emoji: "🧸" },
  { id: "home", emoji: "🏠" },
  { id: "supper", emoji: "🍝" },
  { id: "story", emoji: "📖" },
  { id: "sleep", emoji: "🌙" },
] as const;

/** Before, now or later. */
export type Side = "b" | "n" | "l";

const LAST = SPOT_DAY.length - 1;
const range = (from: number, to: number): number[] => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
const card = (i: number) => ({ id: SPOT_DAY[i]!.id, emoji: SPOT_DAY[i]!.emoji, name: `§sl.ev.${SPOT_DAY[i]!.id}` });

/** The reason a wrong placement deserves. */
function slip(given: Side[], right: Side[]): string {
  if (given.some((s, i) => (s === "n") !== (right[i] === "n"))) return "slNow";
  const sides = right.map((s, i) => [s, given[i]!] as const).filter(([s]) => s !== "n");
  if (sides.every(([s, g]) => s !== g)) return "slSwap";
  const early = sides.some(([s, g]) => s === "b" && g === "l");
  const late = sides.some(([s, g]) => s === "l" && g === "b");
  return early && late ? "slMix" : early ? "slEarly" : "slLate";
}

/** Every way the cards can be laid down; `withNow` puts exactly one card under the light. */
function layouts(n: number, withNow: boolean): Side[][] {
  let all: Side[][] = [[]];
  for (let i = 0; i < n; i++) all = all.flatMap((a) => (["b", "n", "l"] as const).map((s) => [...a, s]));
  return all.filter((a) => a.filter((s) => s === "n").length === (withNow ? 1 : 0));
}

/**
 * Now Spotlight. Tiers 1 and 2: the light shows what happens now; sort 2 cards (far from now), then 3 (one right next
 * to now). Tier 3: the light is empty; two pinned cards say what was before and what is later, and the child also
 * finds the card that is now.
 */
export function spotlight(rng: Rng, l: Level): Ask {
  const find = l.tier >= 3;
  let now: number;
  let hand: { at: number; side: Side }[];
  let pins: { b: number; l: number } | undefined;

  if (find) {
    const [before, after] = pick(rng, [[2, 0], [0, 2], [1, 1]] as const);
    const from = ri(rng, before, LAST - after - 2);
    const to = ri(rng, from + 2, LAST - after);
    now = ri(rng, from + 1, to - 1);
    pins = { b: from, l: to };
    hand = [
      { at: now, side: "n" },
      ...shuffle(rng, range(0, from - 1)).slice(0, before).map((at) => ({ at, side: "b" as const })),
      ...shuffle(rng, range(to + 1, LAST)).slice(0, after).map((at) => ({ at, side: "l" as const })),
    ];
  } else {
    const count = byTier(l.tier, 2, 3, 3);
    const gap = byTier(l.tier, 2, 1, 1);
    const before = pick(rng, byTier(l.tier, [0, 1, 1, 1, 2], [0, 1, 1, 2, 2, 3], [1, 2]));
    const after = count - before;
    now = ri(rng, before > 0 ? before + gap - 1 : 0, after > 0 ? LAST - after - gap + 1 : LAST);
    const earlier = shuffle(rng, range(0, now - gap));
    const coming = shuffle(rng, range(now + gap, LAST));
    // Tier 2 always holds a next-door event, the closest call of the day.
    if (l.tier === 2) {
      const side = before === 0 ? "l" : after === 0 ? "b" : pick(rng, ["b", "l"] as const);
      const list = side === "b" ? earlier : coming;
      const next = side === "b" ? now - 1 : now + 1;
      list.splice(list.indexOf(next), 1);
      list.unshift(next);
    }
    hand = [...earlier.slice(0, before).map((at) => ({ at, side: "b" as const })), ...coming.slice(0, after).map((at) => ({ at, side: "l" as const }))];
  }

  const cards = shuffle(rng, hand);
  const right = cards.map((c) => c.side);
  const correct = right.join(",");
  const all = layouts(cards.length, find);
  return {
    game: "spotlight",
    payload: {
      cards: cards.map((c) => card(c.at)),
      // Left out, not empty: tier 3 has no card under the light, tiers 1 and 2 have no pinned cards.
      ...(!find && { now: card(now) }),
      ...(pins !== undefined && { pins: { b: card(pins.b), l: card(pins.l) } }),
      words: {
        hand: "§sl.hand",
        b: "§sl.before",
        n: "§sl.now",
        l: "§sl.later",
        toB: "§sl.toBefore",
        toN: "§sl.toNow",
        toL: "§sl.toLater",
        back: "§sl.back",
        pinned: "§sl.pinned",
      },
    },
    correctId: correct,
    options: opts(all.map((a) => a.join(","))),
    prompt: find ? "spotNow" : "spotSides",
    vars: {},
    title: "nowSpot",
    misconception: Object.fromEntries(all.filter((a) => a.join(",") !== correct).map((a) => [a.join(","), slip(a, right)])),
  };
}
