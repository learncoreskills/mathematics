import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import type { ShadowWall } from "../../../../shared/world-games/oddshadow";
import activity from "./index";

const wallsOf = (tier: number, seed: number): { walls: ShadowWall[]; correct: string } => {
  const q = activity.generateQuestion(tier, seed);
  return { walls: (q["payload"] as { walls: ShadowWall[] }).walls, correct: q.correctId ?? "" };
};

describe("shape-shadow-match", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "shape-shadow-match" }).failures).toEqual([]);
  });

  it("puts exactly one other shape on every wall, and the answer names it", () => {
    const places = new Set<string>();
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const { walls, correct } = wallsOf(tier, seed);
        const answers = correct.split(".");
        expect(walls).toHaveLength(tier === 1 ? 2 : 3);
        expect(answers).toHaveLength(walls.length);
        walls.forEach(({ shadows }, w) => {
          const at = Number(answers[w]!.slice(1));
          const partners = shadows.filter((_, i) => i !== at);
          expect(partners[0]!.kind).toBe(partners[1]!.kind);
          expect(shadows[at]!.kind).not.toBe(partners[0]!.kind);
          // Size and colour differ on all three, so neither points at the answer.
          expect(new Set(shadows.map((s) => s.scale)).size).toBe(3);
          expect(new Set(shadows.map((s) => s.colour)).size).toBe(3);
          // A square is also a rectangle and a diamond: never on one wall together.
          const kinds = shadows.map((s) => s.kind);
          expect(kinds.includes("square") && (kinds.includes("rectangle") || kinds.includes("rhombus"))).toBe(false);
          const outlines = new Set(partners.map((s) => JSON.stringify([s.points, s.rx, s.ry])));
          expect(outlines.size).toBe(tier === 3 ? 2 : 1);
          if (tier === 1) expect(shadows.every((s) => s.angle === 0)).toBe(true);
          places.add(`${String(tier)}:${String(at)}`);
        });
      }
    }
    expect(places.size).toBe(9);
  });

  it("accepts its own answer, and gives a reason in both languages for tapping a partner", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = activity.generateQuestion(tier, seed);
        expect(activity.validateAnswer(q, q.correctId ?? "").correct).toBe(true);
        for (const id of (q["optionIds"] as string[]).filter((o) => o !== q.correctId)) {
          expect(activity.validateAnswer(q, id).correct).toBe(false);
        }
        for (const lang of ["en", "fr"] as const) {
          expect(JSON.stringify(activity.toPresentation!(q, lang).presentation)).not.toMatch(/undefined|§/);
        }
      }
    }
  });
});
