import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import {
  ARTS,
  BOXES,
  CIRCLES,
  FLAT_SHAPES,
  judgeHunt,
  OVALS,
  RECTS,
  SOLID_SHAPES,
  TRIANGLES,
  type FlatShape,
  type HuntItem,
  type SolidShape,
} from "../../../../shared/world-games/streethunt.js";
import activity from "./index";

type Scene = { scene: { items: HuntItem[]; target: FlatShape | SolidShape } };

const sceneOf = (tier: number, seed: number, lang: "en" | "fr" = "en"): Scene["scene"] =>
  (activity.toPresentation!(activity.generateQuestion(tier, seed), lang).presentation as unknown as Scene).scene;

const SEEDS = 200;
const rounds = (tier: number): Scene["scene"][] => Array.from({ length: SEEDS }, (_, i) => sceneOf(tier, i + 1));
const idsOf = (items: HuntItem[], shape: string): string[] => items.filter((i) => i.shape === shape).map((i) => i.id);

describe("preschool-shape-hunt", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-shape-hunt" }).failures).toEqual([]);
  });

  it("is solved only by tapping exactly the things with the card's shape", () => {
    for (const tier of [1, 2, 3]) {
      for (const { items, target } of rounds(tier)) {
        const right = idsOf(items, target);
        const all = items.map((i) => i.id);
        expect(right.length).toBeGreaterThanOrEqual(2);
        expect(right.length).toBeLessThanOrEqual(4);
        expect(judgeHunt(items, target, right)).toBe("right");
        expect(judgeHunt(items, target, [])).toBe("missed");
        expect(judgeHunt(items, target, right.slice(1))).toBe("missed");
        expect(judgeHunt(items, target, all)).not.toBe("right");
        expect(items).toHaveLength(tier === 1 ? 6 : 9);
        expect(new Set(items.map((i) => i.art)).size).toBe(items.length);
        expect(new Set(items.map((i) => i.name)).size).toBe(items.length);
        for (const i of items) expect(ARTS[i.shape]).toContain(i.art);
      }
    }
  });

  it("hunts every shape, with no second defensible answer", () => {
    for (const tier of [1, 2, 3]) {
      const all = rounds(tier);
      expect(new Set(all.map((r) => r.target))).toEqual(new Set(tier === 3 ? SOLID_SHAPES : FLAT_SHAPES));
      for (const { items, target } of all) {
        // A square is a rectangle and a cube is a cuboid, so those never sit in the wider hunt.
        if (target === "rectangle") expect(idsOf(items, "square")).toEqual([]);
        if (target === "cuboid") expect(idsOf(items, "cube")).toEqual([]);
      }
    }
  });

  it("varies how many there are to find, so the whole street has to be checked", () => {
    for (const tier of [1, 2, 3]) {
      const counts = new Set(rounds(tier).map((r) => idsOf(r.items, r.target).length));
      expect(counts).toEqual(new Set(tier === 1 ? [2, 3] : [2, 3, 4]));
    }
  });

  it("gets harder: turned things and near misses, then solids with paper-thin look-alikes", () => {
    for (const { items, target } of rounds(1)) {
      expect(items.every((i) => i.angle === 0 && (FLAT_SHAPES as readonly string[]).includes(i.shape))).toBe(true);
      expect(items.length - idsOf(items, target).length).toBeGreaterThanOrEqual(3);
    }
    const second = rounds(2);
    expect(second.some((r) => r.items.some((i) => i.angle !== 0))).toBe(true);
    for (const { items, target } of second) {
      if (target === "square") expect(idsOf(items, "rectangle").length).toBeGreaterThanOrEqual(2);
      if (target === "circle") expect(idsOf(items, "oval")).toHaveLength(1);
    }
    for (const { items } of rounds(3)) {
      expect(items.filter((i) => (FLAT_SHAPES as readonly string[]).includes(i.shape))).toHaveLength(2);
    }
  });

  it("names the slip", () => {
    for (const { items, target } of rounds(3)) {
      const flat = items.find((i) => (FLAT_SHAPES as readonly string[]).includes(i.shape))!;
      expect(judgeHunt(items, target, [flat.id])).toBe("flat_for_solid");
      const other = items.find((i) => i.shape !== target && (SOLID_SHAPES as readonly string[]).includes(i.shape))!;
      expect(judgeHunt(items, target, [other.id])).toBe(`not_${target}`);
    }
  });

  it("draws shapes that are mathematically true", () => {
    for (const art of ARTS.square) {
      const [w, h] = RECTS[art as keyof typeof RECTS];
      expect(w).toBe(h);
    }
    for (const art of ARTS.rectangle) {
      const [w, h] = RECTS[art as keyof typeof RECTS];
      expect(Math.max(w, h) / Math.min(w, h)).toBeGreaterThanOrEqual(1.7);
    }
    for (const art of ARTS.circle) expect(CIRCLES[art as keyof typeof CIRCLES]).toBeGreaterThan(0);
    for (const art of ARTS.oval) {
      const [rx, ry] = OVALS[art as keyof typeof OVALS];
      expect(Math.max(rx, ry) / Math.min(rx, ry)).toBeGreaterThanOrEqual(1.5);
    }
    for (const art of ARTS.triangle) expect(TRIANGLES[art as keyof typeof TRIANGLES]).toHaveLength(3);
    for (const art of ARTS.cube) expect(new Set(BOXES[art as keyof typeof BOXES]).size).toBe(1);
    for (const art of ARTS.cuboid) {
      const sides = BOXES[art as keyof typeof BOXES];
      expect(Math.max(...sides) / Math.min(...sides)).toBeGreaterThanOrEqual(1.7);
    }
  });

  it("speaks both languages with every word filled in", () => {
    for (const lang of ["en", "fr"] as const) {
      for (const tier of [1, 2, 3]) {
        for (let seed = 1; seed <= 60; seed++) {
          const { presentation } = activity.toPresentation!(activity.generateQuestion(tier, seed), lang);
          expect(JSON.stringify(presentation)).not.toMatch(/undefined|§|"sh\./);
        }
      }
    }
  });
});
