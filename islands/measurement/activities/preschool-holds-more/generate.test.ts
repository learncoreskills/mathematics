import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { SPLASH, type CupRound } from "../../../../shared/world-games/cupmatch";
import activity from "./index";

describe("preschool-holds-more", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-holds-more" }).failures).toEqual([]);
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

  it("gives the bigger animal the cup that holds more, with no shortcut by shape", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { rounds } = q["payload"] as { rounds: CupRound[] };
        const answer = (q.correctId ?? "").split(",");
        let n = 0;
        let tallerWins = 0;
        for (const round of rounds) {
          const got = round.animals.map((a) => {
            const id = answer[n++];
            return { a, cup: round.cups.find((c) => c.id === id)! };
          });
          got.sort((x, y) => x.a.size - y.a.size);
          for (const c of round.cups) expect(Math.abs(c.w * c.h - c.splashes * SPLASH)).toBeLessThan(c.h);
          for (let i = 1; i < got.length; i++) expect(got[i]!.cup.splashes - got[i - 1]!.cup.splashes).toBeGreaterThanOrEqual(2);
          const byHeight = got.every((g, i) => i === 0 || g.cup.h > got[i - 1]!.cup.h);
          const byWidth = got.every((g, i) => i === 0 || g.cup.w > got[i - 1]!.cup.w);
          if (byHeight) tallerWins++;
          if (tier === 3) expect(byHeight || byWidth).toBe(false);
          if (tier === 2) expect(byHeight).not.toBe(byWidth);
        }
        if (tier === 2) expect(tallerWins).toBe(1);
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
});
