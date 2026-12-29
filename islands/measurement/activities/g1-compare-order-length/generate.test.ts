import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Thing {
  id: string;
  len: number;
  at: number;
}
interface Payload {
  things: Thing[];
  top: "long" | "short";
  snap: boolean;
  track: number;
}

const THICKNESS = ["ribbon", "rope", "oar", "pipe", "plank", "fish"];

const rolls = (tier: number) =>
  Array.from({ length: 80 }, (_, i) => {
    const q = activity.generateQuestion(tier, i + 1);
    return { q, p: q["payload"] as Payload };
  });

describe("g1-compare-order-length", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "g1-compare-order-length" }).failures).toEqual([]);
  });

  it("is right exactly when the three things stand in order of length", () => {
    for (const tier of [1, 2, 3]) {
      for (const { q, p } of rolls(tier)) {
        const sorted = [...p.things].sort((a, b) => (p.top === "long" ? b.len - a.len : a.len - b.len));
        expect(new Set(sorted.map((t) => t.len)).size).toBe(3);
        const right = sorted.map((t) => t.id).join(",");
        expect(q.correctId).toBe(right);
        const ids = q["optionIds"] as string[];
        expect(new Set(ids).size).toBe(6);
        for (const id of ids) expect(activity.validateAnswer(q, id).correct).toBe(id === right);
        for (const t of p.things) {
          expect(t.at).toBeGreaterThan(0);
          expect(t.at + t.len).toBeLessThanOrEqual(p.track);
        }
      }
    }
  });

  it("gets harder by tier", () => {
    const gaps = (p: Payload): number[] => {
      const l = p.things.map((t) => t.len).sort((a, b) => a - b);
      return [l[1]! - l[0]!, l[2]! - l[1]!];
    };
    for (const { p } of rolls(1)) {
      expect(p.top).toBe("long");
      expect(p.snap).toBe(true);
      expect(Math.min(...gaps(p))).toBeGreaterThanOrEqual(3);
    }
    for (const { p } of rolls(2)) {
      expect(p.snap).toBe(false);
      expect(Math.min(...gaps(p))).toBeGreaterThanOrEqual(2);
    }
    for (const { p } of rolls(3)) {
      expect(p.snap).toBe(false);
      expect(Math.min(...gaps(p))).toBe(1);
    }
    for (const tier of [2, 3]) expect(new Set(rolls(tier).map(({ p }) => p.top))).toEqual(new Set(["long", "short"]));
  });

  it("never lets thickness give the order away above tier 1", () => {
    for (const tier of [2, 3]) {
      for (const { p } of rolls(tier)) {
        const ranks = [...p.things].sort((a, b) => a.len - b.len).map((t) => THICKNESS.indexOf(t.id));
        expect(ranks[0]! < ranks[1]! && ranks[1]! < ranks[2]!).toBe(false);
      }
    }
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      const q = activity.generateQuestion(tier, 5);
      for (const lang of ["en", "fr"] as const) {
        const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
        expect(shown).not.toContain("undefined");
        expect(shown).not.toContain("§");
        expect(shown).not.toContain("ladder.ribbon");
      }
    }
  });
});
