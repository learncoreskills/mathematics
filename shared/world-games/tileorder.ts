import type { Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Tile Shop Order (growing shape patterns, Balance Bay): a customer orders a shape far along a growing tile pattern.
// The child packs that many tiles and says how many each new shape adds. Tier 1: adds 1 or 2, shapes 1 to 3 shown with
// the new tiles marked, order shape 5. Tier 2: adds 2 or 3, no marks, order shape 5 to 7. Tier 3: adds 1 to 3 and
// shape 2 is missing, so one step's growth is half of what changed; order shape 5 to 8. Never more than 20 tiles.

export type Tile = [x: number, y: number];

export type OrderPattern = "path" | "tower" | "road" | "corner" | "tee" | "wall";

export const MAX_TILES = 20;

/** The growth buttons offered. */
export const GROWTHS = [1, 2, 3, 4, 5, 6];

const PATTERNS: Record<number, OrderPattern[]> = { 1: ["path", "tower"], 2: ["road", "corner"], 3: ["tee", "wall"] };

const line = (n: number, at: (i: number) => Tile): Tile[] => Array.from({ length: n }, (_, i) => at(i));

/** Shape `k` of a pattern, as [column, row from the bottom]; `c` is how much longer than usual every shape is. */
export function tilesOf(pattern: OrderPattern, k: number, c: number): Tile[] {
  const n = k + c;
  switch (pattern) {
    case "path": return line(n, (i) => [i, 0]);
    case "tower": return line(n, (i) => [0, i]);
    case "road": return [...line(n, (i) => [i, 0]), ...line(n, (i) => [i, 1])];
    case "corner": return [[0, 0], ...line(n, (i) => [i + 1, 0]), ...line(n, (i) => [0, i + 1])];
    // Centred on the middle tile so that the old tiles stay where they were in every shape.
    case "tee": return [[0, 0], ...line(n, (i) => [-i - 1, 0]), ...line(n, (i) => [i + 1, 0]), ...line(n, (i) => [0, i + 1])];
    case "wall": return [...line(n, (i) => [i, 0]), ...line(n, (i) => [i, 1]), ...line(n, (i) => [i, 2])];
  }
}

export interface OrderRound {
  /** Tiles each new shape adds. */
  add: number;
  /** Tiles the ordered shape needs. */
  target: number;
  /** The ordered shape number. */
  step: number;
  /** Tiles in shapes 3 and 4. */
  third: number;
  fourth: number;
  /** Shape 2 is missing from the drawing. */
  gap: boolean;
}

export const ORDER_SLIPS = ["rule", "jump", "next", "last", "short", "long", "few", "many"];

/** `right`, or the name of the slip in the packed number of tiles and the said growth. */
export function judgeOrder(round: OrderRound, packed: number, said: number): string {
  const { add, target, gap } = round;
  const jumped = gap && said === 2 * add;
  if (packed === target) return said === add ? "right" : jumped ? "jump" : "rule";
  if (jumped) return "jump";
  if (packed === round.fourth) return "next";
  if (packed === round.third) return "last";
  if (packed === target - add) return "short";
  if (packed === target + add) return "long";
  return packed < target ? "few" : "many";
}

/** The ordered shape for a tier and growth: always past shape 4, and never more than 20 tiles. */
function stepOf(rng: Rng, tier: number, add: number): number {
  if (tier === 1) return 5;
  const far = add === 1 ? 7 : add === 2 ? 6 : 5;
  return ri(rng, far, far + 1);
}

export function tileOrder(rng: Rng, l: Level): Ask {
  const tier = byTier(l.tier, 1, 2, 3);
  const add = pick(rng, byTier(tier, [1, 2], [2, 3], [1, 2, 3]));
  const pattern = pick(rng, PATTERNS[add]!);
  // A row or tower of exactly k tiles would make the answer the shape number, so those start longer.
  const c = add === 1 ? ri(rng, 1, 4) : pattern === "road" || pattern === "corner" ? ri(rng, 0, 2) : 0;
  const step = stepOf(rng, tier, add);
  const count = (k: number): number => tilesOf(pattern, k, c).length;
  const gap = tier === 3;
  const round: OrderRound = { add, target: count(step), step, third: count(3), fourth: count(4), gap };
  // One shared frame, so the growth lines up from card to card.
  const left = Math.min(...tilesOf(pattern, 3, c).map((t) => t[0]));
  const figures = (gap ? [1, 3] : [1, 2, 3]).map((k) => ({ n: k, tiles: tilesOf(pattern, k, c).map(([x, y]): Tile => [x - left, y]) }));
  return {
    game: "tileorder",
    payload: {
      ...round,
      pattern,
      figures,
      mark: tier === 1,
      max: MAX_TILES,
      growths: GROWTHS,
      words: {
        shape: "§to.shape",
        order: "§to.order",
        box: "§to.box",
        one: "§to.one",
        five: "§to.five",
        back: "§to.back",
        adds: "§to.adds",
        tiles: "§to.tiles",
        hidden: "§to.hidden",
      },
    },
    correctId: "right",
    options: ["right", ...ORDER_SLIPS].map((id) => ({ id, label: `§to.o.${id}` })),
    prompt: "tileOrder",
    vars: { n: step },
    title: "alg.tileorder",
    misconception: Object.fromEntries(ORDER_SLIPS.map((s) => [s, s])),
  };
}
