import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Payload {
  start: number;
  stop: number;
  pads: number[];
  dots: boolean;
}

const tiers = activity.manifest.tiers as number[];

describe("preschool-count-backward", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-count-backward" }).failures).toEqual([]);
  });

  it("asks for every number counting back, one less each time, down to 0 or the flag", () => {
    for (const tier of tiers) {
      const starts = new Set<number>();
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = q["payload"] as Payload;
        starts.add(p.start);
        const hops = q.correctId!.split(">").map(Number);
        expect(hops).toEqual(Array.from({ length: p.start - p.stop }, (_, i) => p.start - 1 - i));
        for (const n of [p.start, ...hops]) expect(p.pads).toContain(n);
        expect(new Set(p.pads).size).toBe(p.pads.length);
        // A bigger number floats in the pond, so "tap the biggest" is not enough.
        expect(Math.max(...p.pads)).toBeGreaterThan(p.start);
        if (tier < 3) expect(p.stop).toBe(0);
        else expect(Math.min(...p.pads)).toBeLessThan(p.stop);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        for (const id of Object.keys(q["misconception"] as Record<string, string>)) expect(activity.validateAnswer(q, id).correct).toBe(false);
      }
      expect(starts.size).toBeGreaterThanOrEqual(4);
    }
  });

  it("names the slip: counting on, skipping, stopping early and going past", () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = activity.generateQuestion(3, seed);
      const { start, stop } = q["payload"] as Payload;
      const tags = q["misconception"] as Record<string, string>;
      expect(tags[String(start + 1)]).toBe("forward");
      expect(tags[String(start - 2)]).toBe("skip");
      expect(tags[String(start - 1)]).toBe("short");
      expect(tags[`${q.correctId!}>${String(stop - 1)}`]).toBe("past");
    }
  });

  it("has no missing words in English and French", () => {
    for (const tier of tiers) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toMatch(/undefined|§|\{[nm]\}|q\.frogback|"frog\./);
        }
      }
    }
  });
});
