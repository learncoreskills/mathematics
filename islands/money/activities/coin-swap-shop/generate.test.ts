import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Piece {
  kind: "coin" | "note";
  value: number;
}

function roll(tier: number, seed: number) {
  const q = activity.generateQuestion(tier, seed);
  const { scene } = activity.toPresentation!(q, "en").presentation as unknown as { scene: { pile: Piece[]; shelf: Piece[] } };
  return { q, pile: scene.pile, shelf: scene.shelf, total: scene.pile.reduce((sum, m) => sum + m.value, 0) };
}

const SEEDS = Array.from({ length: 80 }, (_, i) => i + 1);

describe("coin-swap-shop", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "coin-swap-shop" }).failures).toEqual([]);
  });

  it("accepts only the value of the whole pile, which the shelf can give", () => {
    for (const tier of [1, 2, 3]) {
      for (const seed of SEEDS) {
        const { q, shelf, total } = roll(tier, seed);
        expect(activity.validateAnswer(q, String(total)).correct).toBe(true);
        expect(shelf.some((m) => m.value === total)).toBe(true);
        for (const m of shelf.filter((s) => s.value !== total)) expect(activity.validateAnswer(q, String(m.value)).correct).toBe(false);
      }
    }
  });

  it("asks for every total of its tier often, with none dominating", () => {
    const seeds = Array.from({ length: 600 }, (_, i) => i + 1);
    for (const [tier, values] of [[1, [2, 5, 10, 20]], [2, [5, 10, 20]], [3, [10, 20]]] as const) {
      const totals = seeds.map((seed) => roll(tier, seed).total);
      expect(new Set(totals)).toEqual(new Set<number>(values));
      for (const value of values) {
        const share = totals.filter((t) => t === value).length / seeds.length;
        expect(share, `tier ${tier}, total ${value}`).toBeGreaterThan(0.14);
        expect(share, `tier ${tier}, total ${value}`).toBeLessThan(0.6);
      }
    }
  });

  it("shows different totals in the first two questions of each tier", () => {
    const first = [1, 2, 3].map((tier) => [roll(tier, 1).total, roll(tier, 2).total]);
    for (const [a, b] of first) expect(a).not.toBe(b);
    expect(new Set(first.flat())).toEqual(new Set([2, 5, 10, 20]));
  });

  it("does not let the largest piece settle the answer from tier 2 on", () => {
    for (const [tier, atTwo] of [[2, [5, 10]], [3, []]] as const) {
      const totals = new Map<number, Set<number>>();
      for (const seed of SEEDS) {
        const { pile, total } = roll(tier, seed);
        const largest = Math.max(...pile.map((m) => m.value));
        expect(largest).toBeLessThanOrEqual(5);
        totals.set(largest, (totals.get(largest) ?? new Set<number>()).add(total));
      }
      expect([...totals.get(5)!].sort((a, b) => a - b)).toEqual([10, 20]);
      expect([...(totals.get(2) ?? [])].sort((a, b) => a - b)).toEqual(atTwo);
    }
  });

  it("goes from one kind of coin, to sorted mixed coins, to jumbled piles with notes", () => {
    for (const seed of SEEDS) {
      expect(new Set(roll(3, seed).pile.map((m) => m.kind)).size).toBe(2);
      const one = roll(1, seed).pile;
      expect(new Set(one.map((m) => `${m.kind}${m.value}`)).size).toBe(1);
      const mixed = roll(2, seed).pile;
      expect(mixed.every((m) => m.kind === "coin")).toBe(true);
      expect(new Set(mixed.map((m) => m.value)).size).toBeGreaterThan(1);
      const values = mixed.map((m) => m.value);
      expect(values).toEqual([...values].sort((a, b) => b - a));
    }
  });

  it("includes five 1-coins and never repeats a pile across tiers", () => {
    const byTier = [1, 2, 3].map((tier) => new Set(SEEDS.map((seed) => JSON.stringify(roll(tier, seed).pile.map((m) => `${m.kind}${m.value}`).sort()))));
    expect(byTier[0]!.has(JSON.stringify(Array.from({ length: 5 }, () => "coin1")))).toBe(true);
    const all = byTier.flatMap((set) => [...set]);
    expect(new Set(all).size).toBe(all.length);
  });
});
