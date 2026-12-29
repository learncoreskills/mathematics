import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { CLIP_MAX, judgeClips } from "../../../../shared/world-games/clipguess";
import activity from "./index";

type Scene = { len: number; thing: string; sample: string; known: number; knownThing: string };

const scene = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, s: (activity.toPresentation!(q, "en").presentation as unknown as { scene: Scene }).scene };
};

const RANGE: Record<number, [number, number]> = { 1: [2, 8], 2: [4, 11], 3: [5, 12] };
const SAMPLE: Record<number, string> = { 1: "under", 2: "apart", 3: "none" };

describe("guess-the-clips", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "guess-the-clips" }).failures).toEqual([]);
  });

  it("asks for the true length, in the range and with the support of its tier", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      const lengths = new Set<number>();
      for (let seed = 1; seed <= 60; seed++) {
        const { q, s } = scene(tier, seed);
        lengths.add(s.len);
        const [low, high] = RANGE[tier]!;
        expect(s.len).toBeGreaterThanOrEqual(low);
        expect(s.len).toBeLessThanOrEqual(Math.min(high, CLIP_MAX));
        expect(s.sample).toBe(SAMPLE[tier]);
        if (tier === 3) {
          expect(s.known).toBeGreaterThanOrEqual(2);
          expect(s.known).toBeLessThan(s.len);
          expect(s.knownThing).not.toBe(s.thing);
        }
        expect(activity.validateAnswer(q, String(s.len)).correct).toBe(true);
        for (const wrong of [String(s.len - 1), String(s.len + 1), "short", "past", "low", "high"]) {
          expect(activity.validateAnswer(q, wrong).correct).toBe(false);
        }
      }
      expect(lengths.size).toBeGreaterThanOrEqual(6);
    }
  });

  it("needs a close guess, a full row and a right count", () => {
    expect(judgeClips(5, 6, 6, 6)).toBe("6");
    expect(judgeClips(7, 6, 6, 6)).toBe("6");
    expect(judgeClips(4, 6, 6, 6)).toBe("low");
    expect(judgeClips(8, 6, 6, 6)).toBe("high");
    expect(judgeClips(6, 5, 6, 6)).toBe("short");
    expect(judgeClips(6, 7, 6, 6)).toBe("past");
    expect(judgeClips(6, 6, 5, 6)).toBe("5");
  });

  it("speaks French", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const q = activity.generateQuestion(3, seed);
      expect(JSON.stringify(activity.toPresentation!(q, "fr").presentation)).not.toContain("undefined");
    }
  });
});
