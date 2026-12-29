import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { boatText, boatTotal, bridgeKey, judgeBridges, type Bridge, type BridgeBoat } from "../../../../shared/world-games/bridges";

import activity from "./index";

const boatsOf = (tier: number, seed: number): BridgeBoat[] => (activity.generateQuestion(tier, seed)["payload"] as { boats: BridgeBoat[] }).boats;

/** The pairs of boats worth the same, worked out here from the boats alone. */
function pairsOf(boats: BridgeBoat[]): Bridge[] {
  return boats.flatMap((a, i) =>
    boats
      .slice(i + 1)
      .filter((b) => boatTotal(b.terms) === boatTotal(a.terms))
      .map((b) => [a.id, b.id] as const),
  );
}

const TIERS = [
  { tier: 1, lo: 3, hi: 10, boats: 7 },
  { tier: 2, lo: 6, hi: 18, boats: 8 },
  { tier: 3, lo: 7, hi: 18, boats: 8 },
];

describe("syllabus-g1-equals-means-the-same-as", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g1-equals-means-the-same-as" }).failures).toEqual([]);
  });

  it("has one right set of three bridges, within the tier's numbers, over many seeds", () => {
    for (const { tier, lo, hi, boats: count } of TIERS) {
      for (let seed = 1; seed <= 500; seed++) {
        const boats = boatsOf(tier, seed);
        const where = `t${tier} s${seed}: ${boats.map((b) => boatText(b.terms)).join(" | ")}`;
        expect(boats, where).toHaveLength(count);
        expect(new Set(boats.map((b) => boatText(b.terms))).size, where).toBe(count);
        const pairs = pairsOf(boats);
        expect(pairs, where).toHaveLength(3);
        expect(new Set(pairs.flat()).size, where).toBe(6);
        for (const b of boats) {
          expect(boatTotal(b.terms), where).toBeGreaterThanOrEqual(lo);
          expect(boatTotal(b.terms), where).toBeLessThanOrEqual(hi);
          for (const n of b.terms) expect(Math.abs(n), where).toBeLessThanOrEqual(20);
          expect(b.terms[0], where).toBeGreaterThanOrEqual(1);
        }
        // partners never share a written number, so they cannot be found by looking alike
        for (const [a, b] of pairs) {
          const [x, y] = [a, b].map((id) => boats.find((boat) => boat.id === id)!.terms.map(Math.abs));
          expect(x!.some((n) => y!.includes(n)), where).toBe(false);
        }
        const q = activity.generateQuestion(tier, seed);
        expect(q.correctId, where).toBe(bridgeKey(pairs));
        expect(activity.validateAnswer(q, judgeBridges(boats, pairs)).correct, where).toBe(true);
        expect(activity.validateAnswer(q, judgeBridges(boats, [...pairs].reverse().map(([a, b]) => [b, a] as const))).correct, where).toBe(true);
        expect(judgeBridges(boats, pairs.slice(1)), where).toBe("missed");
      }
    }
  });

  it("puts take-aways and three-number sums only on the top tier, and dots only on the first", () => {
    for (const { tier } of TIERS) {
      for (let seed = 1; seed <= 100; seed++) {
        const boats = boatsOf(tier, seed);
        expect(boats.some((b) => b.terms.some((n) => n < 0))).toBe(tier === 3);
        expect(boats.some((b) => b.terms.length === 3)).toBe(tier === 3);
        expect((activity.generateQuestion(tier, seed)["payload"] as { dots: boolean }).dots).toBe(tier === 1);
      }
    }
  });

  it("names the slip behind a wrong bridge", () => {
    const boats: BridgeBoat[] = [
      { id: "b0", terms: [7] },
      { id: "b1", terms: [4, 3] },
      { id: "b2", terms: [7, 2] },
      { id: "b3", terms: [5, 4] },
      { id: "b4", terms: [2, 6] },
    ];
    expect(judgeBridges(boats, [["b0", "b2"]])).toBe("copied-number");
    expect(judgeBridges(boats, [["b2", "b4"]])).toBe("same-number");
    expect(judgeBridges(boats, [["b1", "b4"]])).toBe("one-off");
    expect(judgeBridges(boats, [["b1", "b3"]])).toBe("same-number");
    expect(judgeBridges(boats, [["b0", "b3"]])).toBe("unequal");
  });

  it("varies where the partners sit and speaks both languages", () => {
    const answers = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const q = activity.generateQuestion(1, seed);
      answers.add(String(q.correctId));
      for (const lang of ["en", "fr"] as const) expect(JSON.stringify(activity.toPresentation!(q, lang).presentation)).not.toMatch(/undefined|§/);
    }
    expect(answers.size).toBeGreaterThan(20);
  });
});
