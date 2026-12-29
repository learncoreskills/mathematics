import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Payload {
  bubbles: number[];
  rows: { start: number; step: number }[];
}

const tiers = activity.manifest.tiers as number[];

describe("pop-up-one-more", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "pop-up-one-more" }).failures).toEqual([]);
  });

  it("asks for one more or one less from a new start in every row, inside the tier's range", () => {
    for (const tier of tiers) {
      const max = [10, 10, 20][tier - 1]!;
      let more = 0;
      let less = 0;
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = q["payload"] as Payload;
        const answer = q.correctId!.split(">").map(Number);
        expect(p.rows.length).toBe(tier === 1 ? 1 : 3);
        p.rows.forEach(({ start, step }, i) => {
          expect(Math.abs(step)).toBe(1);
          expect(answer[i]).toBe(start + step);
          for (const n of [start, start + step]) {
            expect(n).toBeGreaterThanOrEqual(tier === 3 ? 9 : 0);
            expect(n).toBeLessThanOrEqual(max);
          }
          expect(p.bubbles).toContain(answer[i]);
          if (step > 0) more++;
          else less++;
        });
        // No number serves two rows, so nothing can be copied from another row.
        expect(new Set([...answer, ...p.rows.map((r) => r.start)]).size).toBe(p.rows.length * 2);
        expect(new Set(p.bubbles).size).toBe(p.bubbles.length);
        if (tier === 2) expect(new Set(p.rows.map((r) => r.step)).size).toBe(2);
        if (tier === 3)
          for (const ten of [10, 20]) expect(p.rows.some(({ start, step }) => Math.min(start, start + step) === ten - 1 && Math.max(start, start + step) === ten)).toBe(true);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        for (const id of Object.keys(q["misconception"] as Record<string, string>)) expect(activity.validateAnswer(q, id).correct).toBe(false);
      }
      expect(less).toBeGreaterThan(0);
      if (tier === 1) expect(more).toBeGreaterThan(less);
    }
  });

  it("has a prompt and no missing words in English and French", () => {
    for (const tier of tiers) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toMatch(/undefined|§|\{n\}|q\.bubble/);
        }
      }
    }
  });
});
