import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("preschool-picture-graph", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-picture-graph" }).failures).toEqual([]);
  });

  it("accepts its own correct answer and refuses a wrong one", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 12; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { correctAnswer } = activity.toPresentation!(q, "en");
        expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
        expect(activity.validateAnswer(q, "not-an-answer").correct).toBe(false);
      }
    }
  });

  it("has as many cards as the graph needs, and the answer really compares the rows", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      const sizes = new Set<number>();
      const answers = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { rows, cards, squares, ask, named } = q["payload"] as {
          rows: { id: string }[];
          cards: { fruit: string }[];
          squares: number;
          ask: string;
          named: string;
        };
        const count = (id: string): number => cards.filter((c) => c.fruit === id).length;
        const all = rows.map((r) => count(r.id));
        expect(rows).toHaveLength(tier === 1 ? 2 : 3);
        expect(new Set(all).size).toBe(rows.length);
        for (const n of all) {
          expect(n).toBeGreaterThanOrEqual(1);
          expect(n).toBeLessThanOrEqual(squares);
        }
        if (tier === 1) expect(Math.abs(all[0]! - all[1]!)).toBeGreaterThanOrEqual(2);
        const want = rows.filter((r) => {
          if (ask === "moreThan") return count(r.id) > count(named);
          if (ask === "fewerThan") return count(r.id) < count(named);
          return count(r.id) === (ask === "fewest" ? Math.min(...all) : Math.max(...all));
        });
        expect(want.length).toBeGreaterThan(0);
        const parts = [...rows.map((r) => `${r.id}=${count(r.id)}`), `top=${want.map((r) => r.id).join("+")}`];
        expect(q.correctId).toBe(parts.join(","));
        sizes.add(all[0]!);
        answers.add(want.length);
      }
      expect(sizes.size).toBeGreaterThanOrEqual(4);
      expect([...answers].sort()).toEqual(tier === 3 ? [1, 2] : [1]);
    }
  });

  it("speaks English and French and rolls new numbers for new seeds", () => {
    const shown = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const q = activity.generateQuestion(1, seed);
      const { presentation } = activity.toPresentation!(q, "en");
      shown.add(JSON.stringify(presentation));
      const fr = activity.toPresentation!(q, "fr").presentation;
      expect(JSON.stringify(fr)).not.toContain("undefined");
    }
    expect(shown.size).toBeGreaterThan(1);
  });
});
