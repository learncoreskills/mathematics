import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("preschool-goes-in-the-middle", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-goes-in-the-middle" }).failures).toEqual([]);
  });

  it("accepts its own correct answer and refuses a wrong one", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 12; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { correctAnswer } = activity.toPresentation!(q, "en");
        expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
        expect(activity.validateAnswer(q, "not-an-answer").correct).toBe(false);
      }
    }
  });

  it("has exactly one way to keep the line in order, and no lazy pick wins", () => {
    type Piece = { id: string; v: number };
    for (const tier of activity.manifest.tiers as number[]) {
      const ranks = new Map<number, number>();
      const attrs = new Set<string>();
      const directions = new Set<boolean>();
      for (let seed = 1; seed <= 600; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { places, pieces, attr } = q["payload"] as { places: number[]; pieces: Piece[]; attr: string };
        attrs.add(attr);
        expect(places.length).toBe(tier === 1 ? 3 : 5);
        expect(places[Math.floor(places.length / 2)]).toBe(0);
        const right: string[] = [];
        for (const id of q["optionIds"] as string[]) {
          const put = id.split(",").map((x) => pieces.find((p) => p.id === x)!.v);
          const line = places.map((v) => (v === 0 ? put.shift()! : v));
          const steps = line.slice(1).map((v, i) => Math.sign(v - line[i]!));
          if (steps.every((s) => s !== 0 && s === steps[0])) {
            right.push(id);
            directions.add(steps[0]! > 0);
          }
        }
        expect(right).toEqual([q.correctId]);
        const values = pieces.map((p) => p.v).sort((a, b) => a - b);
        expect(new Set(values).size).toBe(values.length);
        expect(values.every((v) => v >= 1 && v <= 16)).toBe(true);
        // Every two things on screen, standing or loose, differ by at least two steps.
        const seen = [...values, ...places.filter((v) => v !== 0)].sort((a, b) => a - b);
        expect(seen.slice(1).every((v, i) => v - seen[i]! >= 2)).toBe(true);
        const fit = q.correctId!.split(",").map((x) => pieces.find((p) => p.id === x)!.v);
        const rank = values.indexOf(Math.min(...fit));
        ranks.set(rank, (ranks.get(rank) ?? 0) + 1);
      }
      // The answer's size rank among the loose pieces varies; with three gaps it is never "the three smallest".
      expect([...ranks.keys()].sort()).toEqual(tier === 3 ? [1, 2] : [0, 1, 2]);
      for (const n of ranks.values()) expect(n).toBeLessThan(360);
      if (tier < 3) {
        // Often one wrong choice is too small and one too big; otherwise both sides occur about as often.
        expect(ranks.get(1)!).toBeGreaterThan(220);
        expect(Math.abs(ranks.get(0)! - ranks.get(2)!)).toBeLessThan(90);
        expect(ranks.get(0)!).toBeLessThan(240);
      }
      expect(attrs.size).toBe(tier === 1 ? 2 : 3);
      expect(directions.size).toBe(2);
    }
  });

  it("shows length and different size ranks in the first puzzles of the tiers", () => {
    const attrs = new Set<string>();
    const ranks = new Set<number>();
    for (const tier of activity.manifest.tiers as number[]) {
      for (const seed of [1, 2]) {
        const q = activity.generateQuestion(tier, seed);
        const { pieces, attr } = q["payload"] as { pieces: { id: string; v: number }[]; attr: string };
        attrs.add(attr);
        const fit = q.correctId!.split(",").map((x) => pieces.find((p) => p.id === x)!.v);
        if (tier < 3) ranks.add(pieces.filter((p) => p.v < Math.min(...fit)).length);
      }
    }
    expect(attrs).toContain("length");
    expect(ranks.size).toBeGreaterThan(1);
    expect(ranks).toContain(1);
  });

  it("speaks English and French and rolls new numbers for new seeds", () => {
    const shown = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const q = activity.generateQuestion(1, seed);
      const { presentation } = activity.toPresentation!(q, "en");
      shown.add(JSON.stringify(presentation));
      const fr = activity.toPresentation!(q, "fr").presentation;
      expect(JSON.stringify(fr)).not.toContain("undefined");
    }
    expect(shown.size).toBeGreaterThan(1);
  });
});
