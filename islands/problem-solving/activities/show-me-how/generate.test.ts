import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Piece = { x: number; y: number; emoji: string; target: boolean };

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  const payload = q["payload"] as { pieces: Piece[]; rack: number[] };
  const claim = Number((q["vars"] as Record<string, string | number>)["n"]);
  const n = payload.pieces.filter((p) => p.target).length;
  return { q, claim, n, ...payload };
};

describe("show-me-how", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "show-me-how" }).failures).toEqual([]);
  });

  it("accepts only what counting the things shows, in every tier", () => {
    const ranges = [[3, 5], [5, 8], [6, 9]] as const;
    for (const tier of [1, 2, 3]) {
      const verdicts = { yes: 0, no: 0 };
      const answers = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const { q, claim, n, pieces, rack } = roll(tier, seed);
        const [lo, hi] = ranges[tier - 1]!;
        expect(n).toBeGreaterThanOrEqual(lo);
        expect(n).toBeLessThanOrEqual(hi);
        expect(Math.abs(claim - n)).toBeLessThanOrEqual(1);
        expect(rack).toContain(n);
        const verdict = claim === n ? "yes" : "no";
        verdicts[verdict] += 1;
        answers.add(String(q.correctId));
        expect(q.correctId).toBe(`${verdict}:${String(n)}`);
        expect(activity.validateAnswer(q, `${verdict}:${String(n)}`).correct).toBe(true);
        for (const cheat of [`${verdict === "yes" ? "no" : "yes"}:${String(n)}`, `yes:${String(n + 1)}`, "missed", "twice", "other"]) {
          expect(activity.validateAnswer(q, cheat).correct).toBe(false);
        }
        expect(pieces.length > n).toBe(tier === 3);
        expect(new Set(pieces.filter((p) => !p.target).map((p) => p.emoji)).size).toBe(tier === 3 ? 1 : 0);
        expect(new Set(pieces.map((p) => `${String(p.x)}-${String(p.y)}`)).size).toBe(pieces.length);
      }
      expect(verdicts.yes).toBeGreaterThan(60);
      expect(verdicts.no).toBeGreaterThan(60);
      expect(answers.size).toBeGreaterThanOrEqual(6);
    }
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (const lang of ["en", "fr"] as const) {
        const shown = activity.toPresentation!(activity.generateQuestion(tier, 5), lang).presentation;
        expect(JSON.stringify(shown)).not.toMatch(/undefined|§/);
      }
    }
  });
});
