import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import type { Marcher, MarchGate } from "../../../../shared/world-games/marchgate";

import activity from "./index";

type Point = [number, number];
type Payload = { marchers: Marcher[]; gates: MarchGate[] };

const corners = (d: string): Point[] => [...d.matchAll(/[ML](-?\d+) (-?\d+)/g)].map((m) => [Number(m[1]), Number(m[2])]);

/** The turn-free inside angle at each corner of a closed outline, in degrees (0 to 180). */
const angles = (p: Point[]): number[] =>
  p.map((at, i) => {
    const a = p[(i + p.length - 1) % p.length]!;
    const b = p[(i + 1) % p.length]!;
    const u = [a[0] - at[0], a[1] - at[1]] as const;
    const v = [b[0] - at[0], b[1] - at[1]] as const;
    return (Math.acos((u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v)) * 180) / Math.PI;
  });

/** What the drawing itself is, worked out from its path alone. */
function judge(d: string): "rect" | "hex" | "back" {
  if (/[AQ]/.test(d) || !d.endsWith("Z")) return "back";
  const p = corners(d);
  if (p.length === 6) return "hex";
  return p.length === 4 && angles(p).every((a) => Math.abs(a - 90) < 6) ? "rect" : "back";
}

const rounds = (tier: number) =>
  Array.from({ length: 300 }, (_, i) => {
    const q = activity.generateQuestion(tier, i + 1);
    return { q, ...(q["payload"] as Payload) };
  });

describe("preschool-is-it-a-rectangle", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-is-it-a-rectangle" }).failures).toEqual([]);
  });

  it("sends each shape where its drawing says it belongs", () => {
    for (const tier of [1, 2, 3]) {
      for (const { q, marchers, gates } of rounds(tier)) {
        const ways = marchers.map((m) => {
          const family = judge(m.d);
          return family !== "back" && gates.includes(family) ? family : "back";
        });
        expect(q.correctId).toBe(ways.join("."));
        // Every open gate gets a shape, and something always goes back.
        for (const gate of gates) expect(ways).toContain(gate);
        expect(ways).toContain("back");
      }
    }
  });

  it("draws near-misses that are clearly off, inside the picture", () => {
    for (const tier of [1, 2, 3]) {
      for (const { marchers } of rounds(tier)) {
        for (const m of marchers) {
          const p = corners(m.d);
          for (const [x, y] of p) expect(Math.hypot(x, y)).toBeLessThanOrEqual(46);
          if (m.kind === "slant" || m.kind === "trapezoid") expect(Math.max(...angles(p).map((a) => Math.abs(a - 90)))).toBeGreaterThan(20);
          // No corner is so flat that a side could be miscounted.
          if (m.d.endsWith("Z") && !/[AQ]/.test(m.d)) expect(Math.max(...angles(p))).toBeLessThan(158);
        }
      }
    }
  });

  it("gets harder: more shapes, then both gates, and both gate kinds turn up", () => {
    expect(rounds(1).every((r) => r.marchers.length === 4 && r.gates.length === 1)).toBe(true);
    expect(rounds(2).every((r) => r.marchers.length === 5 && r.gates.length === 1)).toBe(true);
    expect(rounds(3).every((r) => r.marchers.length === 6 && r.gates.length === 2)).toBe(true);
    expect(new Set(rounds(1).map((r) => r.gates[0]))).toEqual(new Set(["rect", "hex"]));
    expect(new Set(rounds(3).flatMap((r) => r.marchers.map((m) => m.kind))).size).toBe(12);
  });

  it("accepts its own answer, names each slip, and speaks French", () => {
    for (const tier of [1, 2, 3]) {
      for (const { q } of rounds(tier).slice(0, 20)) {
        const { correctAnswer } = activity.toPresentation!(q, "en");
        expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
        expect(activity.validateAnswer(q, "not-an-answer").correct).toBe(false);
        const fr = JSON.stringify(activity.toPresentation!(q, "fr").presentation);
        expect(fr).not.toMatch(/undefined|§/);
      }
    }
  });
});
