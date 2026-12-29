import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { ARTS } from "../../../../shared/world-games/streethunt";
import activity from "./index";

describe("preschool-shapes-around", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-shapes-around" }).failures).toEqual([]);
  });

  it("accepts its own correct answer and refuses a wrong one", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 12; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { correctAnswer } = activity.toPresentation!(q, "en");
        expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
        expect(activity.validateAnswer(q, "not-an-answer").correct).toBe(false);
      }
    }
  });

  it("offers exactly one true name for the thing's shape, and every card is sometimes right", () => {
    const answers = new Map<number, Set<string>>();
    const offered = new Map<number, Set<string>>();
    for (const tier of [1, 2, 3]) {
      answers.set(tier, new Set());
      offered.set(tier, new Set());
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { art, parts } = q["payload"] as { art: string; parts: number[][][] };
        const drawn = (Object.keys(ARTS) as (keyof typeof ARTS)[]).find((s) => (ARTS[s] as readonly string[]).includes(art))!;
        const [sx, sy] = (q["payload"] as { stretch: [number, number] }).stretch;
        // A stretched square thing is a rectangle and a stretched round thing an oval, clearly so.
        if (sx !== sy) expect(Math.max(sx, sy) / Math.min(sx, sy)).toBeGreaterThan(1.3);
        const shape = sx === sy ? drawn : drawn === "square" ? "rectangle" : "oval";
        expect(q.correctId).toBe(shape);
        answers.get(tier)!.add(shape);
        // A square is also a rectangle and a cube is also a cuboid, so those never sit beside them.
        if (shape === "square") expect(q.optionIds).not.toContain("rectangle");
        if (shape === "cube") expect(q.optionIds).not.toContain("cuboid");
        expect(q.optionIds).toContain(shape);
        expect(new Set(q.optionIds).size).toBe(tier === 1 ? 3 : 4);
        if (tier === 2 && shape === "rectangle") expect(q.optionIds).toContain("square");
        if (tier === 2 && shape === "circle") expect(q.optionIds).toContain("oval");
        if (tier === 2 && shape === "oval") expect(q.optionIds).toContain("circle");
        // Tier 3 names solids only, so no card matches a face or the traced line.
        if (tier === 3) for (const id of q.optionIds!) expect(["sphere", "cube", "cylinder", "cone", "cuboid"]).toContain(id);
        for (const id of q.optionIds!) {
          offered.get(tier)!.add(id);
          expect(activity.validateAnswer(q, id).correct).toBe(id === shape);
        }
        // The line closes on itself: each part ends where the next begins.
        parts.forEach((part, i) => {
          const [x, y] = part.at(-1)!;
          const [nx, ny] = parts[(i + 1) % parts.length]![0]!;
          expect(Math.hypot(x! - nx!, y! - ny!)).toBeLessThan(0.5);
        });
      }
      expect([...answers.get(tier)!].sort()).toEqual([...offered.get(tier)!].sort());
    }
    expect(answers.get(1)!.size).toBe(4);
    expect(answers.get(2)!.size).toBe(5);
    expect(answers.get(3)!.size).toBe(5);
  });

  it("never asks the same shape or thing twice in a row, and mixes every shape in", () => {
    for (const tier of [1, 2, 3] as const) {
      for (let seed = 1; seed <= 40; seed++) {
        const { questions } = activity.createSession(tier, seed, { questionCount: 30 });
        expect(questions).toHaveLength(30);
        const art = (i: number) => (questions[i]!["payload"] as { art: string }).art;
        for (let i = 1; i < questions.length; i++) {
          expect(questions[i]!.correctId).not.toBe(questions[i - 1]!.correctId);
          expect(art(i)).not.toBe(art(i - 1));
        }
        const shapes = tier === 1 ? 4 : 5;
        expect(new Set(questions.slice(0, shapes).map((q) => q.correctId)).size).toBe(shapes);
      }
    }
  });

  it("shows different shapes in the first samples of the flat tiers", () => {
    const first = [1, 2].flatMap((tier) => [1, 2].map((seed) => activity.generateQuestion(tier, seed).correctId));
    expect(new Set(first).size).toBeGreaterThan(1);
  });

  it("speaks English and French and rolls new numbers for new seeds", () => {
    const shown = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const q = activity.generateQuestion(1, seed);
      const { presentation } = activity.toPresentation!(q, "en");
      shown.add(JSON.stringify(presentation));
      const fr = activity.toPresentation!(q, "fr").presentation;
      expect(JSON.stringify(fr)).not.toContain("undefined");
    }
    expect(shown.size).toBeGreaterThan(1);
  });
});
