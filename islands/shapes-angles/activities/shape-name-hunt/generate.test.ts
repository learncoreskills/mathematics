import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { SPELL_SHAPES, spellName, type SpellShapeId } from "../../../../shared/world-games/spellshape.js";
import activity from "./index";

const SIDES: Record<SpellShapeId, number> = { circle: 0, triangle: 3, square: 4, rectangle: 4, pentagon: 5, hexagon: 6 };

interface Payload {
  points: string;
  tiles: { en: string[]; fr: string[] };
  boxes: { en: number; fr: number };
}

/** Can `word` be written with these tiles, each used once, in exactly `count` of them (0 = any)? */
function spellable(word: string, tiles: string[], count: number, used = 0): boolean {
  if (word === "") return count === 0 || used === count;
  return tiles.some((t, i) => word.startsWith(t) && spellable(word.slice(t.length), tiles.filter((_, k) => k !== i), count, used + 1));
}

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, shape: q.correctId as SpellShapeId, payload: q["payload"] as Payload };
};

const sideLengths = (points: string): number[] => {
  const p = points.split(" ").map((s) => s.split(",").map(Number));
  return p.map(([x, y], i) => Math.hypot(p[(i + 1) % p.length]![0]! - x!, p[(i + 1) % p.length]![1]! - y!));
};

describe("shape-name-hunt", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "shape-name-hunt" }).failures).toEqual([]);
  });

  it("draws the shape whose name is the answer", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const { shape, payload } = roll(tier, seed);
        if (shape === "circle") {
          expect(payload.points).toBe("");
          continue;
        }
        const lengths = sideLengths(payload.points);
        expect(lengths).toHaveLength(SIDES[shape]);
        const ratio = Math.max(...lengths) / Math.min(...lengths);
        if (shape === "square") expect(ratio).toBeLessThan(1.05);
        if (shape === "rectangle") expect(ratio).toBeGreaterThan(1.8);
        for (const xy of payload.points.split(/[ ,]/).map(Number)) {
          expect(xy).toBeGreaterThanOrEqual(0);
          expect(xy).toBeLessThanOrEqual(200);
        }
      }
    }
  });

  it("can always write the right name and also a look-alike name, in both languages", () => {
    for (const tier of [1, 2, 3]) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const { shape, payload } = roll(tier, seed);
        seen.add(shape);
        for (const lang of ["en", "fr"] as const) {
          const tiles = payload.tiles[lang];
          const boxes = payload.boxes[lang];
          expect(spellable(spellName(lang, shape), tiles, boxes)).toBe(true);
          const others = SPELL_SHAPES.filter((s) => s !== shape);
          // With boxes, a tier 2 look-alike may have another length; it can still be started on the sign.
          if (tier !== 2) expect(others.some((s) => spellable(spellName(lang, s), tiles, boxes))).toBe(true);
          else expect(others.some((s) => spellable(spellName(lang, s), tiles, 0))).toBe(true);
          expect(tiles.join("").startsWith(spellName(lang, shape))).toBe(false);
        }
      }
      expect(seen.size).toBe(SPELL_SHAPES.length);
    }
  });

  it("accepts the right name, and tags another name or a misspelling", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const { q, shape } = roll(tier, seed);
        expect(activity.validateAnswer(q, shape).correct).toBe(true);
        const tags = q["misconception"] as Record<string, string>;
        for (const wrong of [...SPELL_SHAPES.filter((s) => s !== shape), "spelling"]) {
          expect(activity.validateAnswer(q, wrong).correct).toBe(false);
          expect(tags[wrong]).toBeDefined();
        }
      }
    }
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      const q = activity.generateQuestion(tier, 4);
      for (const lang of ["en", "fr"] as const) {
        const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
        expect(shown).toContain(`"lang":"${lang}"`);
        expect(shown).not.toMatch(/undefined|§/);
      }
    }
  });
});
