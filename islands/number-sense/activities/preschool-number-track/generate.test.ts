import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeTrack } from "../../../../shared/world-games/trackfix.js";
import activity from "./index";

type Scene = { tiles: number[]; dots: boolean };

const roll = (tier: number, seed: number, lang: "en" | "fr" = "en") => {
  const q = activity.generateQuestion(tier, seed);
  const shown = activity.toPresentation!(q, lang);
  return { q, shown, scene: shown.presentation.scene as unknown as Scene };
};

const SHAPE: Record<number, { places: number; top: number; misplaced: number }> = {
  1: { places: 5, top: 6, misplaced: 2 },
  2: { places: 7, top: 10, misplaced: 2 },
  3: { places: 8, top: 10, misplaced: 4 },
};

describe("preschool-number-track", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-number-track" }).failures).toEqual([]);
  });

  it("mixes up a counting track that has one lost number inside it", () => {
    for (const tier of [1, 2, 3] as const) {
      const { places, top, misplaced } = SHAPE[tier]!;
      const onTracks = new Set<number>();
      const lostNumbers = new Set<number>();
      for (let seed = 1; seed <= 300; seed++) {
        const { q, scene } = roll(tier, seed);
        expect(scene.tiles).toHaveLength(places);
        const hole = scene.tiles.indexOf(-1);
        expect(hole).toBeGreaterThan(0);
        expect(hole).toBeLessThan(places - 1);
        const sorted = scene.tiles.filter((t) => t >= 0).sort((a, b) => a - b);
        const min = sorted[0]!;
        expect(min).toBeGreaterThanOrEqual(0);
        expect(sorted[sorted.length - 1]!).toBeLessThanOrEqual(top);
        const line = Array.from({ length: places }, (_, i) => min + i);
        const lost = min + hole;
        // the tiles are exactly the counting line without the hole's number
        expect(sorted).toEqual(line.filter((n) => n !== lost));
        expect(scene.tiles.filter((t, i) => t >= 0 && t !== line[i])).toHaveLength(misplaced);

        const fixed = line.map((n, i) => (i === hole ? -1 : n));
        expect(judgeTrack(fixed, lost)).toBe("fixed");
        expect(activity.validateAnswer(q, "fixed").correct).toBe(true);
        // every other number for the hole, and leaving the tiles as they are, is a slip
        for (let n = 0; n <= 10; n++) if (n !== lost) expect(judgeTrack(fixed, n)).not.toBe("fixed");
        expect(judgeTrack(scene.tiles, lost)).toBe("mixed");
        expect(activity.validateAnswer(q, "mixed").correct).toBe(false);

        lostNumbers.add(lost);
        for (const n of line) onTracks.add(n);
      }
      expect(onTracks.size).toBe(top + 1);
      expect(lostNumbers.size).toBeGreaterThanOrEqual(tier === 1 ? 5 : 8);
    }
  });

  it("names each kind of slip", () => {
    expect(judgeTrack([3, 2, -1, 0], 1)).toBe("backward");
    expect(judgeTrack([0, 2, -1, 1], 3)).toBe("mixed");
    expect(judgeTrack([0, 1, -1, 3], 3)).toBe("twice");
    expect(judgeTrack([0, 1, -1, 3], 7)).toBe("skip");
  });

  it("speaks English and French with no missing words", () => {
    for (const tier of [1, 2, 3]) {
      const shown = JSON.stringify([roll(tier, 1, "en").shown.presentation, roll(tier, 1, "fr").shown.presentation]);
      expect(shown).not.toMatch(/undefined|NaN|§|q\.trackfix|"trackfix\./);
    }
  });
});
