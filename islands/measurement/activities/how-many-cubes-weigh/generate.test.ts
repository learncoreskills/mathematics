import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Question = ReturnType<typeof activity.generateQuestion>;
const things = (q: Question) => (q["payload"] as { things: { id: string; weight: number; columns: number[] }[] }).things;
const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0);

/** The answer worked out from the drawn cubes alone. */
function fromCubes(q: Question): string {
  const counts = things(q).map((t) => sum(t.columns));
  if (counts.length === 3) {
    return `ok-${[0, 1, 2].sort((a, b) => counts[b]! - counts[a]!).join("")}`;
  }
  const [a, b] = [counts[0]!, counts[1]!];
  return `ok-${a > b ? "L" : a < b ? "R" : "E"}`;
}

describe("how-many-cubes-weigh", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "how-many-cubes-weigh" }).failures).toEqual([]);
  });

  it("accepts only the comparison the cubes show", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 100; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const t of things(q)) expect(sum(t.columns)).toBe(t.weight);
        expect(new Set(things(q).map((t) => t.id)).size).toBe(things(q).length);
        const right = (q["optionIds"] as string[]).filter((id) => activity.validateAnswer(q, id).correct);
        expect(right).toEqual([fromCubes(q)]);
      }
    }
  });

  it("gets harder by tier", () => {
    const seenTwo = new Set<string>();
    for (let seed = 1; seed <= 100; seed++) {
      const one = things(activity.generateQuestion(1, seed)).map((t) => t.weight);
      expect(one).toHaveLength(2);
      expect(Math.abs(one[0]! - one[1]!)).toBeGreaterThanOrEqual(2);
      expect(Math.max(...one)).toBeLessThanOrEqual(6);

      const q = activity.generateQuestion(2, seed);
      const two = things(q).map((t) => t.weight);
      expect(two).toHaveLength(2);
      expect(Math.abs(two[0]! - two[1]!)).toBeLessThanOrEqual(1);
      expect(Math.max(...two)).toBeLessThanOrEqual(8);
      seenTwo.add(q.correctId ?? "");

      const three = things(activity.generateQuestion(3, seed)).map((t) => t.weight);
      expect(new Set(three).size).toBe(3);
      expect(Math.max(...three)).toBeLessThanOrEqual(9);
    }
    expect([...seenTwo].sort()).toEqual(["ok-E", "ok-L", "ok-R"]);
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toContain("undefined");
          expect(shown).not.toContain("§");
        }
      }
    }
  });
});
