import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Payload = { said: { n: number }[]; choices: number[][]; trail: boolean };

/** What a child who counts well does: stop at the first word that is not one more than the word before. */
function solve(said: number[]): { at: number; want: number } {
  const at = said.findIndex((n, i) => i > 0 && n !== said[i - 1]! + 1);
  return { at, want: said[at - 1]! + 1 };
}

describe("preschool-count-to-thirty", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-count-to-thirty" }).failures).toEqual([]);
  });

  it("is answered by stopping at the slip and giving the next number, within 1 to 30", () => {
    for (const tier of [1, 2, 3]) {
      const stops = new Set<number>();
      let highest = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { said, choices, trail } = q["payload"] as Payload;
        const words = said.map((s) => s.n);
        const { at, want } = solve(words);
        expect(q.correctId).toBe(`${at}-${want}`);
        expect(activity.validateAnswer(q, `${at}-${want}`).correct).toBe(true);
        expect(at).toBeGreaterThanOrEqual(2);
        for (const n of [...words, want]) expect(n >= 1 && n <= 30).toBe(true);
        expect(trail).toBe(tier === 1);
        if (tier === 1) {
          expect(words[0]).toBe(1);
          expect(words[at]).toBe(want + 1);
        }
        choices.slice(1).forEach((list) => expect(new Set(list).size).toBe(4));
        expect(choices[at]).toContain(want);
        stops.add(at);
        highest = Math.max(highest, want);
      }
      // No single place to stop wins, and the harder tiers reach the end of the count.
      expect(stops.size).toBeGreaterThanOrEqual(5);
      if (tier === 3) expect(highest).toBe(30);
    }
  });

  it("shows words and reasons in English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const text = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(text).not.toMatch(/undefined|NaN|§|⟦/);
        }
      }
    }
  });
});
