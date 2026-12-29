import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Trait = "kind" | "colour" | "pattern";
type Piece = { id: string; kind: string; colour: string; pattern: string; label: string; phase: number };
type Bin = { id: string; trait: Trait | "rest"; value: string };
type Phase = { sign: string; bins: Bin[] };

describe("sort-the-laundry", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "sort-the-laundry" }).failures).toEqual([]);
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

  it("steers every piece to the basket whose sample matches its own look, and no other look sorts the washing", () => {
    const seen = new Set<string>();
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 80; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { items, phases } = q["payload"] as { items: Piece[]; phases: Phase[] };
        const pairs = String(q["correctId"]).split(",").map((p) => p.split("="));
        // The answer names each piece once, in belt order; ids have no , or =; ids and names are all different.
        expect(pairs.map((p) => p[0])).toEqual(items.map((i) => i.id));
        for (const i of items) expect(i.id).not.toMatch(/[,=]/);
        expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
        expect(new Set(items.map((i) => i.label)).size).toBe(items.length);
        // Phases come in belt order, and each phase has exactly two baskets with a different id.
        expect(items.map((i) => i.phase)).toEqual([...items.map((i) => i.phase)].sort());
        phases.forEach((ph, pi) => {
          expect(ph.bins).toHaveLength(2);
          expect(new Set(ph.bins.map((b) => b.id)).size).toBe(2);
          const mine = items.filter((i) => i.phase === pi);
          const rest = ph.bins.some((b) => b.trait === "rest");
          const attr = ph.bins[0]!.trait as Trait;
          seen.add(`${tier}:${rest ? "rest" : attr}`);
          // The sign names the look the baskets show.
          expect(ph.sign).toBe(`§dt.ll.sign.${attr}`);
          for (const piece of mine) {
            const bin = pairs.find((p) => p[0] === piece.id)![1];
            if (rest) expect(bin).toBe(piece[attr] === ph.bins[0]!.value ? ph.bins[0]!.id : "rest");
            else expect(bin).toBe(piece[attr]);
          }
          // Every basket gets at least two pieces of its sign; "the rest" holds more than one value of the look.
          for (const b of ph.bins) expect(mine.filter((i) => pairs.find((p) => p[0] === i.id)![1] === b.id).length).toBeGreaterThanOrEqual(2);
          if (rest) expect(new Set(mine.filter((i) => i[attr] !== ph.bins[0]!.value).map((i) => i[attr])).size).toBeGreaterThan(1);
          // No other look sorts the washing by itself: some basket holds pieces that differ in it.
          for (const other of (["kind", "colour", "pattern"] as const).filter((t) => t !== attr && new Set(mine.map((i) => i[t])).size > 1)) {
            const baskets = new Map<string, Set<string>>();
            for (const piece of mine) {
              const bin = pairs.find((p) => p[0] === piece.id)![1]!;
              baskets.set(bin, (baskets.get(bin) ?? new Set()).add(piece[other]));
            }
            expect([...baskets.values()].some((s) => s.size > 1)).toBe(true);
          }
          // The lever has to move at least once inside a sign, so a stuck lever is never right.
          const dest = mine.map((piece) => pairs.find((p) => p[0] === piece.id)![1]);
          expect(new Set(dest).size).toBe(2);
        });
        // Tier ranges: tier 1 shows a sample on both baskets, 4 pieces, no pattern; tier 2 has one sample + "the rest",
        // 6 pieces, one sign; tier 3 has two signs (two different looks), 8 pieces.
        if (tier === 1) {
          expect(phases).toHaveLength(1);
          expect(items).toHaveLength(4);
          expect(phases[0]!.bins.every((b) => b.trait !== "rest" && b.trait !== "pattern")).toBe(true);
        }
        if (tier === 2) {
          expect(phases).toHaveLength(1);
          expect(items).toHaveLength(6);
          expect(phases[0]!.bins.map((b) => b.trait)).toContain("rest");
        }
        if (tier === 3) {
          expect(phases).toHaveLength(2);
          expect(items).toHaveLength(8);
          expect(phases[0]!.bins[0]!.trait).not.toBe(phases[1]!.bins[0]!.trait);
        }
        // Every tagged wrong answer is really wrong; the late-switch slip differs from the right answer by exactly one piece.
        const slips = (q["misconception"] ?? {}) as Record<string, string>;
        for (const [wrong, why] of Object.entries(slips)) {
          expect(activity.validateAnswer(q, wrong).correct).toBe(false);
          if (why === "lateSwitch") {
            const right = String(q["correctId"]).split(",");
            expect(wrong.split(",").filter((p, i) => p !== right[i])).toHaveLength(1);
          }
        }
        expect(Object.values(slips)).toContain("leverStuck");
        expect(Object.values(slips)).toContain("lateSwitch");
      }
    }
    expect(seen.has("2:rest")).toBe(true);
    expect(seen.has("2:pattern") || seen.has("3:pattern")).toBe(true);
    expect(seen.has("1:kind")).toBe(true);
    expect(seen.has("1:colour")).toBe(true);
  });

  it("speaks English and French and rolls new washing for new seeds", () => {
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
