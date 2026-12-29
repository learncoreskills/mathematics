import { randInt, shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { Ask } from "./families.js";

/** A door is a 4 x 4 wall of tiles; `tiles[i]` is the part (0..3) that tile `i` belongs to, row by row. */
export interface Door {
  id: "a" | "b" | "c";
  tiles: number[];
}

export interface DoorPaintPayload {
  /** The order is always to paint, and it is in words: never the digits the child has to build. */
  ticket: "paint";
  /** The number of quarters the order names: always three, the skill. */
  k: 3;
  doors: Door[];
}

/** Four equal parts in plain layouts, in mixed shapes, and in shapes that hardly look alike. */
const STRIPS = "ABCDABCDABCDABCD";
const WINDOWS = "AABBAABBCCDDCCDD";
const MIXED = "AABBAABBCCCCDDDD";
const ELLS = "AAABABBBCCCDCDDD";
const ARCH = "AAAABCCDBCCDBBDD";

/** Four parts of clearly different sizes (tier 2), and parts only a tile or two apart (tier 3). */
const UNEVEN = ["AAABAAABCCCBDDDB", "AAAAAAAABBCCBBDD", "ABBBABBBACCCADDD", "AABBAABBAACDAACD"];
const NEARLY = ["AAABAABBCCCDCCDD", "AAAABBCCBCCDBBDD", "AAABCAABCDBBCDDD"];

const one = <T>(rng: Rng, items: readonly T[]): T => items[randInt(rng, 0, items.length - 1)]!;

/** The layout turned or mirrored: the part sizes stay the same. */
function turned(rng: Rng, layout: string): number[] {
  const [across, down, swap] = [rng() < 0.5, rng() < 0.5, rng() < 0.5];
  return Array.from({ length: 16 }, (_, i) => {
    let [row, col] = [Math.floor(i / 4), i % 4];
    if (swap) [row, col] = [col, row];
    if (down) row = 3 - row;
    if (across) col = 3 - col;
    return "ABCD".indexOf(layout[row * 4 + col]!);
  });
}

/**
 * Paint Three Quarters: the child paints three quarters of a tiled beach-hut door, then builds the fraction painted.
 * Tier 1: one door in plain quarters, and the two numbers are explained. Tier 2: one of two doors is not cut in quarters.
 * Tier 3: the quarters have mixed shapes, and the child finds them among two doors with nearly equal parts.
 */
export function doorPaint(rng: Rng, tier: number): Ask {
  const level = Math.min(3, Math.max(1, tier));
  const target = 3;
  const equal = one(rng, level === 1 ? [STRIPS, WINDOWS] : level === 2 ? [STRIPS, WINDOWS, MIXED] : [MIXED, ELLS, ARCH]);
  const others = level === 1 ? [] : level === 2 ? [one(rng, UNEVEN)] : shuffle(rng, NEARLY).slice(0, 2);
  const layouts = shuffle(rng, [equal, ...others]);
  const doors: Door[] = layouts.map((layout, i) => ({ id: (["a", "b", "c"] as const)[i]!, tiles: turned(rng, layout) }));
  const right = doors[layouts.indexOf(equal)]!.id;
  const correct = `${right}:${target}:${target}/4`;

  const options: Ask["options"] = [];
  const misconception: Record<string, string> = {};
  for (const door of doors) {
    for (let count = 0; count <= 4; count++) {
      for (let top = 1; top <= 4; top++) {
        for (let bottom = 1; bottom <= 4; bottom++) {
          const id = `${door.id}:${count}:${top}/${bottom}`;
          options.push({ id, label: `${door.id.toUpperCase()} ${count} · ${top}/${bottom}` });
          if (id === correct) continue;
          misconception[id] =
            door.id !== right ? "unequal"
            : count === 4 ? "whole"
            : count < target ? "few"
            : top === 4 && bottom === target ? "upside"
            : top === target && bottom === 4 - target ? "bareBottom"
            : top === 4 - target && bottom === 4 ? "bareTop"
            : bottom !== 4 ? "bottom"
            : "top";
        }
      }
    }
  }
  const payload: DoorPaintPayload = { ticket: "paint", k: target, doors };
  return {
    game: "door-paint",
    payload: { ...payload },
    correctId: correct,
    options,
    prompt: `doorPaint${level}`,
    vars: {},
    misconception,
  };
}
