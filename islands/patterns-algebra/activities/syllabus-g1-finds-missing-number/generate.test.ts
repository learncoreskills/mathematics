import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Payload {
  mode: "hop" | "end";
  pads: "all" | "marks" | "none";
  max: number;
  choices: number;
  start: number;
  hop?: number;
  flag?: number;
}

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, p: q["payload"] as Payload, key: Number(q.correctId) };
};

/** The whole sentence `start + hop = flag`, with the answer put in the hidden place. */
const whole = (p: Payload, key: number) => ({
  start: p.start,
  hop: p.hop ?? key,
  flag: p.flag ?? key,
});

describe("syllabus-g1-finds-missing-number", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g1-finds-missing-number" }).failures).toEqual([]);
  });

  it.each([1, 2, 3])("tier %i asks mostly for the missing hop, also in the first rounds played", (tier) => {
    expect([1, 2].map((seed) => roll(tier, seed).p.mode).sort()).toEqual(["end", "hop"]);
    let hops = 0;
    for (let seed = 1; seed <= 600; seed++) if (roll(tier, seed).p.mode === "hop") hops++;
    expect(hops / 600).toBeGreaterThan(0.55);
  });

  it.each([1, 2, 3])("tier %i hides the hop or the landing pad of a true hop", (tier) => {
    const modes = new Set<string>();
    const answers = new Set<number>();
    for (let seed = 1; seed <= 400; seed++) {
      const { q, p, key } = roll(tier, seed);
      modes.add(p.mode);
      answers.add(key);
      const hidden = p.mode === "end" ? "flag" : "hop";
      expect(p[hidden], "the answer is not on the screen").toBeUndefined();
      expect(Object.keys(p).filter((k) => k === "start" || k === "hop" || k === "flag")).toHaveLength(2);
      const { start, hop, flag } = whole(p, key);
      expect(start + hop).toBe(flag);
      expect(start).toBeGreaterThanOrEqual(1);
      expect(hop).toBeGreaterThanOrEqual(2);
      expect(hop).toBeLessThanOrEqual(9);
      if (tier === 1) expect(flag).toBeLessThanOrEqual(10);
      else {
        expect(flag).toBeGreaterThanOrEqual(11);
        expect(flag).toBeLessThanOrEqual(20);
      }
      if (tier === 3) expect(start).toBeLessThan(10);
      expect(p.pads).toBe(["all", "marks", "none"][tier - 1]);
      expect(q["optionIds"] as string[]).toContain(q.correctId);
      expect(key).toBeLessThanOrEqual(p.choices);
    }
    expect([...modes].sort()).toEqual(["end", "hop"]);
    expect(answers.size).toBeGreaterThanOrEqual(6);
  });

  it("gives a reason, a hint and both languages for every wrong number", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 100; seed++) {
        const { q } = roll(tier, seed);
        const tags = q["misconception"] as Record<string, string>;
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        for (const lang of ["en", "fr"] as const) {
          const shown = activity.toPresentation!(q, lang).presentation as unknown as { scene: { ui: Record<string, string> } };
          for (const step of [1, 2, 3]) expect(shown.scene.ui[`hint.${step}`]).toBeTruthy();
          for (const id of q["optionIds"] as string[]) {
            if (id === q.correctId) continue;
            expect(activity.validateAnswer(q, id).correct).toBe(false);
            expect(shown.scene.ui[`reason.${tags[id]}`], `${lang} ${tags[id]}`).toBeTruthy();
          }
          expect(JSON.stringify(shown)).not.toMatch(/undefined|§/);
        }
      }
    }
  });
});
