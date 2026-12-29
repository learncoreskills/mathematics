import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Scene {
  scene: { guests: { has: boolean }[]; cups: number };
}

const read = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  const { scene } = activity.toPresentation!(q, "en").presentation as unknown as Scene;
  return { q, waiting: scene.guests.filter((g) => !g.has).length, children: scene.guests.length, cups: scene.cups };
};

describe("party-table", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "party-table" }).failures).toEqual([]);
  });

  it("answers by matching one cup to each waiting child", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const { q, waiting, cups } = read(tier, seed);
        const diff = cups - waiting;
        const amount = tier === 1 ? "" : `:${String(Math.abs(diff))}`;
        const expected = diff === 0 ? "same" : `${diff > 0 ? "left" : "short"}${amount}`;
        expect(q.correctId).toBe(expected);
        expect(cups).toBeGreaterThan(0);
        expect(Math.abs(diff)).toBeLessThanOrEqual(tier);
        expect(activity.validateAnswer(q, expected).correct).toBe(true);
        expect(activity.validateAnswer(q, "unmatched").correct).toBe(false);
        expect(activity.validateAnswer(q, "double").correct).toBe(false);
      }
    }
  });

  it("deals every verdict at every tier, with bigger tables higher up", () => {
    const sizes: number[][] = [];
    for (const tier of [1, 2, 3]) {
      const verdicts = new Set<string>();
      const children = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const r = read(tier, seed);
        verdicts.add(String(r.q.correctId).split(":")[0]!);
        children.add(r.children);
        expect(r.children - r.waiting > 0).toBe(tier === 3);
      }
      expect([...verdicts].sort()).toEqual(["left", "same", "short"]);
      sizes.push([...children].sort((a, b) => a - b));
    }
    expect(sizes).toEqual([
      [3, 4],
      [5, 6],
      [7, 8],
    ]);
  });

  it("speaks French with no missing words", () => {
    for (const tier of [1, 2, 3]) {
      const fr = activity.toPresentation!(activity.generateQuestion(tier, 1), "fr").presentation;
      expect(JSON.stringify(fr)).not.toMatch(/undefined|§/);
    }
  });
});
