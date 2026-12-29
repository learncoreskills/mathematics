import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { TUNNEL_UNITS } from "../../../../shared/world-games/tunnelwagon";
import activity from "./index";

interface Scene {
  shown: string[];
  targets: number[];
  reveal: string[];
  between: boolean;
}

/** The shortest repeating part of a row of colours. */
const partOf = (row: string[]): string[] => {
  for (let size = 1; ; size++) if (row.every((c, i) => c === row[i % size])) return row.slice(0, size);
};

/** A part written as letters in order of first appearance: red, blue, blue is ABB. */
const shapeOf = (part: string[]): string => {
  const seen = [...new Set(part)];
  return part.map((c) => "ABC"[seen.indexOf(c)]).join("");
};

const read = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  const scene = activity.toPresentation!(q, "en").presentation.scene as unknown as Scene;
  return { q, scene };
};

describe("syllabus-g1-continues-repeating-pattern", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g1-continues-repeating-pattern" }).failures).toEqual([]);
  });

  it("asks for the colours the visible part really gives, inside each tier's range", () => {
    const limits: Record<number, { count: number; top: number }> = { 1: { count: 2, top: 12 }, 2: { count: 2, top: 16 }, 3: { count: 3, top: 20 } };
    for (const tier of [1, 2, 3]) {
      const shapes = new Set<string>();
      const answers = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const { q, scene } = read(tier, seed);
        const part = partOf(scene.shown);
        shapes.add(shapeOf(part));
        // Two whole parts are in view.
        expect(scene.shown.length).toBeGreaterThanOrEqual(part.length * 2);
        expect(scene.targets).toHaveLength(limits[tier]!.count);
        for (const n of scene.targets) {
          expect(n).toBeGreaterThan(scene.shown.length + 1);
          expect(n).toBeLessThanOrEqual(limits[tier]!.top);
        }
        const answer = scene.targets.map((n) => part[(n - 1) % part.length]!);
        expect(q.correctId).toBe(answer.join(","));
        expect(new Set(answer).size).toBeGreaterThan(1);
        expect(scene.reveal).toHaveLength(scene.targets.at(-1)! - scene.shown.length);
        scene.reveal.forEach((c, i) => expect(c).toBe(part[(scene.shown.length + i) % part.length]));
        expect(scene.between).toBe(tier < 3);
        expect(activity.validateAnswer(q, answer.join(",")).correct).toBe(true);
        answers.add(answer.join(","));
      }
      expect([...shapes].sort()).toEqual([...TUNNEL_UNITS[tier - 1]!].sort());
      expect(answers.size).toBeGreaterThan(5);
    }
  });

  it("names a slip for every wrong painting, in English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const tags = q["misconception"] as Record<string, string>;
        for (const id of q.optionIds!) if (id !== q.correctId) expect(tags[id]).toBeDefined();
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toMatch(/undefined|§|\{[abc]\}|\{part\}/);
        }
      }
    }
  });
});
