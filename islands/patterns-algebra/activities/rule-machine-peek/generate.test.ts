import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Payload {
  start: number;
  boxes: number;
  flagAt: number;
  flag: number;
  dials: number[];
}

const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);

function rounds(tier: number) {
  return SEEDS.map((seed) => {
    const q = activity.generateQuestion(tier, seed);
    const [step, last] = q.correctId!.split(":").map(Number) as [number, number];
    return { q, p: q["payload"] as Payload, step, last };
  });
}

describe("rule-machine-peek", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "rule-machine-peek" }).failures).toEqual([]);
  });

  it("has one rule that fits the flag, and the last box follows that rule", () => {
    for (const tier of [1, 2, 3]) {
      for (const { q, p, step, last } of rounds(tier)) {
        expect(p.dials.filter((d) => p.start + d * p.flagAt === p.flag)).toEqual([step]);
        expect(last).toBe(p.start + step * (p.boxes - 1));
        expect(p.flagAt).toBeLessThan(p.boxes - 1);
        for (let i = 0; i < p.boxes; i++) {
          expect(p.start + step * i).toBeGreaterThanOrEqual(0);
          expect(p.start + step * i).toBeLessThanOrEqual(tier === 1 ? 20 : 30);
        }
        expect(activity.validateAnswer(q, `${step}:${last}`).correct).toBe(true);
        // Copying the start or the flag, or stopping one box short, is never enough.
        for (const n of [p.start, p.flag, last - step]) expect(activity.validateAnswer(q, `${step}:${n}`).correct).toBe(false);
      }
    }
  });

  it("gets harder by tier: more jumps to the flag, then shrinking strips too", () => {
    for (const tier of [1, 2, 3]) {
      const all = rounds(tier);
      expect(new Set(all.map((r) => r.p.flagAt))).toEqual(new Set([tier]));
      const rules = [[1, 2, 3, 4, 5], [2, 3, 4, 5, 6], [-5, -4, -3, -2, 2, 3, 4, 5]][tier - 1]!;
      expect(new Set(all.map((r) => r.step))).toEqual(new Set(rules));
      expect(new Set(all.map((r) => r.last)).size).toBeGreaterThan(5);
      // The first two seeds, the ones shown as samples, ask different rules.
      expect(all[0]!.step).not.toBe(all[1]!.step);
    }
    expect(rounds(3)[0]!.step).toBeLessThan(0);
  });

  it("never asks the same rule twice in a row in a session", () => {
    for (const tier of [1, 2, 3]) {
      for (const seed of SEEDS.slice(0, 40)) {
        const rules = activity.createSession(tier, seed, { questionCount: 12 }).questions.map((q) => q.correctId!.split(":")[0]);
        expect(rules).toHaveLength(12);
        rules.slice(1).forEach((rule, i) => expect(rule).not.toBe(rules[i]));
      }
    }
  });

  it("names every offered slip in English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (const { q } of rounds(tier).slice(0, 20)) {
        const tags = q["misconception"] as Record<string, string>;
        const wrong = (q["optionIds"] as string[]).filter((id) => id !== q.correctId);
        expect(Object.keys(tags).sort()).toEqual(wrong.sort());
        for (const lang of ["en", "fr"] as const) {
          for (const tag of Object.values(tags)) expect(activity.strings[lang][`reason.${tag}`]).toBeTruthy();
          expect(JSON.stringify(activity.toPresentation!(q, lang).presentation)).not.toMatch(/undefined|§/);
        }
      }
    }
  });
});
