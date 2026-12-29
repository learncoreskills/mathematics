import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { HOOP_FIGURES, type FigureShape, type HoopRope } from "../../../../shared/world-games/tidehoops";
import activity from "./index";

/** Names an outline from its geometry alone: closed straight sides, how many, their lengths and corners. */
function nameOf(figure: FigureShape): string {
  const points = figure.points;
  if (!points || figure.gap || figure.bulge) return "other";
  if (points.length === 3) return "triangle";
  if (points.length !== 4) return "other";
  const sides = points.map(([x, y], i) => {
    const [nx, ny] = points[(i + 1) % 4]!;
    return [nx - x, ny - y] as const;
  });
  const square = sides.every(([x, y], i) => Math.abs(x * sides[(i + 1) % 4]![0] + y * sides[(i + 1) % 4]![1]) < 1e-9);
  if (!square) return "other";
  const lengths = sides.map(([x, y]) => Math.hypot(x, y));
  return Math.abs(lengths[0]! - lengths[1]!) < 1e-9 ? "square" : "rectangle";
}

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  const payload = q["payload"] as { shapes: HoopRope[]; hoops: { id: string }[] };
  return { q, shapes: payload.shapes, hoops: payload.hoops.map((h) => h.id) };
};

describe("tilted-shape-sort", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "tilted-shape-sort" }).failures).toEqual([]);
  });

  it("puts every shape in the hoop its geometry names, however it is turned or sized", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 100; seed++) {
        const { q, shapes, hoops } = roll(tier, seed);
        expect(shapes).toHaveLength(tier + 3);
        expect(hoops).toHaveLength(tier === 1 ? 2 : 3);
        // A square is also a rectangle: the two hoops never appear together.
        expect(hoops.includes("square") && hoops.includes("rectangle")).toBe(false);
        const homes = shapes.map((s) => {
          const name = nameOf(HOOP_FIGURES[s.figure]);
          if (hoops[1] === "rectangle") expect(name).not.toBe("square");
          return hoops.includes(name) ? name : "other";
        });
        expect(q.correctId).toBe(shapes.map((s, i) => `${s.id}=${homes[i]!}`).join(","));
        expect([...new Set(homes)].sort()).toEqual([...hoops].sort());
        for (const s of shapes) expect(s.turn % 90, "never standing square to the screen").not.toBe(0);
        expect(new Set(shapes.map((s) => s.size)).size).toBeGreaterThan(1);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        expect(activity.validateAnswer(q, "not-an-answer").correct).toBe(false);
      }
    }
  });

  it("asks different rounds: both second hoops, and close look-alikes on the top tier", () => {
    for (const tier of [1, 2, 3]) {
      const seconds = new Set<string>();
      const answers = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) {
        const { q, shapes, hoops } = roll(tier, seed);
        seconds.add(hoops[1]!);
        answers.add(q.correctId!);
        if (tier === 3) expect(shapes.some((s) => s.figure === "curvy" || s.figure === "open")).toBe(true);
      }
      expect([...seconds].sort()).toEqual(["rectangle", "square"]);
      expect(answers.size).toBeGreaterThan(5);
    }
  });

  it("speaks English and French without naming a shape in its spoken label", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const { q } = roll(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const scene = activity.toPresentation!(q, lang).presentation as unknown as { scene: { shapes: HoopRope[] } };
          const labels = scene.scene.shapes.map((s) => s.label);
          expect(new Set(labels).size).toBe(labels.length);
          for (const label of labels) expect(label).not.toMatch(/§|undefined|triangle|rectangle|square|carré/i);
          expect(JSON.stringify(scene)).not.toMatch(/§|undefined/);
        }
      }
    }
  });
});
