import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Group = { spots: { col: number; row: number }[] };
type Raft = { otter: Group; beaver: Group };

describe("preschool-which-has-more", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-which-has-more" }).failures).toEqual([]);
  });

  it("sends each raft by the two group sizes, with more, same and fewer all coming up", () => {
    for (const tier of [1, 2, 3]) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { rafts } = q["payload"] as { rafts: Raft[] };
        const truth = rafts.map(({ otter, beaver }) => {
          const [a, b] = [otter.spots.length, beaver.spots.length];
          for (const g of [otter, beaver]) expect(new Set(g.spots.map((s) => `${String(s.col)}:${String(s.row)}`)).size).toBe(g.spots.length);
          expect(Math.min(a, b)).toBeGreaterThanOrEqual(1);
          expect(Math.max(a, b)).toBeLessThanOrEqual(tier === 1 ? 5 : tier === 2 ? 7 : 10);
          if (tier === 3) expect(Math.abs(a - b)).toBeLessThanOrEqual(1);
          const rel = a > b ? "more" : a < b ? "fewer" : "same";
          seen.add(rel);
          return rel;
        });
        expect(rafts.length).toBe(tier === 1 ? 3 : 4);
        expect(new Set(truth).size).toBeGreaterThan(1);
        expect(q.correctId).toBe(truth.join(","));
        expect(activity.validateAnswer(q, truth.join(",")).correct).toBe(true);
        expect(activity.validateAnswer(q, truth.map(() => "same").join(",")).correct).toBe(false);
      }
      expect([...seen].sort()).toEqual(["fewer", "more", "same"]);
    }
  });

  it("speaks English and French with no untranslated token", () => {
    for (const tier of [1, 2, 3]) {
      const q = activity.generateQuestion(tier, 5);
      for (const lang of ["en", "fr"] as const) {
        const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
        expect(shown).not.toMatch(/undefined|§|morechute\.thing/);
      }
    }
  });
});
