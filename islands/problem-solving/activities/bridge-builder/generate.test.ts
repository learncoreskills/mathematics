import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { allBuilds, BRIDGE_CASES, buildId, fallOf, type Build, type Spot } from "../../../../shared/world-games/bridge";
import activity from "./index";

interface Payload {
  case: string;
  width: number;
  spots: Spot[];
  tray: number[];
  sticks: number;
  blocks: number;
  fallen: Build;
}

describe("bridge-builder", () => {
  it("has a fallen bridge to fix, accepts every bridge that holds and no other, in every case", () => {
    for (const tier of [1, 2, 3] as const) {
      const cases = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = q["payload"] as Payload;
        cases.add(p.case);
        expect(fallOf(p.width, p.spots, p.fallen)).toBeDefined();
        expect(activity.validateAnswer(q, buildId(p.fallen)).correct).toBe(false);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        for (const build of allBuilds(p.width, p.spots, p.tray, p.sticks, p.blocks)) {
          const holds = fallOf(p.width, p.spots, build) === undefined;
          expect(activity.validateAnswer(q, buildId(build)).correct).toBe(holds);
        }
      }
      expect([...cases].sort()).toEqual([...BRIDGE_CASES[tier]].sort());
    }
  });

  it("needs a post under each join, and a wide one in mud", () => {
    const spots: Spot[] = [{ at: 2, ground: "mud" }];
    const planks = [2, 3];
    expect(fallOf(5, spots, { planks, posts: [] })?.why).toBe("air");
    expect(fallOf(5, spots, { planks, posts: [{ at: 2, kind: "stick" }] })?.why).toBe("sink");
    expect(fallOf(5, spots, { planks, posts: [{ at: 2, kind: "block" }] })).toBeUndefined();
    expect(fallOf(5, spots, { planks: [3], posts: [] })?.why).toBe("short");
  });

  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "bridge-builder" }).failures).toEqual([]);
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
