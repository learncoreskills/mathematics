import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Thing = { id: string; size: number; left: number };
type Stick = { id: string; size: number };

const read = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  const payload = q["payload"] as { things: [Thing, Thing]; sticks: Stick[] };
  return { q, ...payload };
};

describe("string-stick-compare", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "string-stick-compare" }).failures).toEqual([]);
  });

  it("has exactly one stick that proves the answer, and the answer is right", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 80; seed++) {
        const { q, things, sticks } = read(tier, seed);
        const [a, b] = things;
        const lo = Math.min(a.size, b.size);
        const hi = Math.max(a.size, b.size);
        // A stick tells something unless both things pass it or both stop before it.
        const useful = sticks.filter((s) => s.size >= lo && s.size <= hi);
        expect(useful).toHaveLength(1);
        const short = String(q["promptKey"]).startsWith("helper.short");
        const winner = a.size === b.size ? "same" : (a.size > b.size) !== short ? a.id : b.id;
        expect(q.correctId).toBe(`${winner}:${useful[0]!.id}`);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        expect(sticks).toHaveLength(tier === 1 ? 3 : 4);
        // Every other end is clearly apart, and everything stays inside the picture.
        for (const t of things) {
          for (const s of sticks) {
            if (s.size !== t.size) expect(Math.abs(s.size - t.size)).toBeGreaterThanOrEqual(8);
            expect(s.size).toBeGreaterThan(0);
            expect(t.left + s.size).toBeLessThanOrEqual(98);
          }
          expect(t.left + t.size).toBeLessThanOrEqual(98);
        }
      }
    }
  });

  it("steps up: between, then exact match, then maybe the same length", () => {
    const kinds = (tier: number): Set<string> => {
      const found = new Set<string>();
      for (let seed = 1; seed <= 80; seed++) {
        const { things, sticks } = read(tier, seed);
        const [a, b] = things;
        if (a.size === b.size) found.add("same");
        else found.add(sticks.some((s) => s.size === a.size || s.size === b.size) ? "match" : "between");
      }
      return found;
    };
    expect([...kinds(1)]).toEqual(["between"]);
    expect([...kinds(2)]).toEqual(["match"]);
    expect([...kinds(3)].sort()).toEqual(["between", "match", "same"]);
  });

  it("speaks French with no missing words", () => {
    for (const tier of [1, 2, 3]) {
      const q = activity.generateQuestion(tier, 5);
      const shown = JSON.stringify(activity.toPresentation!(q, "fr").presentation);
      expect(shown).not.toContain("undefined");
      expect(shown).not.toContain("§");
    }
  });
});
