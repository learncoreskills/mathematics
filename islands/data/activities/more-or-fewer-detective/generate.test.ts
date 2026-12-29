import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Payload {
  style: string;
  groups: { count: number }[];
  claims: { a: number; b: number; word: "more" | "fewer"; n: number }[];
  editWord: boolean;
  max: number;
}

/** Is the claim true of the graph? Worked out from the heights alone. */
const holds = (p: Payload, c: Payload["claims"][number]): boolean => {
  const gap = p.groups[c.a]!.count - p.groups[c.b]!.count;
  return (c.word === "more" ? gap : -gap) === c.n;
};

describe("more-or-fewer-detective", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "more-or-fewer-detective" }).failures).toEqual([]);
  });

  it("has exactly one false claim, and the answer catches and repairs it", () => {
    for (const tier of [1, 2, 3]) {
      const liars = [0, 0, 0];
      let fewerFixes = 0;
      const fibs = new Set<string>();
      const answers = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = q["payload"] as Payload;
        const false_ = p.claims.map((c, i) => (holds(p, c) ? -1 : i)).filter((i) => i >= 0);
        expect(false_).toHaveLength(1);
        const [who, word, n] = q.correctId!.split(":");
        expect(Number(who)).toBe(false_[0]);
        const said = p.claims[false_[0]!]!;
        const fixed = { ...said, word: word as "more" | "fewer", n: Number(n) };
        expect(holds(p, fixed)).toBe(true);
        for (const c of p.claims) {
          expect(c.n).toBeGreaterThanOrEqual(2);
          expect(c.n).toBeLessThanOrEqual(10);
        }
        for (const g of p.groups) expect(g.count).toBeGreaterThanOrEqual(1);
        for (const g of p.groups) expect(g.count).toBeLessThanOrEqual(p.max);
        // The three claims compare three different pairs.
        expect(new Set(p.claims.map((c) => [c.a, c.b].sort().join())).size).toBe(3);
        // Tier 1 never changes the word.
        if (tier === 1) expect(word).toBe(said.word);
        liars[Number(who)]! += 1;
        if (word === "fewer") fewerFixes++;
        fibs.add(said.word === word ? "number" : "word");
        answers.add(n!);
      }
      // Any of the three friends can be the one to catch, and "always tap more" fails about half the time.
      for (const times of liars) expect(times).toBeGreaterThan(40);
      expect(fewerFixes).toBeGreaterThan(70);
      expect(fewerFixes).toBeLessThan(130);
      expect(answers.size).toBeGreaterThanOrEqual(4);
      expect([...fibs].sort()).toEqual(tier === 1 ? ["number"] : ["number", "word"]);
    }
  });

  it("gets harder: towers, then rows with both words, then bars on a scale", () => {
    const at = (tier: number): Payload => activity.generateQuestion(tier, 3)["payload"] as Payload;
    expect([at(1).style, at(2).style, at(3).style]).toEqual(["towers", "rows", "bars"]);
    expect([at(1).editWord, at(2).editWord, at(3).editWord]).toEqual([false, true, true]);
    expect([at(1).max, at(2).max, at(3).max]).toEqual([8, 10, 11]);
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      const q = activity.generateQuestion(tier, 1);
      for (const lang of ["en", "fr"] as const) {
        const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
        expect(shown).not.toMatch(/undefined|§/);
      }
    }
  });
});
