import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Spot = [x: number, line: number];
type Payload = { top: Spot[]; bottom: Spot[]; size: number };
type Answer = "top" | "bottom" | "same";

const TIERS = [1, 2, 3];
const SEEDS = 600;

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, p: q["payload"] as Payload };
};
const truth = (p: Payload): Answer => (p.top.length === p.bottom.length ? "same" : p.top.length > p.bottom.length ? "top" : "bottom");
const length = (row: Spot[]) => Math.max(...row.map(([x]) => x)) - Math.min(...row.map(([x]) => x));

describe("preschool-which-row-has-more", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-which-row-has-more" }).failures).toEqual([]);
  });

  it("is right about who has more, within each tier's range", () => {
    const range: Record<number, [number, number]> = { 1: [3, 8], 2: [6, 12], 3: [11, 20] };
    for (const tier of TIERS) {
      const [lo, hi] = range[tier]!;
      for (let seed = 1; seed <= SEEDS; seed++) {
        const { q, p } = roll(tier, seed);
        expect(q.correctId).toBe(truth(p));
        for (const row of [p.top, p.bottom]) {
          expect(row.length).toBeGreaterThanOrEqual(lo);
          expect(row.length).toBeLessThanOrEqual(hi);
          // Things stay big, inside the row and clearly apart, so each can be counted.
          expect(p.size).toBeGreaterThan(5.5);
          for (const line of [0, 1]) {
            const xs = row.filter((s) => s[1] === line).map(([x]) => x);
            expect(xs.length).toBeLessThanOrEqual(12);
            expect(xs.length > 0).toBe(line === 0 || tier === 3);
            for (let i = 0; i < xs.length; i++) {
              expect(xs[i]).toBeGreaterThanOrEqual(4);
              expect(xs[i]).toBeLessThanOrEqual(96.01);
              if (i > 0) expect(xs[i]! - xs[i - 1]!).toBeGreaterThan(p.size + 0.9);
            }
          }
        }
        for (const id of ["top", "bottom", "same"]) expect(activity.validateAnswer(q, id).correct).toBe(id === truth(p));
      }
    }
  });

  it("cannot be won by looking at length or always pressing one button", () => {
    for (const tier of TIERS) {
      const wins = { top: 0, bottom: 0, same: 0, longer: 0, shorter: 0 };
      for (let seed = 1; seed <= SEEDS; seed++) {
        const { q, p } = roll(tier, seed);
        const answer = q.correctId as Answer;
        wins[answer]++;
        // One row is always clearly longer, even when both have the same.
        const [long, short] = length(p.top) > length(p.bottom) ? (["top", "bottom"] as const) : (["bottom", "top"] as const);
        expect(length(p[short])).toBeLessThan(0.87 * length(p[long]));
        if (answer === long) wins.longer++;
        if (answer === short) wins.shorter++;
      }
      for (const n of Object.values(wins)) {
        expect(n).toBeGreaterThan(SEEDS * 0.12);
        expect(n).toBeLessThan(SEEDS * 0.53);
      }
    }
  });

  it("deals each answer about a third of the time, with both traps in the first samples", () => {
    for (const tier of TIERS) {
      const counts = { top: 0, bottom: 0, same: 0 };
      let run = 0;
      for (let seed = 1; seed <= SEEDS; seed++) {
        const answer = roll(tier, seed).q.correctId as Answer;
        counts[answer]++;
        run = answer === "same" ? run + 1 : 0;
        expect(run).toBeLessThan(10);
      }
      for (const n of Object.values(counts)) {
        expect(n).toBeGreaterThan(SEEDS * 0.27);
        expect(n).toBeLessThan(SEEDS * 0.4);
      }
    }
    // Seeds 1 and 2 of each tier: every answer twice, never the same one twice in a tier.
    const first = TIERS.flatMap((tier) => [1, 2].map((seed) => roll(tier, seed)));
    expect(first.map(({ q }) => q.correctId)).toEqual(["top", "bottom", "bottom", "same", "same", "top"]);
    const shorterWon = first
      .filter(({ q }) => q.correctId !== "same")
      .map(({ q, p }) => {
        const winner = q.correctId === "top" ? p.top : p.bottom;
        const loser = q.correctId === "top" ? p.bottom : p.top;
        return length(winner) < length(loser);
      });
    expect(shorterWon).toEqual([false, true, false, true]);
  });

  it("speaks English and French", () => {
    for (const tier of TIERS) {
      for (let seed = 1; seed <= 30; seed++) {
        const { q } = roll(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          expect(JSON.stringify(activity.toPresentation!(q, lang).presentation)).not.toMatch(/undefined|§|\{thing\}|\{one\}|trickyrows\.(one|strawberry|shell|mushroom|apple)/);
        }
      }
    }
  });
});
