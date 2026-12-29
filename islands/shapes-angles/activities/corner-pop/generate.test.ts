import { createRng, runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { APART, CLEAR, judgeBalloons, layout, place, SHAPES, spotsOf, TIER_SHAPES, trace, type Spot } from "../../../../shared/world-games/balloons";
import activity from "./index";

const CORNERS: Record<string, number> = {
  triangle: 3, square: 4, rectangle: 4, circle: 0, oval: 0, pentagon: 5, hexagon: 6, trapezoid: 4, semicircle: 2, quarter: 3,
  drop: 1, leaf: 2, arch: 2, stadium: 0, heart: 2, ell: 6, arrow: 7, house: 5, dshape: 2, oneRound: 3, twoRound: 2, bite: 5,
};

describe("corner-pop", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "corner-pop" }).failures).toEqual([]);
  });

  it("finds the right number of corners on every shape, however it is turned", () => {
    expect(Object.keys(SHAPES).sort()).toEqual(Object.keys(CORNERS).sort());
    for (const [name, edges] of Object.entries(SHAPES)) {
      for (const angle of [0, 45, 150, 300]) {
        expect(spotsOf(place(edges, angle)).filter((s) => s.kind === "corner").length, name).toBe(CORNERS[name]);
      }
    }
  });

  it("can lay balloons on every shape of every tier, clear of each other and of the shape", () => {
    for (const [tier, names] of Object.entries(TIER_SHAPES)) {
      for (const name of names) {
        for (const angle of tier === "1" ? [0] : [30, 45, 60, 120, 135, 150, 180, 210, 225, 300, 315, 330]) {
          const edges = place(SHAPES[name]!, angle);
          const found = layout(createRng(angle + 1), edges, 3);
          expect(found, `${name} at ${angle}`).toBeDefined();
          if (SHAPES[name]!.some((e) => e.c)) expect(found!.some((s) => s.kind === "curve"), `${name} at ${angle}: no balloon on a curve`).toBe(true);
          const ring = trace(edges);
          found!.forEach((s, i) => {
            expect(Math.min(...ring.map((p) => Math.hypot(p[0] - s.bx, p[1] - s.by)))).toBeGreaterThanOrEqual(CLEAR);
            for (const o of found!.slice(i + 1)) expect(Math.hypot(o.bx - s.bx, o.by - s.by)).toBeGreaterThanOrEqual(APART);
          });
        }
      }
    }
  });

  it("mixes corners and curves at tier 3, with a shape without corners only now and then", () => {
    let none = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const { spots } = activity.generateQuestion(3, seed)["payload"] as { spots: Spot[] };
      expect(spots.some((s) => s.kind === "curve")).toBe(true);
      if (!spots.some((s) => s.kind === "corner")) none++;
    }
    expect(none).toBeGreaterThan(0);
    expect(none).toBeLessThan(40);
  });

  it("ties no balloon where a straight edge turns smoothly into a curve", () => {
    // The arch has five edges: two bottom corners, five middles and the one join inside its round top.
    expect(spotsOf(place(SHAPES["arch"]!, 0))).toHaveLength(8);
  });

  it("accepts exactly the corners of the shape shown, and varies the count", () => {
    for (const tier of [1, 2, 3]) {
      const counts = new Set<number>();
      for (let seed = 1; seed <= 80; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { shape, spots } = q["payload"] as { shape: string; spots: Spot[] };
        const corners = spots.filter((s) => s.kind === "corner").map((s) => s.id);
        const others = spots.filter((s) => s.kind !== "corner");
        expect(corners.length).toBe(CORNERS[shape]);
        expect(others.length).toBeGreaterThanOrEqual(2);
        counts.add(corners.length);
        expect(activity.validateAnswer(q, judgeBalloons(spots, corners)).correct).toBe(true);
        for (const other of others) expect(activity.validateAnswer(q, judgeBalloons(spots, [...corners, other.id])).correct).toBe(false);
        if (corners.length > 0) expect(judgeBalloons(spots, corners.slice(1))).toBe("missed");
      }
      expect(counts.has(0)).toBe(true);
      expect(counts.size).toBeGreaterThanOrEqual(3);
    }
  });
});
