import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Payload = { start: number; out: number; came: number };

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, p: q["payload"] as Payload };
};

describe("preschool-still-the-same", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-still-the-same" }).failures).toEqual([]);
  });

  it("says same exactly when as many swam in as walked out, with up to 20 ducks", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 300; seed++) {
        const { q, p } = roll(tier, seed);
        const truth = p.start - p.out + p.came === p.start ? "same" : "different";
        expect(q.correctId).toBe(truth);
        expect(p.start + p.came).toBeLessThanOrEqual(22);
        expect(p.start - p.out + p.came).toBeLessThanOrEqual(20);
        expect(activity.validateAnswer(q, truth).correct).toBe(true);
        expect(activity.validateAnswer(q, truth === "same" ? "different" : "same").correct).toBe(false);
      }
    }
  });

  it("makes both answers common, and from tier 2 some same rounds swap ducks", () => {
    for (const tier of [1, 2, 3]) {
      let same = 0;
      let swapped = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const { q, p } = roll(tier, seed);
        if (q.correctId === "same") same++;
        if (p.out > 0 && p.out === p.came) swapped++;
      }
      expect(same).toBeGreaterThan(110);
      expect(same).toBeLessThan(190);
      expect(swapped > 0).toBe(tier > 1);
    }
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const { q } = roll(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          expect(JSON.stringify(activity.toPresentation!(q, lang).presentation)).not.toMatch(/undefined|§/);
        }
      }
    }
  });
});
