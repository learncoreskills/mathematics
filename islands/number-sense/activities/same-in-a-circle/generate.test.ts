import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Spot = [number, number];
type Payload = {
  cards: { id: string; shape: string; spots: Spot[] }[];
  doors: { id: string; number: number; yard: Spot[] }[];
};

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, p: q["payload"] as Payload };
};

/** What a child who counts would answer. */
const counted = ({ cards, doors }: Payload): string =>
  cards.map((c) => `${c.id}=${doors.find((d) => (d.number || d.yard.length) === c.spots.length)?.id ?? "?"}`).join(",");

const RANGE = [
  [3, 8],
  [6, 13],
  [11, 20],
] as const;

describe("same-in-a-circle", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "same-in-a-circle" }).failures).toEqual([]);
  });

  it("is answered by counting each group, in the tier's number range", () => {
    for (const tier of [1, 2, 3]) {
      const [lo, hi] = RANGE[tier - 1]!;
      for (let seed = 1; seed <= 300; seed++) {
        const { q, p } = roll(tier, seed);
        expect(q.correctId).toBe(counted(p));
        expect(activity.validateAnswer(q, counted(p)).correct).toBe(true);
        for (const c of p.cards) {
          expect(c.spots.length).toBeGreaterThanOrEqual(lo);
          expect(c.spots.length).toBeLessThanOrEqual(hi);
        }
        for (const d of p.doors) {
          expect(d.number === 0).toBe(tier === 3);
          // every cottage gets a group, and equal groups never stand the same way
          const mine = p.cards.filter((c) => c.spots.length === (d.number || d.yard.length));
          expect(mine.length).toBeGreaterThan(0);
          expect(new Set(mine.map((c) => c.shape)).size).toBe(mine.length);
        }
      }
    }
  });

  it("keeps the top tier short: 3 groups, 2 yards, neither cottage taking them all", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const { q, p } = roll(3, seed);
      expect(p.cards).toHaveLength(3);
      expect(p.doors).toHaveLength(2);
      const homes = (q.correctId ?? "").split(",").map((pair) => pair.split("=")[1]);
      expect(p.doors.map((d) => homes.filter((h) => h === d.id).length).sort()).toEqual([1, 2]);
    }
  });

  it("keeps gnomes apart and on the square", () => {
    // Collected and asserted once: an `expect` per pair of gnomes is slow enough to time out a full run.
    const bad: string[] = [];
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 300; seed++) {
        const { p } = roll(tier, seed);
        for (const spots of [...p.cards.map((c) => c.spots), ...p.doors.map((d) => d.yard)]) {
          spots.forEach(([x, y], i) => {
            if (!(Math.min(x, y) >= 5 && Math.max(x, y) <= 95)) bad.push(`tier ${tier} seed ${seed}: off the square ${x},${y}`);
            for (const [u, v] of spots.slice(i + 1)) {
              if (!(Math.hypot(x - u, y - v) > 8)) bad.push(`tier ${tier} seed ${seed}: too close ${x},${y} ${u},${v}`);
            }
          });
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it("cannot be won by looks: spread size often disagrees with the number", () => {
    const span = (s: Spot[]) => Math.max(...s.map((a) => a[0])) - Math.min(...s.map((a) => a[0]));
    let misled = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const { p } = roll(2, seed);
      if (p.cards.some((a) => p.cards.some((b) => a.spots.length < b.spots.length && span(a.spots) > span(b.spots)))) misled++;
    }
    expect(misled).toBeGreaterThan(250);
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const { q } = roll(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          expect(JSON.stringify(activity.toPresentation!(q, lang).presentation)).not.toMatch(/undefined|§/);
        }
      }
    }
  });
});
