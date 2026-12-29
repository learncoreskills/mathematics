import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("what-comes-next", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "what-comes-next" }).failures).toEqual([]);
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

  it("asks for first, next or last of a routine, with the glowing stop at that place", () => {
    for (const tier of [1, 2, 3]) {
      const asked = new Set<string>();
      const places = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { stops, glow, cards } = q["payload"] as {
          stops: { id: string; pic?: string }[];
          glow: number;
          cards: { id: string }[];
        };
        const kind = String(q["promptKey"]);
        const steps = cards.map((c) => Number(c.id));
        const seen = stops.flatMap((s, i) => (s.pic === undefined ? [] : [i]));
        const expected = kind === "cvFirst" ? 0 : kind === "cvNext" ? seen[seen.length - 1]! + 1 : stops.length - 1;
        asked.add(kind);
        places.add(steps.indexOf(expected));
        expect(glow).toBe(expected);
        expect(q.correctId).toBe(String(expected));
        expect(steps).toHaveLength(3);
        // every card is a step the path does not show, so none can be ruled out by looking
        for (const step of steps) expect(seen).not.toContain(step);
      }
      expect([...asked].sort()).toEqual(tier === 3 ? ["cvFirst", "cvLast", "cvNext"] : ["cvLast", "cvNext"]);
      expect(places.size).toBe(3);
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
