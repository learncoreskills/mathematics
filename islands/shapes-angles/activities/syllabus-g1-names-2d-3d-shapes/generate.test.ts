import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { FLAT_NAMES, LOOK_ALIKES, SOLID_NAMES, type CartShape } from "../../../../shared/world-games/shapecart.js";
import activity from "./index";

const shapesOf = (tier: number, seed: number): CartShape[] => (activity.generateQuestion(tier, seed)["payload"] as { shapes: CartShape[] }).shapes;

describe("syllabus-g1-names-2d-3d-shapes", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g1-names-2d-3d-shapes" }).failures).toEqual([]);
  });

  it("the answer is every shape's group and name, in the order shown", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 100; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const shapes = shapesOf(tier, seed);
        expect(shapes).toHaveLength(tier + 1);
        for (const s of shapes) {
          const names: readonly string[] = s.group === "flat" ? FLAT_NAMES : SOLID_NAMES;
          expect(names).toContain(s.shape);
        }
        expect(new Set(shapes.map((s) => s.group)).size).toBe(2);
        const right = shapes.map((s) => `${s.group}.${s.shape}`).join(",");
        expect(q.correctId).toBe(right);
        expect(activity.validateAnswer(q, right).correct).toBe(true);
        const swapped = right.replace(/^(flat|solid)/, (g) => (g === "flat" ? "solid" : "flat"));
        expect(activity.validateAnswer(q, swapped).correct).toBe(false);
      }
    }
  });

  it("asks for all six flat names and all six solid names, and every look-alike pair", () => {
    for (const tier of [2, 3]) {
      const seen = new Set<string>();
      const pairs = new Set<string>();
      for (let seed = 1; seed <= 400; seed++) {
        const shapes = shapesOf(tier, seed);
        for (const s of shapes) seen.add(`${s.group}.${s.shape}`);
        for (const [flat, solid] of LOOK_ALIKES) {
          if (shapes.some((s) => s.group === "flat" && s.shape === flat) && shapes.some((s) => s.group === "solid" && s.shape === solid)) pairs.add(`${flat}/${solid}`);
        }
      }
      expect(seen.size).toBe(12);
      expect(pairs.size).toBe(LOOK_ALIKES.length);
    }
  });

  it("starts upright with common shapes, then turns them, and always mixes in a look-alike pair at the top", () => {
    for (let seed = 1; seed <= 100; seed++) {
      for (const s of shapesOf(1, seed)) {
        expect(s.turn).toBe(0);
        expect(["pentagon", "hexagon", "cuboid", "pyramid"]).not.toContain(s.shape);
      }
      const top = shapesOf(3, seed);
      const has = (group: string, shape: string): boolean => top.some((s) => s.group === group && s.shape === shape);
      expect(LOOK_ALIKES.some(([flat, solid]) => has("flat", flat) && has("solid", solid))).toBe(true);
    }
    expect(Array.from({ length: 20 }, (_, i) => shapesOf(2, i + 1)).some((shapes) => shapes.some((s) => s.turn !== 0))).toBe(true);
  });

  it("speaks French and rolls new shapes for new seeds", () => {
    const shown = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const q = activity.generateQuestion(1, seed);
      const fr = activity.toPresentation!(q, "fr").presentation;
      expect(JSON.stringify(fr)).not.toMatch(/undefined|§/);
      shown.add(JSON.stringify(fr));
    }
    expect(shown.size).toBeGreaterThan(5);
  });
});
