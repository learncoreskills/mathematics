import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("preschool-sort-into-bins", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-sort-into-bins" }).failures).toEqual([]);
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

  it("puts every toy in the bin that shows its own look, and no other look sorts the heap", () => {
    type Toy = { id: string; colour: string; shape: string; size: string; label: string };
    type Bin = { id: string; trait: "colour" | "shape" | "size"; value: string };
    const traitsSeen = new Set<string>();
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 80; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const payload = q["payload"] as { items: Toy[]; bins: Bin[] };
        const { items, bins } = payload;
        const trait = bins[0]!.trait;
        traitsSeen.add(`${tier}:${trait}`);
        // The answer names each toy once, in item order, with the bin whose value is the toy's look.
        const pairs = String(q["correctId"]).split(",").map((p) => p.split("="));
        expect(pairs.map((p) => p[0])).toEqual(items.map((i) => i.id));
        for (const [id, bin] of pairs) expect(items.find((i) => i.id === id)![trait]).toBe(bin);
        expect(bins.every((b) => b.trait === trait)).toBe(true);
        expect(new Set(bins.map((b) => b.value)).size).toBe(bins.length);
        // Every bin gets at least two toys; toy ids and names are all different.
        for (const b of bins) expect(items.filter((i) => i[trait] === b.value).length).toBeGreaterThanOrEqual(2);
        expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
        expect(new Set(items.map((i) => i.label)).size).toBe(items.length);
        // No other look sorts the heap by itself: some bin holds toys that differ in it.
        for (const other of (["colour", "shape", "size"] as const).filter((t) => t !== trait)) {
          const varies = items.some((i) => i[other] !== items[0]![other]);
          if (varies) expect(bins.some((b) => new Set(items.filter((i) => i[trait] === b.value).map((i) => i[other])).size > 1)).toBe(true);
        }
        // Tier ranges: colour only at tier 1, two bins; size and three bins only at tier 3.
        if (tier === 1) {
          expect(trait).toBe("colour");
          expect(items).toHaveLength(4);
        }
        if (tier <= 2) expect(bins).toHaveLength(2);
        if (tier <= 2) expect(trait).not.toBe("size");
        // Every tagged wrong answer is really wrong.
        for (const wrong of Object.keys((q["misconception"] ?? {}) as Record<string, string>)) {
          expect(activity.validateAnswer(q, wrong).correct).toBe(false);
        }
      }
    }
    expect(traitsSeen.has("3:size")).toBe(true);
    expect(traitsSeen.has("2:shape")).toBe(true);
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
