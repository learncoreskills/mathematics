import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { PLATE_MAX, PLATE_PLACES, noTotalTwiceRunning, type MissingPlatePayload } from "../../../../shared/fractopia-games/missingPlate.js";
import activity from "./index";

const HALVES: Record<number, number[]> = { 1: [1, 2, 3], 2: [2, 3, 4, 5], 3: [2, 3, 4, 5] };
const LOOKS: Record<number, string> = { 1: "spots", 2: "heap", 3: "lid" };

describe("half-the-set", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "half-the-set" }).failures).toEqual([]);
  });

  it("accepts only half of the number in all on the second plate", () => {
    for (const tier of [1, 2, 3]) {
      const halves = new Set<number>();
      for (let seed = 1; seed <= 100; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = q["payload"] as MissingPlatePayload;
        const half = p.total / 2;
        halves.add(half);
        expect(p.look).toBe(LOOKS[tier]);
        expect(q.correctId).toBe(String(half));
        expect(q.optionIds).toHaveLength(PLATE_MAX + 1);
        const tags = q["misconception"] as Record<string, string>;
        for (const id of q.optionIds!) {
          const right = Number(id) === half;
          expect(activity.validateAnswer(q, id).correct).toBe(right);
          expect(tags[id] === undefined).toBe(right);
        }
        for (const places of p.places) expect([...places].sort((a, b) => a - b)).toEqual(Array.from({ length: PLATE_PLACES }, (_, i) => i));
      }
      expect([...halves].sort((a, b) => a - b)).toEqual(HALVES[tier]);
    }
  });

  it("tells the number in all, never the half", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { total } = q["payload"] as MissingPlatePayload;
        for (const lang of ["en", "fr"] as const) {
          const { presentation } = activity.toPresentation!(q, lang);
          if (presentation.kind !== "choice") throw new Error("expected a choice question");
          expect(presentation.prompt.match(/\d+/g)).toEqual([String(total)]);
        }
      }
    }
  });

  it("varies the number in all from the first seeds on", () => {
    for (const tier of [2, 3]) {
      const totals = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((seed) => (activity.generateQuestion(tier, seed)["payload"] as MissingPlatePayload).total));
      expect(totals.size).toBeGreaterThan(2);
    }
  });

  it("gives two rounds with the same number in all the same key, so a session never plays them in a row", () => {
    const key = noTotalTwiceRunning();
    let previous = { total: 0, key: "" };
    for (let seed = 1; seed <= 60; seed++) {
      const q = activity.generateQuestion(2, seed);
      const { total } = q["payload"] as MissingPlatePayload;
      const next = key(q);
      expect(next === previous.key).toBe(total === previous.total);
      previous = { total, key: next };
    }
  });
});
