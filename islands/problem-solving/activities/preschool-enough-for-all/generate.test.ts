import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Scene {
  scene: { sides: { who: "children" | "things"; count: number; cells: { at: number }[] }[]; dial: { id: string; art: string[][] }[] };
}

const read = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  const { scene } = activity.toPresentation!(q, "en").presentation as unknown as Scene;
  const children = scene.sides.find((s) => s.who === "children")!;
  const things = scene.sides.find((s) => s.who === "things")!;
  return { q, scene, children, things };
};

describe("preschool-enough-for-all", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-enough-for-all" }).failures).toEqual([]);
  });

  it("is answered by the difference between the two amounts", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const { q, scene, children, things } = read(tier, seed);
        const diff = things.count - children.count;
        const expected = diff === 0 ? "same" : `${diff > 0 ? "extra" : "short"}:${String(Math.abs(diff))}`;
        expect(q.correctId).toBe(expected);
        expect(Math.abs(diff)).toBeLessThanOrEqual(Math.min(tier, 2));
        expect(scene.dial).toHaveLength(2 * Math.min(tier, 2) + 1);
        expect(activity.validateAnswer(q, expected).correct).toBe(true);
        for (const stop of scene.dial) if (stop.id !== expected) expect(activity.validateAnswer(q, stop.id).correct).toBe(false);
        for (const side of scene.sides) expect(side.cells).toHaveLength(side.count);
        // Every dial position has its own picture, with one column for each child or thing it speaks of.
        expect(new Set(scene.dial.map((stop) => JSON.stringify(stop.art))).size).toBe(scene.dial.length);
        for (const stop of scene.dial) expect(stop.art).toHaveLength(Number(stop.id.split(":")[1] ?? 1));
      }
    }
  });

  it("grows the groups by tier, with every verdict in either card order", () => {
    for (const [tier, least, most] of [
      [1, 2, 5],
      [2, 4, 7],
      [3, 7, 10],
    ] as const) {
      const verdicts = new Set<string>();
      const first = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const { q, scene } = read(tier, seed);
        for (const side of scene.sides) {
          expect(side.count).toBeGreaterThanOrEqual(least);
          expect(side.count).toBeLessThanOrEqual(most);
        }
        verdicts.add(String(q.correctId).split(":")[0]!);
        first.add(scene.sides[0]!.who);
      }
      expect([...verdicts].sort()).toEqual(["extra", "same", "short"]);
      expect(first.size).toBe(2);
    }
  });

  it("speaks French with no missing words", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 30; seed++) {
        const shown = JSON.stringify(activity.toPresentation!(activity.generateQuestion(tier, seed), "fr").presentation);
        expect(shown).not.toContain("undefined");
        expect(shown).not.toContain("§");
      }
    }
  });
});
