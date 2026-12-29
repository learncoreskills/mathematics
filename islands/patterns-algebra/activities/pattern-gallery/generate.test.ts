import { createRng, runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { giftSong, judgeGift, type GiftRule } from "../../../../shared/world-games/gift.js";
import activity from "./index";

describe("pattern-gallery", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "pattern-gallery" }).failures).toEqual([]);
  });

  it("has a right answer that fits the wish, for many seeds", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 300; seed++) {
        const ask = giftSong(createRng(seed * 101 + tier), { lv: 0, tier });
        const rule = ask.payload["check"] as GiftRule;
        expect(judgeGift(rule, ask.correctId), ask.correctId).toBe("ok");
        const q = activity.generateQuestion(tier, seed);
        const { correctAnswer } = activity.toPresentation!(q, "en");
        expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
        expect(activity.validateAnswer(q, "norepeat").correct).toBe(false);
      }
    }
  });

  it("accepts any pattern the child invents and names each slip", () => {
    const rule: GiftRule = { pieces: ["drum", "bell"], rounds: [2, 3], spots: 6 };
    const judge = (song: string, card: string): string => {
      const full = (s: string): string => [...s].map((c) => ({ d: "drum", b: "bell", h: "horn" })[c]!).join(".");
      return judgeGift(rule, `${full(song)}|${full(card)}`);
    };
    expect(judge("dbdbdb", "db")).toBe("ok");
    expect(judge("bddbdd", "bdd")).toBe("ok");
    expect(judge("dbhdbh", "dbh")).toBe("likes");
    expect(judge("dddddd", "d")).toBe("likes");
    expect(judge("dbbbdd", "db")).toBe("norepeat");
    expect(judge("dbdbdb", "dbdb")).toBe("card");
    expect(judge("dbdbdb", "bd")).toBe("card");
    expect(judgeGift({ ...rule, rounds: [3], spots: 6 }, "drum.bell.drum.bell.drum.bell|drum.bell")).toBe("size");
  });

  it("speaks English and French and rolls new wishes for new seeds", () => {
    const shown = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const q = activity.generateQuestion(1, seed);
      shown.add(JSON.stringify(activity.toPresentation!(q, "en").presentation));
      const fr = JSON.stringify(activity.toPresentation!(q, "fr").presentation);
      expect(fr).not.toContain("undefined");
      expect(fr).not.toContain("§");
    }
    expect(shown.size).toBeGreaterThan(1);
  });
});
