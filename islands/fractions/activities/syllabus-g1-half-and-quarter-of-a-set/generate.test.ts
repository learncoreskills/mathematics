import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { RING_LEVELS, type RingGroupsPayload } from "../../../../shared/fractopia-games/ringGroups.js";
import activity from "./index";

/** Shares `n` animals in turns between `groups` rings, as a child would: the size of each ring. */
function share(n: number, groups: number): number[] {
  const rings = Array.from({ length: groups }, () => 0);
  for (let i = 0; i < n; i++) rings[i % groups]!++;
  return rings;
}

const answer = (n: number): string => {
  const half = share(n, 2);
  const quarter = share(n, 4);
  return `${half.join(".")}-${half[0]}-${quarter.join(".")}-${quarter[0]}`;
};

describe("syllabus-g1-half-and-quarter-of-a-set", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g1-half-and-quarter-of-a-set" }).failures).toEqual([]);
  });

  it("is right only with 2 equal rings for half and 4 for a quarter of the same set", () => {
    for (const tier of [1, 2, 3] as const) {
      const { mode, totals } = RING_LEVELS[tier];
      const seen = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const payload = q["payload"] as RingGroupsPayload;
        seen.add(payload.total);
        expect(payload.mode).toBe(mode);
        expect(payload.total % 4).toBe(0);
        expect(new Set(payload.spots).size).toBe(payload.total);
        expect(payload.total / 2).toBeLessThan(payload.max);
        expect(q.correctId).toBe(answer(payload.total));
        expect(activity.validateAnswer(q, answer(payload.total)).correct).toBe(true);
        for (const id of q["optionIds"] as string[]) expect(activity.validateAnswer(q, id).correct).toBe(id === answer(payload.total));
      }
      expect([...seen].sort((a, b) => a - b)).toEqual(totals);
    }
  });

  it("names every slip and gives three hints in both languages", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const tags = q["misconception"] as Record<string, string>;
        expect(Object.keys(tags)).toHaveLength(q.optionIds!.length - 1);
        for (const lang of ["en", "fr"] as const) {
          const { presentation } = activity.toPresentation!(q, lang);
          expect(JSON.stringify(presentation)).not.toMatch(/undefined|NaN|rg\.[a-z]/);
          if (presentation.kind !== "choice") throw new Error("expected a choice question");
          const { ui } = presentation.scene as unknown as { ui: Record<string, string> };
          for (const tag of new Set(Object.values(tags))) expect(ui[`reason.${tag}`], `${lang} ${tag}`).toBeTruthy();
          for (const step of [1, 2, 3]) expect(ui[`hint.${step}`], `${lang} ${step}`).toBeTruthy();
        }
      }
    }
  });
});
