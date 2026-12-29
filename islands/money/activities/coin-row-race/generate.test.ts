import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Race {
  value: number;
  count: number;
  flags: number[];
}

function roll(tier: number, seed: number) {
  const q = activity.generateQuestion(tier, seed);
  const { scene } = activity.toPresentation!(q, "en").presentation as unknown as { scene: Race };
  return { q, value: scene.value, count: scene.count, flags: scene.flags };
}

const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);
const key = (r: Race): string => `${r.value}x${r.count}@${r.flags.join(".")}`;

describe("coin-row-race", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "coin-row-race" }).failures).toEqual([]);
  });

  it("accepts only the skip-count at every flag", () => {
    for (const tier of [1, 2, 3]) {
      for (const seed of SEEDS) {
        const { q, value, count, flags } = roll(tier, seed);
        const right = flags.map((f) => f * value);
        expect(flags[flags.length - 1]).toBe(count);
        expect(right[right.length - 1]).toBeLessThanOrEqual(50);
        expect(activity.validateAnswer(q, right.join("_")).correct).toBe(true);
        expect(activity.validateAnswer(q, flags.join("_")).correct).toBe(false);
        expect(activity.validateAnswer(q, right.slice(0, -1).join("_")).correct).toBe(false);
      }
    }
  });

  it("races on 2s, 5s and 10s in every tier, and never repeats a race across tiers", () => {
    const races = [1, 2, 3].map((tier) => SEEDS.map((seed) => roll(tier, seed)));
    for (const tier of races) expect(new Set(tier.map((r) => r.value))).toEqual(new Set([2, 5, 10]));
    const keys = races.map((tier) => new Set(tier.map(key)));
    const all = keys.flatMap((set) => [...set]);
    expect(new Set(all).size).toBe(all.length);
    expect(keys[0]!.has("5x4@1.2.3.4")).toBe(true);
  });

  it("flags every coin in tiers 1 and 2, with longer rows in tier 2, and skips coins in tier 3", () => {
    for (const seed of SEEDS) {
      for (const tier of [1, 2]) {
        const r = roll(tier, seed);
        expect(r.flags).toHaveLength(r.count);
      }
      const far = roll(3, seed);
      expect(far.flags.length).toBeLessThan(far.count);
    }
    const longest = (tier: number, value: number): number => Math.max(...SEEDS.map((s) => roll(tier, s)).filter((r) => r.value === value).map((r) => r.count));
    for (const value of [2, 5, 10]) expect(longest(2, value)).toBeGreaterThan(longest(1, value));
  });
});
