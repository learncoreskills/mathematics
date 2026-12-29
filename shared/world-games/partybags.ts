import type { Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Party Bags (make equal groups, Operon Isles K): the child packs toys into bags, one toy at a time, so that every used
// bag holds the same number, then sends the bags. No × sign anywhere: the words are "3 bags, 2 in each".
// Tier 1: "3 bags of 2" with exactly that many bags on the table, each bag showing its count, and spare toys in the box.
// Tier 2: 5 bags on the table, so the child must also use the right number of bags; no counts on the bags.
// Tier 3: only the toys and the number in each bag are given ("12 toys, 3 in each"); the child makes groups until the
// box is empty and so finds how many bags there are.
// Answer: the sizes of the used bags ("2-2-2"), or the name of the slip.

export type BagMode = "make" | "choose" | "all";
export type BagSlip = "unequal" | "swap" | "size" | "count" | "left";

export const bagsAnswer = (groups: number, size: number): string => Array.from({ length: groups }, () => String(size)).join("-");

/** Reads the bags when the child sends them: the right groups give `bagsAnswer`, anything else the name of the slip. */
export function judgeBags(bags: readonly number[], groups: number, size: number, mode: BagMode): string {
  const used = bags.filter((b) => b > 0);
  const first = used[0] ?? 0;
  if (used.some((b) => b !== first)) return "unequal";
  if (first === size && used.length === groups) return bagsAnswer(groups, size);
  if (groups !== size && first === groups && used.length === size) return "swap";
  if (first !== size) return "size";
  return mode === "all" ? "left" : "count";
}

export interface BagCase {
  groups: number;
  size: number;
  /** Bags on the table. */
  bags: number;
  /** Toys in the box at the start. */
  box: number;
  mode: BagMode;
}

const pairs = (groups: number[], sizes: number[], ok: (n: number) => boolean): [number, number][] =>
  groups.flatMap((g) => sizes.map((s): [number, number] => [g, s])).filter(([g, s]) => ok(g * s));

const PAIRS = {
  1: pairs([2, 3], [2, 3], () => true),
  2: pairs([2, 3, 4], [2, 3, 4], (n) => n <= 12),
  3: pairs([2, 3, 4, 5], [2, 3, 4, 5], (n) => n >= 6 && n <= 20),
} as const;

export function bagCase(rng: Rng, tier: number): BagCase {
  const t = tier <= 1 ? 1 : tier === 2 ? 2 : 3;
  const [groups, size] = pick(rng, PAIRS[t]);
  const n = groups * size;
  if (t === 1) return { groups, size, bags: groups, box: n + ri(rng, 2, 3), mode: "make" };
  if (t === 2) return { groups, size, bags: 5, box: n + size + ri(rng, 0, 2), mode: "choose" };
  return { groups, size, bags: 6, box: n, mode: "all" };
}

const TOYS = [
  { icon: "🐚", key: "pb.item.shell" },
  { icon: "🪀", key: "pb.item.yoyo" },
  { icon: "🎈", key: "pb.item.balloon" },
  { icon: "🐠", key: "pb.item.fish" },
] as const;

export function partyBags(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const c = bagCase(rng, tier);
  const toy = pick(rng, TOYS);
  const correct = bagsAnswer(c.groups, c.size);
  const slips: BagSlip[] = ["unequal", "swap", "size", c.mode === "all" ? "left" : "count"];

  return {
    game: "partybags",
    payload: {
      mode: c.mode,
      icon: toy.icon,
      groups: c.groups,
      size: c.size,
      bags: c.bags,
      box: c.box,
      words: {
        bags: "§pb.bags",
        each: "§pb.each",
        pack: "§pb.pack",
        box: "§pb.box",
        bag: "§pb.bag",
        put: "§pb.put",
        out: "§pb.out",
        how: "§pb.how",
        done: "§pb.done",
        of: "§pb.of",
      },
    },
    correctId: correct,
    options: [{ id: correct, label: Array.from({ length: c.groups }, () => c.size).join(", ") }, ...slips.map((s) => ({ id: s, label: `§pb.opt.${s}` }))],
    prompt: `partybags.t${String(tier)}`,
    vars: { g: c.groups, s: c.size, n: c.groups * c.size, $it: toy.key },
    title: "op.partybags",
    misconception: Object.fromEntries(slips.map((s) => [s, s])),
  };
}
