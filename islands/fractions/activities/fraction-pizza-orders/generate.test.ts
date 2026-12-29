import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Piece {
  pts?: [number, number][];
  arc?: [number, number];
}
interface Payload {
  ticket: string;
  k: number;
  plates: { id: string; pieces: Piece[] }[];
  start: { plate: string; on: number[] };
  naming: boolean;
}

const area = ({ pts, arc }: Piece): number => {
  if (arc !== undefined) return arc[1] - arc[0];
  const p = pts!;
  return Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length]![1] - p[(i + 1) % p.length]![0] * y, 0)) / 2;
};
const spread = (pieces: Piece[]): number => Math.max(...pieces.map(area)) / Math.min(...pieces.map(area));

const rolls = (tier: number) =>
  Array.from({ length: 200 }, (_, i) => {
    const q = activity.generateQuestion(tier, i + 1);
    return { q, p: q["payload"] as Payload };
  });

describe("fraction-pizza-orders", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "fraction-pizza-orders" }).failures).toEqual([]);
  });

  it("answers with the plate cut in four equal parts and the number of quarters ordered", () => {
    for (const tier of [1, 2, 3]) {
      for (const { q, p } of rolls(tier)) {
        const served = tier === 3 ? 4 - p.k : p.k;
        expect(q.correctId).toBe(tier === 3 ? `four:${served}:${served}` : `four:${served}`);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        for (const plate of p.plates) {
          expect(plate.pieces).toHaveLength(plate.id === "three" ? 3 : 4);
          if (plate.id === "odd") expect(spread(plate.pieces)).toBeGreaterThan(1.4);
          else expect(spread(plate.pieces)).toBeCloseTo(1, 5);
        }
        // the plate never starts out already right
        expect(p.start.plate === "four" && p.start.on.length === served).toBe(false);
      }
    }
  });

  it("makes the child add and take off, mostly for three quarters", () => {
    for (const tier of [1, 2, 3]) {
      const all = rolls(tier);
      const moves = all.filter(({ p }) => p.start.plate === "four").map(({ q, p }) => Math.sign(Number(q.correctId!.split(":")[1]) - p.start.on.length));
      expect(new Set(moves)).toEqual(new Set([1, -1]));
      // at tier 3, k is the empty part: two quarters would equal the served part
      expect(new Set(all.map(({ p }) => p.k))).toEqual(new Set(tier === 3 ? [1, 3] : [1, 2, 3]));
      const three = all.filter(({ q }) => q.correctId!.startsWith("four:3")).length;
      expect(three).toBeGreaterThan(all.length / 2);
    }
  });

  it("asks for three quarters in the first questions of every tier", () => {
    for (const tier of [1, 2, 3]) {
      for (const { q, p } of rolls(tier).slice(0, 2)) {
        expect(p.k).toBe(tier === 3 ? 1 : 3);
        expect(q.correctId).toBe(tier === 3 ? "four:3:3" : "four:3");
      }
    }
  });

  it("adds the plate choice from tier 2 and the empty part with naming at tier 3", () => {
    expect(rolls(1).every(({ p }) => p.plates.length === 1 && p.ticket === "digits" && !p.naming)).toBe(true);
    expect(rolls(2).every(({ p }) => p.plates.length === 3 && p.ticket === "words" && !p.naming)).toBe(true);
    expect(rolls(3).every(({ p }) => p.plates.length === 3 && p.ticket === "leave" && p.naming)).toBe(true);
    expect(new Set(rolls(2).map(({ p }) => p.start.plate))).toEqual(new Set(["four", "three", "odd"]));
  });

  it("shows the order in words in both languages", () => {
    for (const lang of ["en", "fr"] as const) {
      for (const tier of [1, 2, 3]) {
        const { presentation } = activity.toPresentation!(activity.generateQuestion(tier, 3), lang);
        expect(JSON.stringify(presentation)).not.toMatch(/undefined|NaN|\{word\}|ui\.sf/);
      }
    }
  });
});
