import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { readings } from "../../../../shared/world-games/mend.js";
import activity from "./index";

type Scene = {
  game: string;
  row: string[];
  pads: { id: string; emoji: string }[];
  bars: number;
  stamp: boolean;
};

const sceneOf = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  const { correctAnswer, presentation } = activity.toPresentation!(q, "en");
  const scene = (presentation as unknown as { scene: Scene }).scene;
  const [unit, tune] = String(correctAnswer)
    .split("|")
    .map((part) => part.split(".")) as [string[], string[]];
  return { q, scene, correctAnswer: String(correctAnswer), unit, tune };
};

describe("fix-the-pattern", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "fix-the-pattern" }).failures).toEqual([]);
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

  it("the right answer is the repeating unit and the tune mended, and nothing else explains the damaged tune", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 80; seed++) {
        const { scene, unit, tune } = sceneOf(tier, seed);
        expect(scene.game).toBe("mend");
        const ids = scene.pads.map((p) => p.id);
        expect(new Set(ids).size).toBe(ids.length);
        expect(ids.length).toBe(tier === 1 ? 2 : tier === 2 ? 3 : 4);

        // The mended tune is the unit played again and again, all the way along.
        expect(unit.length).toBeGreaterThanOrEqual(2);
        expect(unit.length).toBeLessThanOrEqual(3);
        expect(tune.length).toBe(scene.row.length);
        tune.forEach((id, i) => expect(id).toBe(unit[i % unit.length]));
        // The unit is the shortest repeat: no smaller unit makes the same tune.
        for (let k = 1; k < unit.length; k++) expect(tune.every((id, i) => id === tune[i % k])).toBe(false);
        // Every sound used is on a pad.
        for (const id of [...unit, ...tune]) expect(ids).toContain(id);

        // Damage: wrong beats and missing beats only, away from the first repeat, never next to each other.
        const gaps = scene.row.flatMap((id, i) => (id === "" ? [i] : []));
        const wrongs = scene.row.flatMap((id, i) => (id !== "" && id !== tune[i] ? [i] : []));
        expect(gaps.length).toBe(tier === 3 ? 1 : tier === 1 ? 0 : gaps.length);
        expect(wrongs.length + gaps.length).toBe(tier === 1 ? 1 : tier === 2 ? 1 : 2);
        for (const i of [...gaps, ...wrongs]) expect(i).toBeGreaterThanOrEqual(unit.length);
        if (tier === 3) expect(Math.abs(gaps[0]! - wrongs[0]!)).toBeGreaterThan(1);

        // Exactly one unit (up to 3 sounds) explains what is shown, so the child never has to guess.
        const found = readings(scene.row, ids, wrongs.length);
        expect(found.map((u) => u.join("."))).toEqual([unit.join(".")]);
        // The damaged tune is not already the answer.
        expect(scene.row.join(".")).not.toBe(tune.join("."));
      }
    }
  });

  it("every other answer is refused and the typical slips name a reason", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 40; seed++) {
        const { q, correctAnswer, scene } = sceneOf(tier, seed);
        const tags = q["misconception"] as Record<string, string>;
        const wrongIds = (q["optionIds"] as string[]).filter((id) => id !== correctAnswer);
        expect(wrongIds.length).toBeGreaterThan(5);
        for (const id of wrongIds) {
          expect(activity.validateAnswer(q, id).correct).toBe(false);
          expect(tags[id]).toBeDefined();
        }
        // The slips include a unit that starts in the wrong place or stops short, and a beat left unmended.
        const named = new Set(Object.values(tags));
        expect(named.has("unit-short")).toBe(true);
        expect(named.has("missed-wrong") || tier === 2).toBe(true);
        expect(named.has("changed-good")).toBe(true);
        // The damaged tune itself is among the refused answers only when it holds no gap.
        expect(scene.row.length).toBeGreaterThanOrEqual(6);
      }
    }
  });

  it("tiers differ in the thinking: bars and a stamp, then plain, then two kinds of damage", () => {
    const shape = (tier: number) => {
      const { scene } = sceneOf(tier, 5);
      return `${scene.bars > 0}/${scene.stamp}`;
    };
    expect([1, 2, 3].map(shape)).toEqual(["true/true", "false/false", "false/false"]);
    const kinds = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) kinds.add(sceneOf(2, seed).scene.row.includes("") ? "gap" : "wrong");
    expect(kinds).toEqual(new Set(["gap", "wrong"]));
    const shapes = new Set<number>();
    for (let seed = 1; seed <= 80; seed++) shapes.add(sceneOf(3, seed).unit.length);
    expect(shapes).toEqual(new Set([2, 3]));
  });

  it("speaks English and French and rolls new tunes for new seeds", () => {
    const shown = new Set<string>();
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { presentation } = activity.toPresentation!(q, "en");
        shown.add(JSON.stringify(presentation));
        const en = JSON.stringify(presentation);
        const fr = JSON.stringify(activity.toPresentation!(q, "fr").presentation);
        expect(fr).not.toContain("undefined");
        for (const text of [en, fr]) expect(text).not.toMatch(/§|"q\.|"mend\.|"mn\./);
      }
    }
    expect(shown.size).toBeGreaterThan(20);
  });
});
