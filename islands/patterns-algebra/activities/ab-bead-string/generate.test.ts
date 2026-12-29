import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("ab-bead-string", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "ab-bead-string" }).failures).toEqual([]);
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

  it("threads an AB pattern: the answer alternates on from the last bead, and longer at higher tiers", () => {
    for (const [tier, slots] of [[1, 2], [2, 3], [3, 4]] as const) {
      const firsts = new Set<boolean>();
      const lengths = new Set<number>();
      for (let seed = 1; seed <= 100; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { shown, bowl } = q["payload"] as { shown: { id: string }[]; bowl: { id: string }[] };
        const all = [...shown.map((b) => b.id), ...q.correctId!.split(",")];
        expect(all.length - shown.length).toBe(slots);
        expect(new Set(all).size).toBe(2);
        all.forEach((id, i) => expect(id).toBe(all[i % 2]));
        expect(bowl.map((b) => b.id)).toEqual(expect.arrayContaining([all[0], all[1]]));
        expect(bowl.length).toBe(tier === 1 ? 2 : 3);
        firsts.add(all[shown.length] === all[0]);
        lengths.add(shown.length);
      }
      expect(firsts.size).toBe(2);
      // Two full AB repeats at least, stopping after B (4) or after A (5).
      expect([...lengths].sort()).toEqual([4, 5]);
    }
  });
});
