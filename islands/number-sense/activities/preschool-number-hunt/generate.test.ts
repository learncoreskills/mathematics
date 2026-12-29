import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Payload {
  direction: "dots" | "numeral";
  target: number;
  cards: { n: number; covered: boolean }[];
  creek: (number | string)[];
}

const TIERS = [1, 2, 3];
const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, p: q["payload"] as Payload };
};

describe("preschool-number-hunt", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-number-hunt" }).failures).toEqual([]);
  });

  it("asks for exactly the cards that have the sign's number, always two or more among others", () => {
    for (const tier of TIERS) {
      for (const seed of SEEDS) {
        const { q, p } = roll(tier, seed);
        const hits = p.cards.flatMap((c, i) => (c.n === p.target ? [i] : []));
        expect(q.correctId).toBe(hits.join("+"));
        expect(hits.length).toBeGreaterThanOrEqual(2);
        expect(p.cards.length - hits.length).toBeGreaterThanOrEqual(2);
        expect(p.cards.every((c) => c.n >= 0 && c.n <= 20)).toBe(true);
        expect(p.creek.filter((s) => typeof s === "number")).toEqual(p.cards.map((_, i) => i));
        expect(p.cards.filter((c) => c.covered)).toHaveLength(tier === 1 ? 0 : tier);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        expect(activity.validateAnswer(q, String(hits[0])).correct).toBe(false);
      }
    }
  });

  it("covers both directions, zero and the teens, and repeats other numbers too", () => {
    const directions = new Set<string>();
    const targets = new Set<number>();
    let outnumbered = 0;
    for (const tier of TIERS) {
      for (const seed of SEEDS) {
        const { p } = roll(tier, seed);
        directions.add(`${String(tier)}:${p.direction}`);
        targets.add(p.target);
        const count = new Map<number, number>();
        for (const c of p.cards) count.set(c.n, (count.get(c.n) ?? 0) + 1);
        const mine = count.get(p.target)!;
        // Another number appears at least as often: "catch the one that repeats most" does not work.
        if ([...count].some(([n, k]) => n !== p.target && k >= mine)) outnumbered++;
      }
    }
    expect(directions.size).toBe(6);
    for (const n of [0, 1, 5, 10, 11, 15, 20]) expect(targets.has(n)).toBe(true);
    expect(outnumbered).toBeGreaterThan(TIERS.length * SEEDS.length * 0.5);
  });

  it("speaks English and French with a hint and a reason", () => {
    for (const tier of TIERS) {
      for (let seed = 1; seed <= 12; seed++) {
        const { q } = roll(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = activity.toPresentation!(q, lang).presentation;
          const text = JSON.stringify(shown);
          expect(text).not.toContain("undefined");
          expect(text).not.toContain("§");
          const ui = (shown as unknown as { scene: { ui: Record<string, string> } }).scene.ui;
          for (const key of ["hint.1", "hint.2", "hint.3", "reason.missed"]) expect(ui[key]).toBeTruthy();
        }
      }
    }
  });
});
