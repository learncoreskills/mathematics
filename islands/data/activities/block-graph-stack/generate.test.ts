import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Colour = "red" | "blue" | "yellow" | "green";
type Payload = { cols: { id: Colour }[]; wagons: { colour: Colour }[][] };

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  const { cols, wagons } = q["payload"] as Payload;
  const columns = cols.map((c) => c.id);
  const creatures = wagons.flat().map((c) => c.colour);
  const counts = columns.map((c) => creatures.filter((x) => x === c).length);
  const answer = columns.map((c, i) => `${c}${counts[i]}`).join("-");
  return { q, columns, wagons, creatures, counts, answer };
};

describe("block-graph-stack", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "block-graph-stack" }).failures).toEqual([]);
  });

  it("wants exactly one block for each creature, in its column", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const { q, columns, counts, answer } = roll(tier, seed);
        expect(q.correctId).toBe(answer);
        expect(activity.validateAnswer(q, answer).correct).toBe(true);
        expect(activity.validateAnswer(q, columns.map((c, i) => `${c}${counts[i]! + 1}`).join("-")).correct).toBe(false);
        expect(columns.length).toBe(tier === 1 ? 2 : 3);
        for (const n of counts) expect(n >= 1 && n <= 5).toBe(true);
        expect(counts.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(12);
      }
    }
  });

  it("gets harder: single riders, then shared wagons, then full wagons and visitors", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const one = roll(1, seed);
      expect(one.wagons.every((w) => w.length === 1)).toBe(true);
      expect(one.creatures).not.toContain("green");
      expect(new Set(one.counts).size).toBe(2);

      const two = roll(2, seed);
      expect(two.wagons.every((w) => w.length <= 2)).toBe(true);
      expect(two.wagons.some((w) => w.length === 2 && w[0]!.colour === w[1]!.colour)).toBe(true);
      expect(two.wagons.some((w) => w.length === 2 && w[0]!.colour !== w[1]!.colour)).toBe(true);
      expect(two.creatures).not.toContain("green");

      const three = roll(3, seed);
      expect(three.wagons.every((w) => w.length <= 3)).toBe(true);
      expect(three.wagons.some((w) => w.length === 3)).toBe(true);
      expect(three.creatures).toContain("green");
    }
  });

  it("names the slip of counting wagons instead of creatures", () => {
    const { q, columns, wagons } = roll(2, 5);
    const perWagon = columns.map((c) => `${c}${wagons.filter((w) => w.some((x) => x.colour === c)).length}`).join("-");
    expect((q["misconception"] as Record<string, string>)[perWagon]).toBe("wagon");
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      const q = activity.generateQuestion(tier, 3);
      for (const lang of ["en", "fr"] as const) {
        expect(JSON.stringify(activity.toPresentation!(q, lang).presentation)).not.toMatch(/undefined|§/);
      }
    }
  });
});
