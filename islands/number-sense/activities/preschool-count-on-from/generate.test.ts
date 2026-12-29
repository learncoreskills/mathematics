import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Payload {
  hidden: number;
  loose: number;
  stones: number[];
}

const tiers = activity.manifest.tiers as number[];

describe("preschool-count-on-from", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-count-on-from" }).failures).toEqual([]);
  });

  it("counts on from the number on the leaf to the total, one more for each duck", () => {
    for (const tier of tiers) {
      const totals = new Set<number>();
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = q["payload"] as Payload;
        const path = Array.from({ length: p.loose }, (_, i) => p.hidden + 1 + i);
        totals.add(p.hidden + p.loose);
        expect(q.correctId).toBe(path.join(">"));
        for (const n of [1, ...path, p.hidden]) expect(p.stones).toContain(n);
        // Stones past the total, so "use the biggest" is not enough.
        expect(Math.max(...p.stones)).toBeGreaterThan(p.hidden + p.loose);
        expect(p.hidden + p.loose).toBeLessThanOrEqual(20);
        if (tier === 3) {
          expect(p.hidden).toBeGreaterThanOrEqual(11);
          expect(p.loose).toBeGreaterThanOrEqual(4);
        }
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        for (const id of Object.keys(q["misconception"] as Record<string, string>)) expect(activity.validateAnswer(q, id).correct).toBe(false);
      }
      expect(totals.size).toBeGreaterThanOrEqual(5);
    }
  });

  it("names the slip: starting over, saying the leaf's number again and jumping", () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = activity.generateQuestion(2, seed);
      const { hidden } = q["payload"] as Payload;
      const tags = q["misconception"] as Record<string, string>;
      expect(tags["1"]).toBe("one");
      expect(tags[String(hidden)]).toBe("again");
      expect(tags[String(hidden + 2)]).toBe("skip");
    }
  });

  it("has no missing words in English and French", () => {
    for (const tier of tiers) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toMatch(/undefined|§|\{n\}|q\.leafducks|"duck\./);
        }
      }
    }
  });
});
