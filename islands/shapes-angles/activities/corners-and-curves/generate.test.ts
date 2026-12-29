import { createRng, runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { homeOf, hoopsRound, judgeHoops, outlineOf, POOLS, traits, type HoopId, type HoopShape } from "../../../../shared/world-games/hoops";
import activity from "./index";

const SEEDS = 200;
const rounds = (tier: number): HoopShape[][] =>
  Array.from({ length: SEEDS }, (_, i) => (hoopsRound(createRng(i + 1), { lv: 0, tier }).payload as { shapes: HoopShape[] }).shapes);
const sorted = (shapes: HoopShape[], overlap: boolean): Record<string, HoopId> => Object.fromEntries(shapes.map((s) => [s.id, homeOf(s, overlap)]));

describe("corners-and-curves", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "corners-and-curves" }).failures).toEqual([]);
  });

  it("reads corners and curves truthfully from every outline", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const rng = createRng(seed);
      for (const n of POOLS.straight) expect(traits(outlineOf(rng, n)), n).toEqual({ corner: true, curve: false, straight: true });
      for (const n of POOLS.round) expect(traits(outlineOf(rng, n)), n).toEqual({ corner: false, curve: true, straight: false });
      for (const n of POOLS.mixed) expect(traits(outlineOf(rng, n)), n).toMatchObject({ corner: true, curve: true });
      expect(traits(outlineOf(rng, "stadium"))).toEqual({ corner: false, curve: true, straight: true });
    }
  });

  it("always fills every hoop, and only the right sorting is accepted", () => {
    for (const tier of [1, 2, 3]) {
      const overlap = tier === 3;
      for (const shapes of rounds(tier)) {
        expect(shapes).toHaveLength(tier === 1 ? 4 : 6);
        expect(new Set(shapes.map((s) => s.name)).size).toBe(shapes.length);
        expect(new Set(shapes.map((s) => homeOf(s, overlap))).size).toBe(overlap ? 3 : 2);
        const right = sorted(shapes, overlap);
        expect(judgeHoops(shapes, right, overlap)).toBe("ok");
        for (const s of shapes) {
          for (const hoop of (overlap ? ["corner", "both", "curve"] : ["corner", "none"]) as HoopId[]) {
            if (hoop !== right[s.id]) expect(judgeHoops(shapes, { ...right, [s.id]: hoop }, overlap)).not.toBe("ok");
          }
        }
      }
    }
  });

  it("gets harder: tier 2 adds shapes where round does not mean no corner", () => {
    expect(rounds(1).flat().every((s) => !(s.corner && s.curve))).toBe(true);
    expect(rounds(2).every((r) => r.some((s) => s.corner && s.curve))).toBe(true);
    expect(rounds(2).some((r) => r.some((s) => s.name === "stadium"))).toBe(true);
  });

  it("draws the same outlines in French as in English", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = activity.generateQuestion(3, seed);
      const paths = (lang: "en" | "fr") => (activity.toPresentation!(q, lang).presentation as unknown as { scene: { shapes: HoopShape[] } }).scene.shapes.map((s) => s.path);
      expect(paths("fr")).toEqual(paths("en"));
    }
  });

  it("speaks English and French with a reason for each slip", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      const q = activity.generateQuestion(tier, 5);
      expect(activity.validateAnswer(q, "ok").correct).toBe(true);
      expect(activity.validateAnswer(q, "not-an-answer").correct).toBe(false);
      for (const lang of ["en", "fr"] as const) {
        const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
        expect(shown).not.toMatch(/undefined|NaN|§/);
        expect(shown).toContain("reason.");
      }
    }
  });
});
