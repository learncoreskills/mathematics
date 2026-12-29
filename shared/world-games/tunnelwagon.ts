import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Tunnel Wagon (G1 repeating patterns): a train of coloured wagons stands half inside a tunnel. The child sees the
// first wagons, works out the colour of numbered wagons far inside and paints them; then the train comes out.
// Tier 1: two colours (AB, AAB, ABB), 2 wagons to paint up to number 12, every hidden wagon drawn in order.
// Tier 2: three-wagon parts (AAB, ABB, ABC), 2 wagons to paint from 10 to 16, hidden wagons drawn.
// Tier 3: three- and four-wagon parts, 3 wagons to paint up to number 20, only the asked wagons are drawn.

export type TunnelColour = "red" | "blue" | "yellow";

export interface TunnelPaint {
  id: TunnelColour;
  name: string;
}

const COLOURS: readonly TunnelColour[] = ["red", "blue", "yellow"];

/** The shapes of the repeating part, by tier; a letter is one colour. */
export const TUNNEL_UNITS: readonly (readonly string[])[] = [
  ["AB", "AAB", "ABB"],
  ["AAB", "ABB", "ABC"],
  ["ABC", "AABB", "ABBC", "ABAC"],
];

/** Every way to paint `n` wagons. */
function runs(n: number): TunnelColour[][] {
  return n === 0 ? [[]] : runs(n - 1).flatMap((head) => COLOURS.map((c) => [...head, c]));
}

const same = (a: readonly string[], b: readonly string[]): boolean => a.every((x, i) => x === b[i]);

export function tunnelWagon(rng: Rng, l: Level): Ask {
  const shape = pick(rng, TUNNEL_UNITS[byTier(l.tier, 0, 1, 2)]!);
  const colours = shuffle(rng, [...COLOURS]);
  const unit = [...shape].map((letter) => colours[letter.charCodeAt(0) - 65]!);
  const size = unit.length;
  // Wagons are numbered from 1.
  const at = (n: number): TunnelColour => unit[(n - 1) % size]!;
  // Two whole parts are always outside the tunnel, so the part that repeats can be seen.
  const shownCount = size * 2 + (l.tier <= 1 ? ri(rng, 0, 1) : ri(rng, 1, 2));
  const count = byTier(l.tier, 2, 2, 3);
  const lo = byTier(l.tier, shownCount + 2, Math.max(10, shownCount + 2), shownCount + 3);
  const hi = byTier(l.tier, 12, 16, 20);
  const pool = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  // The asked wagons never all share one colour, and the last one is far inside.
  let targets: number[] = [];
  for (let tries = 0; tries < 50; tries++) {
    targets = shuffle(rng, pool).slice(0, count).sort((a, b) => a - b);
    if (new Set(targets.map(at)).size > 1 && targets[count - 1]! >= hi - size) break;
  }
  const answer = targets.map(at);
  const correctId = answer.join(",");
  const label = (seq: TunnelColour[]): string => seq.map((c) => `§paint.${c}`).join(" + ");
  const options = [{ id: correctId, label: label(answer) }];
  const misconception: Record<string, string> = {};
  // Typical slips: beginning the pattern again at the tunnel mouth, or landing one wagon early or late.
  const restarted = targets.map((n) => at(n - shownCount));
  const early = targets.map((n) => at(n - 1));
  const late = targets.map((n) => at(n + 1));
  for (const seq of runs(count)) {
    const id = seq.join(",");
    if (id === correctId) continue;
    options.push({ id, label: label(seq) });
    misconception[id] = seq.some((c) => !unit.includes(c))
      ? "other-colour"
      : same(seq, restarted)
        ? "started-again"
        : same(seq, early) || same(seq, late)
          ? "miscount"
          : "check-each";
  }
  return {
    game: "tunnelwagon",
    payload: {
      shown: Array.from({ length: shownCount }, (_, i) => at(i + 1)),
      targets,
      // Every wagon in the tunnel is drawn up to the last asked one (tiers 1 and 2).
      between: l.tier <= 2,
      captions: l.tier <= 1,
      // What comes out of the tunnel after the answer: the wagons from the mouth to the last asked one.
      reveal: Array.from({ length: targets[count - 1]! - shownCount }, (_, i) => at(shownCount + 1 + i)),
      paints: COLOURS.map((c): TunnelPaint => ({ id: c, name: `§paint.${c}` })),
      words: {
        track: "§tw.track",
        tunnel: "§tw.tunnel",
        engine: "§tw.engine",
        wagon: "§tw.wagon",
        hidden: "§tw.hidden",
        paints: "§tw.paints",
        empty: "§tw.empty",
      },
    },
    correctId,
    options,
    prompt: count === 2 ? "tunnelTwo" : "tunnelThree",
    vars:
      count === 2
        ? { a: targets[0]!, b: targets[1]!, part: unit.map((c) => `§paint.${c}`).join(", ") }
        : { a: targets[0]!, b: targets[1]!, c: targets[2]!, part: unit.map((c) => `§paint.${c}`).join(", ") },
    title: "alg.tunnelwagon",
    misconception,
  };
}
