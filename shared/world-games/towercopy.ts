import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, type Ask, type Level } from "./common.js";

// Tower Twin (copy an arrangement, Teddy Trail): the child stacks blocks from the bottom up until their tower matches
// Teddy's. Tier 1: one tower of 3 different blocks, the bin holds just those kinds. Tier 2: one tower of 4 with one
// kind twice and a spare kind in the bin. Tier 3: two towers side by side (6 blocks), so left and right count too.

/** Block ids; each has its own shape, so none is told apart by colour alone. */
export const TOWER_BLOCKS = ["r", "b", "y", "g", "p"] as const;

/** Most blocks a child's tower can hold: well above any model, so the limit never gives the height away. */
export const TOWER_MAX = 6;

export const towerTier = (tier: number) => ({
  towers: byTier(tier, 1, 1, 2),
  blocks: byTier(tier, 3, 4, 6),
  /** Different kinds of block in the model. */
  kinds: byTier(tier, 3, 3, 4),
  /** Kinds offered in the bin. */
  bin: byTier(tier, 3, 4, 5),
});

/** The answer string: each tower's blocks from the bottom up, towers joined by `/` (left first). */
export const towerKey = (towers: readonly (readonly string[])[]): string => towers.map((t) => t.join("")).join("/");

/** A tower that reads the same from the top and from the bottom would not need building bottom-up. */
const palindrome = (tower: string[]): boolean => tower.join("") === [...tower].reverse().join("");

/** Every likely wrong build with the name of its slip; the first name a build gets is kept. */
function slips(model: string[][], bin: string[]): Map<string, string> {
  const right = towerKey(model);
  const out = new Map<string, string>();
  const add = (towers: string[][], tag: string): void => {
    const key = towerKey(towers);
    if (key !== right && !out.has(key)) out.set(key, tag);
  };
  const change = (i: number, tower: string[]): string[][] => model.map((t, k) => (k === i ? tower : t));
  add(model.map((t) => [...t].reverse()), "upside");
  if (model.length > 1) add([...model].reverse(), "sides");
  model.forEach((tower, i) => {
    add(change(i, [...tower].reverse()), "upside");
    add(change(i, tower.slice(0, -1)), "short");
    for (const k of bin) add(change(i, [...tower, k]), "tall");
    tower.forEach((v, level) => {
      for (const k of bin) add(change(i, tower.map((w, n) => (n === level ? k : w))), "block");
      for (let other = level + 1; other < tower.length; other++) {
        add(change(i, tower.map((w, n) => (n === level ? tower[other]! : n === other ? v : w))), "swapped");
      }
    });
    model.forEach((_, j) => {
      if (i !== j) add(model.map((t, k) => (k === i ? t.slice(0, -1) : k === j ? [...t, tower[tower.length - 1]!] : t)), "moved");
    });
  });
  return out;
}

export function towerCopy(rng: Rng, l: Level): Ask {
  const t = towerTier(l.tier);
  const heights: number[] = t.towers === 1 ? [t.blocks] : pick(rng, [[4, 2], [2, 4], [3, 3]]);
  const bin = shuffle(rng, [...TOWER_BLOCKS]).slice(0, t.bin);
  const kinds = shuffle(rng, bin).slice(0, t.kinds);
  let model: string[][];
  do {
    // Every kind once, then the first ones again.
    const pieces = shuffle(rng, Array.from({ length: t.blocks }, (_, i) => kinds[i % t.kinds]!));
    let from = 0;
    model = heights.map((h) => pieces.slice(from, (from += h)));
  } while (model.some(palindrome) || model.some((tower) => tower.some((v, i) => i > 0 && tower[i - 1] === v)));
  const correctId = towerKey(model);
  const label = (key: string): string => key.split("/").map((tower) => Array.from(tower, (v) => `§towercopy.${v}`).join(", ")).join(" / ");
  const wrong = slips(model, bin);
  const options = [correctId, ...wrong.keys()].map((id) => ({ id, label: label(id) }));
  return {
    game: "towercopy",
    payload: {
      model,
      bin: bin.map((id) => ({ id, name: `§towercopy.${id}` })),
      spots: t.towers === 1 ? ["§towercopy.yours"] : ["§towercopy.left", "§towercopy.right"],
      levels: Array.from({ length: TOWER_MAX }, (_, i) => `§towercopy.l${i + 1}`),
      words: {
        model: "§towercopy.model",
        yours: "§towercopy.yours",
        bin: "§towercopy.bin",
        off: "§towercopy.off",
        full: "§towercopy.full",
        hear: "§towercopy.hear",
        lang: "§towercopy.lang",
      },
    },
    correctId,
    options: shuffle(rng, options),
    prompt: t.towers === 1 ? "towerOne" : "towerTwo",
    vars: {},
    title: "pos.towercopy",
    misconception: Object.fromEntries(wrong),
  };
}
