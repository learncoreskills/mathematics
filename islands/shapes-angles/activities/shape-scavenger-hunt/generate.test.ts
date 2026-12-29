import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { GRASS, RAIN_ARTS, judgeRain, type Shower } from "../../../../shared/world-games/solidrain.js";
import activity from "./index";

const rounds = (tier: number) =>
  Array.from({ length: 60 }, (_, k) => {
    const q = activity.generateQuestion(tier, k + 1);
    return { q, showers: (q["payload"] as { showers: Shower[] }).showers };
  });

const matches = (s: Shower): number[] => s.items.flatMap((item, i) => (item.solid === s.target ? [i] : []));
const solved = (showers: Shower[]): number[] => showers.map((s) => matches(s)[0] ?? GRASS);

describe("shape-scavenger-hunt", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "shape-scavenger-hunt" }).failures).toEqual([]);
  });

  it("has at most one match per shower, and every drawing really is its solid", () => {
    for (const tier of [1, 2, 3]) {
      for (const { showers } of rounds(tier)) {
        const arts = showers.flatMap((s) => s.items.map((i) => i.art));
        expect(new Set(arts).size).toBe(arts.length);
        for (const shower of showers) {
          expect(shower.items).toHaveLength(3);
          expect(matches(shower).length).toBeLessThanOrEqual(1);
          for (const item of shower.items) expect(RAIN_ARTS[item.solid] as readonly string[]).toContain(item.art);
          // A cube is also a cuboid, so it never counts as a wrong thing in a cuboid shower.
          if (shower.target === "cuboid") expect(shower.items.map((i) => i.solid)).not.toContain("cube");
        }
      }
    }
  });

  it("gets harder: empty showers from tier 2, a changing sign at tier 3", () => {
    for (const { showers } of rounds(1)) {
      expect(showers).toHaveLength(3);
      expect(showers.every((s) => matches(s).length === 1)).toBe(true);
      expect(new Set(solved(showers)).size).toBeGreaterThan(1);
    }
    for (const tier of [2, 3]) {
      for (const { showers } of rounds(tier)) {
        expect(showers).toHaveLength(4);
        const empty = showers.filter((s) => matches(s).length === 0).length;
        expect(empty).toBeGreaterThanOrEqual(1);
        expect(empty).toBeLessThanOrEqual(2);
        expect(new Set(showers.map((s) => s.target)).size).toBe(tier === 3 ? 2 : 1);
      }
    }
    expect(new Set(rounds(2).map((r) => r.showers[0]!.target)).size).toBe(5);
  });

  it("is right only when the basket is under the match, or on the grass when there is none", () => {
    for (const tier of [1, 2, 3]) {
      for (const { q, showers } of rounds(tier)) {
        const right = solved(showers);
        expect(judgeRain(showers, right)).toBe(q.correctId);
        for (const [w, at] of right.entries()) {
          for (const other of [GRASS, 0, 1, 2].filter((p) => p !== at)) {
            const slip = judgeRain(showers, right.map((r, i) => (i === w ? other : r)));
            expect(slip).not.toBe("right");
            // Tier 1 has no grass spot, so the screen can never send "missed" there.
            if (tier > 1 || other !== GRASS) expect(q["optionIds"]).toContain(slip);
          }
        }
      }
    }
  });
});
