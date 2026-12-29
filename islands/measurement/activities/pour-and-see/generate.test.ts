import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Vessel = { id: string; w: number; h: number };
type Bench = { job: "more" | "less" | "back"; from: "a" | "b"; a: Vessel; b: Vessel };

const rounds = (tier: number) =>
  Array.from({ length: 300 }, (_, i) => {
    const q = activity.generateQuestion(tier, i + 1);
    return { q, benches: (q["payload"] as { benches: Bench[] }).benches };
  });

const holds = (v: Vessel): number => Math.round(v.w * v.h);

/** The maths, written out again: what a child should answer on one bench. */
function right(bench: Bench): string {
  const source = bench[bench.from];
  const target = bench[bench.from === "a" ? "b" : "a"];
  if (bench.job === "back") return holds(target) > holds(source) ? "spill" : holds(target) < holds(source) ? "room" : "full";
  if (holds(bench.a) === holds(bench.b)) return "same";
  const bigger = holds(bench.a) > holds(bench.b) ? "a" : "b";
  return bench.job === "more" ? bigger : bigger === "a" ? "b" : "a";
}

describe("pour-and-see", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "pour-and-see" }).failures).toEqual([]);
  });

  it("answers every bench from the capacities", () => {
    for (const tier of [1, 2, 3]) {
      for (const { q, benches } of rounds(tier)) {
        const answer = benches.map(right).join(",");
        expect(q.correctId).toBe(answer);
        expect(activity.validateAnswer(q, answer).correct).toBe(true);
        expect(benches).toHaveLength(tier === 1 ? 2 : 3);
        expect(new Set(benches.flatMap((b) => [b.a.id, b.b.id])).size).toBe(benches.length * 2);
        expect(new Set(benches.filter((b) => b.job !== "back").map((b) => b.job)).size).toBe(2);
      }
    }
  });

  it("keeps every difference clear to see, and never ties at tier 1", () => {
    for (const tier of [1, 2, 3]) {
      for (const { benches } of rounds(tier)) {
        for (const { a, b, from } of benches) {
          for (const v of [a, b]) {
            expect(v.h).toBeLessThanOrEqual(104);
            expect(v.w).toBeLessThanOrEqual(112);
          }
          const [source, target] = from === "a" ? [a, b] : [b, a];
          if (holds(a) === holds(b)) expect(tier).toBeGreaterThan(1);
          else if (holds(target) > holds(source)) expect(target.h - holds(source) / target.w).toBeGreaterThanOrEqual(12);
          else expect(holds(source) / holds(target)).toBeGreaterThan(1.3);
        }
      }
    }
  });

  it("is not won by looks or by always tapping the same thing", () => {
    const lazy: ((b: Bench) => string)[] = [
      (b) => (b.job === "back" ? "spill" : "a"),
      (b) => (b.job === "back" ? "room" : "b"),
      (b) => (b.job === "back" ? "full" : b.from),
      (b) => (b.job === "back" ? "spill" : b.a.h > b.b.h ? "a" : "b"),
      (b) => (b.job === "back" ? "room" : b.a.h < b.b.h ? "a" : "b"),
    ];
    for (const tier of [1, 2, 3]) {
      const all = rounds(tier);
      for (const rule of lazy) expect(all.filter(({ q, benches }) => benches.map(rule).join(",") === q.correctId).length).toBeLessThan(120);
    }
  });

  it("speaks English and French", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = activity.generateQuestion(3, seed);
      for (const lang of ["en", "fr"] as const) expect(JSON.stringify(activity.toPresentation!(q, lang))).not.toMatch(/undefined|§/);
    }
  });
});
