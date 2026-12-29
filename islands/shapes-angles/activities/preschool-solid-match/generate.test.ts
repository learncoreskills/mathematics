import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { FLIP_PAIRS, judgeFlip } from "../../../../shared/world-games/solidflip.js";
import type { SolidName } from "../../../../shared/world-games/nametags.js";
import activity from "./index";

describe("preschool-solid-match", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-solid-match" }).failures).toEqual([]);
  });

  it("deals exactly one right name card for every picture card", () => {
    const seen = new Set<string>();
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 80; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { pics, deck } = q["payload"] as { pics: { solid: SolidName }[]; deck: SolidName[] };
        expect(pics).toHaveLength(FLIP_PAIRS[tier]!);
        expect(new Set(deck).size).toBe(deck.length);
        expect([...deck].sort()).toEqual(pics.map((p) => p.solid).sort());
        for (const p of pics) seen.add(`${tier} ${p.solid}`);
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        for (const id of q.optionIds!) if (id !== "right") expect(activity.validateAnswer(q, id).correct).toBe(false);
      }
    }
    // Every solid turns up at every tier.
    expect(seen.size).toBe(12);
  });

  it("judges a yes or a no by the solid's name", () => {
    expect(judgeFlip("sphere", "sphere", true)).toBe("right");
    expect(judgeFlip("sphere", "cube", false)).toBe("right");
    expect(judgeFlip("sphere", "sphere", false)).toBe("miss_sphere");
    expect(judgeFlip("sphere", "cube", true)).toBe("mix_cube_sphere");
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      const q = activity.generateQuestion(tier, 5);
      for (const lang of ["en", "fr"] as const) {
        const text = JSON.stringify(activity.toPresentation!(q, lang).presentation);
        expect(text).not.toMatch(/undefined|§/);
      }
    }
  });
});
