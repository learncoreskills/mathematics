import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Payload = { mode: "out" | "in" | "gone"; critter: string; dark: boolean; draw: boolean; max: number; now: number; moved?: number; before?: number };

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, p: q["payload"] as Payload, key: Number(q.correctId) };
};

describe("hidden-start-puzzles", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "hidden-start-puzzles" }).failures).toEqual([]);
  });

  it("gets the missing number right, within the tier's range", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 300; seed++) {
        const { q, p, key } = roll(tier, seed);
        // the story, run forwards from the answer, must end where the screen says
        if (p.mode === "out") expect(key - p.moved!).toBe(p.now);
        else if (p.mode === "in") expect(key + p.moved!).toBe(p.now);
        else expect(p.before! - key).toBe(p.now);
        const whole = p.mode === "out" ? key : p.mode === "in" ? p.now : p.before!;
        expect(whole).toBeGreaterThanOrEqual(tier === 1 ? 5 : 11);
        expect(whole).toBeLessThanOrEqual(tier === 1 ? 10 : 20);
        expect(key).toBeGreaterThanOrEqual(2);
        // no number on screen is the answer
        expect([p.now, p.moved, p.before]).not.toContain(key);
        expect(p.dark).toBe(tier === 3);
        expect(p.draw).toBe(tier === 1);
        expect(activity.validateAnswer(q, q.correctId).correct).toBe(true);
        expect(activity.validateAnswer(q, String(key + 1)).correct).toBe(false);
      }
    }
  });

  it("asks all three stories with both animals in every tier", () => {
    for (const tier of [1, 2, 3]) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const { p } = roll(tier, seed);
        seen.add(`${p.mode}-${p.critter}`);
      }
      expect(seen.size).toBe(6);
    }
  });

  it("speaks English and French and gives a hint and a reason", () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = activity.generateQuestion(1, seed);
      for (const lang of ["en", "fr"] as const) {
        const shown = activity.toPresentation!(q, lang).presentation;
        const text = JSON.stringify(shown);
        expect(text).not.toMatch(/undefined|§/);
        expect((shown as unknown as { scene: { ui: Record<string, string> } }).scene.ui["hint.3"]).toBeTruthy();
      }
    }
  });
});
