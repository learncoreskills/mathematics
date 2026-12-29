import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Payload = { whole: number; seen: number; mirrored: boolean };

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, ...(q["payload"] as Payload), answer: Number(q.correctId), tags: q["misconception"] as Record<string, string> };
};
const all = (tier: number) => Array.from({ length: 200 }, (_, i) => roll(tier, i + 1));
const range = (values: number[]) => [...new Set(values)].sort((a, b) => a - b);

describe("hide-the-counters", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "hide-the-counters" }).failures).toEqual([]);
  });

  it("asks for the hidden part: seen and hidden make the whole, and only that count is right", () => {
    for (const tier of [1, 2, 3]) {
      for (const { q, whole, seen, answer } of all(tier)) {
        expect(seen + answer).toBe(whole);
        expect(seen).toBeGreaterThanOrEqual(1);
        for (let n = 0; n <= 10; n++) expect(activity.validateAnswer(q, String(n)).correct).toBe(n === answer);
      }
    }
  });

  it("never repeats one of the last two splits in a session", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 40; seed++) {
        const splits = activity.createSession(tier, seed, { questionCount: 10 }).questions.map((q) => {
          const { whole, seen } = q["payload"] as Payload;
          return `${String(whole)}-${String(seen)}`;
        });
        expect(splits).toHaveLength(10);
        splits.forEach((s, i) => expect(splits.slice(Math.max(0, i - 2), i)).not.toContain(s));
      }
    }
  });

  it("shows two different questions in each tier's first two seeds", () => {
    for (const tier of [1, 2, 3]) expect(roll(tier, 1).answer === roll(tier, 2).answer && roll(tier, 1).seen === roll(tier, 2).seen).toBe(false);
  });

  it("gets harder: small hidden part, then big hidden part, then big hidden parts of 7 to 9", () => {
    expect(range(all(1).map((r) => r.whole))).toEqual([10]);
    expect(range(all(1).map((r) => r.answer))).toEqual([1, 2, 3, 4]);
    expect(range(all(2).map((r) => r.whole))).toEqual([10]);
    expect(range(all(2).map((r) => r.answer))).toEqual([5, 6, 7, 8, 9]);
    expect(range(all(3).map((r) => r.whole))).toEqual([7, 8, 9]);
    expect(range(all(3).map((r) => r.answer))).toEqual([5, 6, 7]);
    expect(range(all(3).map((r) => r.seen))).toEqual([2, 3, 4]);
    expect(new Set(all(3).map((r) => r.mirrored)).size).toBe(2);
  });

  it("names the slips, including counting the empty spaces as hiding", () => {
    for (const { whole, seen, answer, tags } of all(3)) {
      const covered = 10 - seen;
      expect(covered).toBeGreaterThan(answer);
      expect(tags[String(covered)]).toBe(covered === seen ? "seen" : "covered");
      expect(tags[String(answer)]).toBeUndefined();
      expect(Object.keys(tags)).toHaveLength(10);
      expect(whole).toBeLessThan(10);
    }
  });

  it("speaks English and French", () => {
    for (const lang of ["en", "fr"] as const) {
      const shown = JSON.stringify(activity.toPresentation!(activity.generateQuestion(3, 4), lang));
      expect(shown).not.toMatch(/undefined|§|\{whole\}|\{seen\}/);
    }
  });
});
