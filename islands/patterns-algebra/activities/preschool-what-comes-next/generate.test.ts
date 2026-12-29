import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Piece = { id: string; emoji: string; name: string };
type Scene = {
  game: string;
  shown: Piece[];
  target: Piece;
  spots: number;
  captions: boolean;
  pairs: boolean;
};

const sceneOf = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  const { correctAnswer, presentation } = activity.toPresentation!(q, "en");
  const scene = (presentation as unknown as { scene: Scene }).scene;
  return { q, scene, correctAnswer: String(correctAnswer) };
};

describe("preschool-what-comes-next", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-what-comes-next" }).failures).toEqual([]);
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

  it("the right lights follow the two instruments taking turns, read from the beats on the screen", () => {
    const targets = new Set<string>();
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 60; seed++) {
        const { scene, correctAnswer } = sceneOf(tier, seed);
        expect(scene.game).toBe("lights");
        expect(scene.spots).toBe(tier === 1 ? 4 : tier === 2 ? 6 : 8);
        expect(scene.captions).toBe(tier === 1);
        expect(scene.pairs).toBe(tier === 1);

        // The beats shown take turns between exactly two instruments, at least two full repeats.
        const [a, b] = scene.shown as [Piece, Piece];
        expect(a.id).not.toBe(b.id);
        expect(scene.shown.length).toBeGreaterThanOrEqual(4);
        scene.shown.forEach((p, i) => expect(p.id).toBe(i % 2 === 0 ? a.id : b.id));
        expect([a.id, b.id]).toContain(scene.target.id);
        targets.add(scene.target.id === a.id ? "first" : "second");

        // Rebuild the answer from the screen alone: spot j is the instrument at beat shown.length + j.
        const expected = Array.from({ length: scene.spots }, (_, j) => ((scene.shown.length + j) % 2 === 0 ? a.id : b.id) === scene.target.id ? "x" : "o").join("");
        expect(correctAnswer).toBe(expected);
        // Lit and dark spots both occur, and they alternate: no spot can be read off by looking only at the options.
        expect(expected).toMatch(/^(xo)+$|^(ox)+$/);
      }
    }
    expect(targets).toEqual(new Set(["first", "second"]));
  });

  it("the spots start on the instrument after the last beat, so the start varies", () => {
    const starts = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const { correctAnswer } = sceneOf(2, seed);
      starts.add(correctAnswer[0]!);
    }
    expect(starts).toEqual(new Set(["x", "o"]));
  });

  it("every other row of lights is refused and names a slip", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 10; seed++) {
        const { q, correctAnswer } = sceneOf(tier, seed);
        const tags = q["misconception"] as Record<string, string>;
        const ids = q["optionIds"] as string[];
        expect(new Set(ids).size).toBe(ids.length);
        expect(ids.length).toBe(2 ** (tier === 1 ? 4 : tier === 2 ? 6 : 8));
        const flipped = correctAnswer.replace(/./g, (c) => (c === "x" ? "o" : "x"));
        for (const id of ids) {
          if (id === q["correctId"]) continue;
          expect(activity.validateAnswer(q, id).correct).toBe(false);
          expect(tags[id]).toBeDefined();
          if (id === flipped) expect(tags[id]).toBe("wrong-start");
        }
        expect(tags[flipped]).toBe("wrong-start");
        expect(tags["x".repeat(correctAnswer.length)]).toBe("extra-some");
      }
    }
  });

  it("speaks English and French and rolls new stages for new seeds", () => {
    const shown = new Set<string>();
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { presentation } = activity.toPresentation!(q, "en");
        shown.add(JSON.stringify(presentation));
        const fr = JSON.stringify(activity.toPresentation!(q, "fr").presentation);
        expect(fr).not.toContain("undefined");
        expect(fr).not.toMatch(/§|"q\.|"lt\./);
        expect(JSON.stringify(presentation)).not.toMatch(/§|"q\.|"lt\./);
      }
    }
    expect(shown.size).toBeGreaterThan(10);
  });
});
