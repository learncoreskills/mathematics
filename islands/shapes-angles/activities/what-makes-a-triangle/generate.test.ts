import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { goneSides, judgeRepair, type TriFrame } from "../../../../shared/world-games/trirepair";

import activity from "./index";

const roll = (tier: number, seed: number): TriFrame => activity.generateQuestion(tier, seed)["payload"] as TriFrame;

/** A short name for what is broken: "good", "curve", "four+gap"... */
const broken = (f: TriFrame): string => [...(f.corners.length === 4 ? ["four"] : []), ...f.sides.filter((s) => s !== "ok").sort()].join("+") || "good";

/** Every way to use the tools: any set of planks, with no nail or one nail pulled. */
function* repairs(n: number): Generator<[number[], number | null]> {
  for (let mask = 0; mask < 1 << n; mask++) {
    const planks = Array.from({ length: n }, (_, i) => i).filter((i) => mask & (1 << i));
    for (let pulled = -1; pulled < n; pulled++) yield [planks, pulled < 0 ? null : pulled];
  }
}

describe("what-makes-a-triangle", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "what-makes-a-triangle" }).failures).toEqual([]);
  });

  it("is right only when the result is closed, has 3 straight sides and no good side was touched", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 80; seed++) {
        const frame = roll(tier, seed);
        const n = frame.corners.length;
        let ways = 0;
        for (const [planks, pulled] of repairs(n)) {
          const gone = goneSides(n, pulled);
          const kept = frame.sides.map((_, i) => i).filter((i) => !gone.includes(i));
          const corners = n - (pulled === null ? 0 : 1);
          const good = corners === 3 && kept.every((i) => planks.includes(i) === (frame.sides[i] !== "ok"));
          expect(judgeRepair(frame, planks, pulled) === "right").toBe(good);
          if (good) ways++;
        }
        expect(ways).toBeGreaterThan(0);
        // Leaving the frame alone is right only for a triangle that was never broken.
        expect(judgeRepair(frame, [], null) === "right").toBe(broken(frame) === "good");
      }
    }
  });

  it("brings in the faults gradually", () => {
    const seen = (tier: number): string[] => [...new Set(Array.from({ length: 200 }, (_, i) => broken(roll(tier, i + 1))))].sort();
    expect(seen(1)).toEqual(["curve", "gap", "good"]);
    expect(seen(2)).toEqual(["curve", "four", "gap", "good"]);
    expect(seen(3)).toEqual(["curve+curve", "curve+gap", "four+curve", "four+gap", "gap+gap", "good"]);
  });

  it("opens every tier with a repair and then a triangle to leave alone", () => {
    expect([1, 2, 3].map((tier) => [broken(roll(tier, 1)), broken(roll(tier, 2))])).toEqual([
      ["gap", "good"],
      ["four", "good"],
      ["curve+gap", "good"],
    ]);
  });

  it("shows intact triangles often, small, large and in every colour, and breaks any side", () => {
    for (const tier of [1, 2, 3]) {
      const frames = Array.from({ length: 300 }, (_, i) => roll(tier, i + 1) as TriFrame & { tint: number });
      const good = frames.filter((f) => broken(f) === "good");
      expect(good.length).toBeGreaterThan(60);
      const sizes = good.map((f) => Math.hypot(...f.corners[0]!));
      expect(Math.min(...sizes)).toBeLessThan(60);
      expect(Math.max(...sizes)).toBeGreaterThan(98);
      expect(new Set(good.map((f) => f.tint)).size).toBe(5);
      const faulty = new Set(frames.flatMap((f) => f.sides.flatMap((s, i) => (s === "ok" ? [] : [i]))));
      // Only tier 3 breaks a side of a four-cornered frame, so only it has a fourth side to break.
      expect([...faulty].sort()).toEqual(tier === 3 ? [0, 1, 2, 3] : [0, 1, 2]);
    }
  });

  it("keeps every side long enough to show its gap", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const f = roll(tier, seed) as TriFrame & { gap: number };
        f.corners.forEach(([x, y], i) => {
          const [u, v] = f.corners[(i + 1) % f.corners.length]!;
          expect(Math.hypot(u - x, v - y)).toBeGreaterThan(f.gap + 20);
        });
      }
    }
  });

  it("speaks French", () => {
    const fr = activity.toPresentation!(activity.generateQuestion(3, 4), "fr").presentation;
    expect(JSON.stringify(fr)).toContain("atelier des triangles");
    expect(JSON.stringify(fr)).not.toContain("§");
  });
});
