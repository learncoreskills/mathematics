import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Scene = {
  game: string;
  wagons: string[];
  depot: { id: string; emoji: string }[];
};

const sceneOf = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  const { correctAnswer, presentation } = activity.toPresentation!(q, "en");
  const scene = (presentation as unknown as { scene: Scene }).scene;
  return { q, scene, correctAnswer: String(correctAnswer) };
};

describe("pattern-train", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "pattern-train" }).failures).toEqual([]);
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

  it("the right train takes turns, and the damage is one the child can only mend by reading the turns", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 60; seed++) {
        const { q, scene, correctAnswer } = sceneOf(tier, seed);
        expect(scene.game).toBe("couple");
        // Only the train's own two instruments are offered: nothing can be ruled out without reading.
        expect(scene.depot.length).toBe(2);
        const [a, b] = scene.depot.map((c) => c.id) as [string, string];
        expect(a).not.toBe(b);
        const right = correctAnswer.split(",");
        expect(right.length).toBe(tier === 1 ? 6 : 7);
        right.forEach((id, i) => expect(id).toBe(i % 2 === 0 ? right[0] : right[1]));
        expect(new Set(right)).toEqual(new Set([a, b]));

        // The damaged train: empty wagons and wrong instruments, always inside the train for tiers 1 and 2.
        const empties = scene.wagons.flatMap((w, i) => (w === "" ? [i] : []));
        const wrongs = scene.wagons.flatMap((w, i) => (w !== "" && w !== right[i] ? [i] : []));
        expect(empties.length).toBe(tier === 1 ? 1 : tier === 2 ? 0 : 2);
        expect(wrongs.length).toBe(tier === 1 ? 0 : 1);
        if (tier < 3) for (const i of [...empties, ...wrongs]) expect(i > 0 && i < right.length - 1).toBe(true);
        // Only one train takes turns AND keeps most of what is shown: the mend is unique.
        const filled = scene.wagons.filter((w) => w !== "").length;
        const flipped = right.map((id) => (id === a ? b : a));
        const agree = (train: string[]) => scene.wagons.filter((w, i) => w !== "" && w === train[i]).length;
        expect(agree(right)).toBe(filled - wrongs.length);
        expect(agree(flipped)).toBe(wrongs.length === 0 ? 0 : filled - agree(right));
        expect(agree(right)).toBeGreaterThan(agree(flipped));
        // The damaged train itself is not the answer.
        expect(scene.wagons.join(",")).not.toBe(correctAnswer);

        // Every other train is refused and names a slip.
        const tags = q["misconception"] as Record<string, string>;
        for (const id of q["optionIds"] as string[]) {
          if (id === q.correctId) continue;
          expect(activity.validateAnswer(q, id).correct).toBe(false);
          expect(tags[id]).toBeDefined();
        }
      }
    }
  });

  it("tiers differ in the thinking: a gap, then a swap, then both", () => {
    const kinds = [1, 2, 3].map((tier) => {
      const { scene } = sceneOf(tier, 7);
      return `${scene.wagons.filter((w) => w === "").length}`;
    });
    expect(kinds).toEqual(["1", "0", "2"]);
  });

  it("speaks English and French and rolls new trains for new seeds", () => {
    const shown = new Set<string>();
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { presentation } = activity.toPresentation!(q, "en");
        shown.add(JSON.stringify(presentation));
        const fr = JSON.stringify(activity.toPresentation!(q, "fr").presentation);
        expect(fr).not.toContain("undefined");
        expect(fr).not.toMatch(/§|"q\.|"train\.|"tr\./);
        expect(JSON.stringify(presentation)).not.toMatch(/§|"q\.|"train\.|"tr\./);
      }
    }
    expect(shown.size).toBeGreaterThan(10);
  });
});
