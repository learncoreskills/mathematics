import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";

// Show Me How (say how you know, Puzzleton): Fox claims how many things there are. The child shows the owl how they
// know: touch each thing once while the owl counts along, say "I counted …", then say if Fox is right. Fox is right
// half the time, else one off. Tier 1: 3-5 in a row, a number stays on each. Tier 2: 5-8 scattered, only a paw stays.
// Tier 3: 6-9 of one kind among 3-4 of another kind, so the proof must say which things were counted.
// The answer is `yes:N` or `no:N`, or the slip made while showing: a thing missed, another kind touched, or one twice.

export interface ShowPiece {
  /** Percent of the board. */
  x: number;
  y: number;
  emoji: string;
  name: string;
  target: boolean;
}

export const SHOW_KINDS = [
  { key: "key", emoji: "🔑" },
  { key: "piece", emoji: "🧩" },
  { key: "bell", emoji: "🔔" },
  { key: "lens", emoji: "🔍" },
  { key: "lock", emoji: "🔒" },
];

/** A scatter on a 5 by 4 grid with a small wobble, so things never overlap. */
function scatter(rng: Rng, n: number): { x: number; y: number }[] {
  return shuffle(rng, Array.from({ length: 20 }, (_, i) => i))
    .slice(0, n)
    .sort((a, b) => a - b)
    .map((cell) => ({ x: 10 + (cell % 5) * 20 + ri(rng, -2, 2), y: 13 + Math.floor(cell / 5) * 25 + ri(rng, -3, 3) }));
}

export function showHow(rng: Rng, l: Level): Ask {
  const tier = l.tier <= 1 ? 1 : l.tier === 2 ? 2 : 3;
  // Nearby seeds start alike, and each tier reads its own stretch of the stream.
  for (let skip = 0; skip < 7 + (tier - 1) * 211; skip++) rng();
  const [lo, hi] = tier === 1 ? [3, 5] : tier === 2 ? [5, 8] : [6, 9];
  const n = ri(rng, lo!, hi!);
  const right = rng() < 0.5;
  const claim = right ? n : n + (rng() < 0.5 ? -1 : 1);
  const [kind, other] = shuffle(rng, SHOW_KINDS);
  const others = tier === 3 ? ri(rng, 3, 4) : 0;
  const places = tier === 1 ? Array.from({ length: n }, (_, i) => ({ x: 50 + (i - (n - 1) / 2) * 19, y: 50 })) : scatter(rng, n + others);
  const targets = shuffle(rng, Array.from({ length: n + others }, (_, i) => i < n));
  const pieces: ShowPiece[] = places.map((p, i) => {
    const target = targets[i]!;
    const k = target ? kind! : other!;
    return { ...p, emoji: k.emoji, name: `§sh.one.${k.key}`, target };
  });
  const rack = Array.from({ length: tier === 1 ? 6 : 10 }, (_, i) => i + 1);

  const correctId = `${right ? "yes" : "no"}:${String(n)}`;
  const slips = others > 0 ? ["missed", "twice", "other"] : ["missed", "twice"];
  const said = rack.flatMap((m) => [
    { id: `yes:${String(m)}`, label: `✓ ${String(m)}` },
    { id: `no:${String(m)}`, label: `✗ ${String(m)}` },
  ]);
  const misconception: Record<string, string> = Object.fromEntries(slips.map((s) => [s, s]));
  for (const { id } of said) {
    if (id !== correctId) misconception[id] = id.endsWith(`:${String(n)}`) ? "verdict" : "number";
  }

  return {
    game: "showhow",
    payload: {
      pieces,
      numbered: tier === 1,
      rack,
      words: {
        lang: "§sh.lang",
        board: "§sh.board",
        owl: "§sh.owl",
        start: "§sh.start",
        ask: "§sh.ask",
        done: "§sh.done",
        again: "§sh.again",
        counted: "§sh.counted",
        yes: "§sh.yes",
        no: "§sh.no",
        touched: "§sh.touched",
      },
    },
    correctId,
    options: [...said, ...slips.map((s) => ({ id: s, label: `§sh.opt.${s}` }))],
    prompt: others > 0 ? "showHow.only" : "showHow.all",
    vars: { n: claim, $one: `sh.one.${kind!.key}`, $kind: `sh.many.${kind!.key}` },
    title: "psr.showHow",
    misconception,
  };
}
