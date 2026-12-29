import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeRoads, ROAD_BINS, type RoadBin, type RoadPiece } from "../../../../shared/world-games/roadsort";
import activity from "./index";

type Scene = { scene: { pieces: RoadPiece[]; bins: RoadBin[] } };

const sceneOf = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, ...(activity.toPresentation!(q, "en").presentation as unknown as Scene).scene };
};

const rightCrates = (pieces: RoadPiece[]): Partial<Record<string, RoadBin>> => Object.fromEntries(pieces.map((p) => [p.id, ROAD_BINS[p.form]]));

describe("curved-or-straight-sort", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "curved-or-straight-sort" }).failures).toEqual([]);
  });

  it("is right only when every line is in the crate its shape asks for", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 60; seed++) {
        const { q, pieces, bins } = sceneOf(tier, seed);
        const right = rightCrates(pieces);
        expect(judgeRoads(pieces, right)).toBe("right");
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        for (const p of pieces) {
          // A straight line is a single "H" stroke (only turned); a curved one has no straight stroke at all.
          const straightStroke = / [HV] /.test(p.path);
          const curveStroke = /[QCA] /.test(p.path);
          expect(ROAD_BINS[p.form]).toBe(straightStroke && curveStroke ? "both" : curveStroke ? "curved" : "straight");
          for (const bin of bins.filter((b) => b !== ROAD_BINS[p.form])) {
            const slip = judgeRoads(pieces, { ...right, [p.id]: bin });
            expect(slip).not.toBe("right");
            expect(activity.validateAnswer(q, slip).correct).toBe(false);
            expect((q["misconception"] as Record<string, string>)[slip]).toBe(slip);
          }
        }
      }
    }
  });

  it("gets harder by tier and never settles on one rule", () => {
    for (const tier of [1, 2, 3]) {
      const forms = new Set<string>();
      const counts = new Set<number>();
      const firstCrate = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const { pieces, bins } = sceneOf(tier, seed);
        expect(bins.length).toBe(tier === 3 ? 3 : 2);
        expect(pieces.length).toBe(tier === 1 ? 4 : 5);
        const truths = pieces.map((p) => ROAD_BINS[p.form]);
        for (const bin of bins) expect(truths).toContain(bin);
        for (const p of pieces) forms.add(p.form);
        counts.add(truths.filter((t) => t === "straight").length);
        firstCrate.add(truths[0]!);
        if (tier === 2) expect(pieces.map((p) => p.form)).toEqual(expect.arrayContaining(["lean", "gentle"]));
      }
      expect(counts.size).toBeGreaterThan(1);
      expect(firstCrate.size).toBe(tier === 3 ? 3 : 2);
      expect(forms.has("lean")).toBe(tier > 1);
      expect(forms.has("hook")).toBe(tier === 3);
      if (tier === 3) expect(forms.has("bend")).toBe(false);
    }
  });

  it("draws curves as even arcs, so no curved piece looks partly straight", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 60; seed++) {
        for (const p of sceneOf(tier, seed).pieces) expect(p.path).not.toMatch(/[QCSTL] /);
      }
    }
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      const q = activity.generateQuestion(tier, 1);
      for (const lang of ["en", "fr"] as const) expect(JSON.stringify(activity.toPresentation!(q, lang).presentation)).not.toContain("§");
    }
  });
});
