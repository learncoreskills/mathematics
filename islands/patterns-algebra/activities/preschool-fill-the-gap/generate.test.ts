import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { isLoop, loopsOneChangeAway } from "../../../../shared/world-games/splice.js";
import activity from "./index";

type Scene = {
  game: string;
  row: string[];
  pads: { id: string; emoji: string; name: string }[];
  unit: string[];
  target: number;
  captions: boolean;
  counter: boolean;
};

const sceneOf = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  const { correctAnswer, presentation } = activity.toPresentation!(q, "en");
  const scene = (presentation as unknown as { scene: Scene }).scene;
  return { q, scene, correctAnswer: String(correctAnswer), tune: String(correctAnswer).split(".") };
};

/** The shortest repeat of a tune. */
const periodOf = (tune: string[]): number => {
  for (let p = 1; p <= tune.length; p++) if (tune.every((id, i) => id === tune[i % p])) return p;
  return tune.length;
};

const tiers = activity.manifest.tiers as number[];

describe("preschool-fill-the-gap", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-fill-the-gap" }).failures).toEqual([]);
  });

  it("accepts its own correct answer and refuses a wrong one", () => {
    for (const tier of tiers) {
      for (let seed = 1; seed <= 12; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { correctAnswer } = activity.toPresentation!(q, "en");
        expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
        expect(activity.validateAnswer(q, "not-an-answer").correct).toBe(false);
      }
    }
  });

  it("the right answer is the unit played again and again, the wanted number of beats, and one change away from what is shown", () => {
    for (const tier of tiers) {
      for (let seed = 1; seed <= 120; seed++) {
        const { scene, tune } = sceneOf(tier, seed);
        expect(scene.game).toBe("splice");
        const ids = scene.pads.map((p) => p.id);
        expect(new Set(ids).size).toBe(ids.length);
        expect(ids.length).toBe(tier === 1 ? 2 : tier === 2 ? 3 : 4);
        for (const id of [...tune, ...scene.row]) expect(ids).toContain(id);

        // The mended tune is a short unit (2 or 3 sounds) repeated, exactly `target` beats long.
        const p = periodOf(tune);
        expect(p).toBeGreaterThanOrEqual(2);
        expect(p).toBeLessThanOrEqual(3);
        expect(tune.length).toBe(scene.target);
        expect(tune.length).toBeGreaterThanOrEqual(6);
        expect(tune.length).toBeLessThanOrEqual(10);
        expect(tune.length).toBeGreaterThanOrEqual(p * 2);

        // What is shown is one beat short (a beat fell out) or one beat over (an extra slipped in), and does not look right.
        const diff = scene.row.length - tune.length;
        expect([-1, 1]).toContain(diff);
        // Tier 1 tunes always take turns by twos (the card shows it), so only two-sound repeats are read there.
        const reach = tier === 1 ? 2 : 3;
        expect(isLoop(scene.row, reach)).toBe(false);
        // The first repeat is untouched and the damage has a beat after it.
        expect(scene.row.slice(0, p)).toEqual(tune.slice(0, p));
        expect(scene.row.at(-1)).toBe(tune.at(-1));

        // Exactly one way of putting in (or taking out) one beat makes a loop, and it is the answer: no guess is needed.
        const fixes = loopsOneChangeAway(scene.row, diff < 0 ? "drop" : "extra", ids, reach);
        expect([...fixes]).toEqual([tune.join(".")]);
        // Counting settles which job it is: fewer beats than wanted means put one in, more means take one out.
        expect(diff < 0 ? scene.row.length < scene.target : scene.row.length > scene.target).toBe(true);
      }
    }
  });

  it("every other answer is refused and the typical slips name a reason", () => {
    for (const tier of tiers) {
      for (let seed = 1; seed <= 40; seed++) {
        const { q, correctAnswer, scene } = sceneOf(tier, seed);
        const tags = q["misconception"] as Record<string, string>;
        const wrongIds = (q["optionIds"] as string[]).filter((id) => id !== correctAnswer);
        expect(wrongIds.length).toBeGreaterThan(5);
        for (const id of wrongIds) {
          expect(activity.validateAnswer(q, id).correct).toBe(false);
          expect(tags[id]).toBeDefined();
        }
        const named = new Set(Object.values(tags));
        // Leaving the tune as it is, the wrong fix of the right job, and the wrong job are all named.
        expect(named.has("unchanged")).toBe(true);
        const dropped = scene.row.length < scene.target;
        expect(named.has(dropped ? "wrong-place" : "took-wrong")).toBe(true);
        expect(named.has(dropped ? "took-out" : "added-instead")).toBe(true);
        expect(tags[scene.row.join(".")]).toBe("unchanged");
      }
    }
  });

  it("tiers differ in the thinking: a card and names, then a named job, then a job to work out by counting", () => {
    const support = (tier: number) => {
      const { scene } = sceneOf(tier, 5);
      return `${scene.unit.length > 0}/${scene.captions}/${scene.counter}`;
    };
    expect([1, 2, 3].map(support)).toEqual(["true/true/true", "false/false/true", "false/false/false"]);

    const jobs = (tier: number) => new Set(Array.from({ length: 80 }, (_, i) => { const { scene, tune } = sceneOf(tier, i + 1); return scene.row.length < tune.length ? "drop" : "extra"; }));
    expect(jobs(1)).toEqual(new Set(["drop"]));
    expect(jobs(2)).toEqual(new Set(["drop", "extra"]));
    expect(jobs(3)).toEqual(new Set(["drop", "extra"]));

    // The question names the job in tiers 1 and 2 and leaves it to the child in tier 3.
    const prompts = (tier: number) => new Set(Array.from({ length: 40 }, (_, i) => activity.generateQuestion(tier, i + 1)["promptKey"] as string));
    expect(prompts(1).size).toBe(1);
    expect(prompts(2).size).toBe(2);
    expect(prompts(3).size).toBe(1);

    const periods = (tier: number) => new Set(Array.from({ length: 120 }, (_, i) => periodOf(sceneOf(tier, i + 1).tune)));
    expect(periods(1)).toEqual(new Set([2]));
    expect(periods(2)).toEqual(new Set([2, 3]));
    expect(periods(3)).toEqual(new Set([2, 3]));
  });

  it("speaks English and French and rolls new tunes for new seeds", () => {
    const shown = new Set<string>();
    for (const tier of tiers) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { presentation } = activity.toPresentation!(q, "en");
        shown.add(JSON.stringify(presentation));
        const en = JSON.stringify(presentation);
        const fr = JSON.stringify(activity.toPresentation!(q, "fr").presentation);
        expect(fr).not.toContain("undefined");
        for (const text of [en, fr]) expect(text).not.toMatch(/§|"q\.|"splice\.|"sp\.|\{n\}/);
      }
    }
    expect(shown.size).toBeGreaterThan(20);
  });
});
