import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeDrop, solveTower, turnedPose, type TowerThing } from "../../../../shared/world-games/towerup.js";
import activity from "./index";

describe("stack-the-tower", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "stack-the-tower" }).failures).toEqual([]);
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

  it("can always be built, only with flat sides down and nothing on a point", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { items, floors, canTurn } = q["payload"] as { items: TowerThing[]; floors: number; canTurn: boolean };
        expect(floors).toBe(tier + 2);
        const steps = solveTower(items, floors, canTurn);
        expect(steps.length).toBe(floors);
        let below: TowerThing | undefined;
        for (const step of steps) {
          const thing = items.find((t) => t.id === step.id)!;
          let pose = thing.pose;
          for (let k = 0; k < step.turns; k++) pose = turnedPose(thing.solid, pose);
          expect(judgeDrop(below, { solid: thing.solid, pose })).toBe("holds");
          below = thing;
        }
        // There is always something that would fall, and from tier 2 something must be turned.
        expect(items.some((t) => judgeDrop(undefined, t) !== "holds")).toBe(true);
        if (canTurn) expect(steps.some((s) => s.turns > 0)).toBe(true);
        // At the top tier the cone is needed, so it has to be saved for last.
        if (tier === 3) expect(items.find((t) => t.id === steps[floors - 1]!.id)!.solid).toBe("cone");
      }
    }
  });

  it("knows what falls", () => {
    expect(judgeDrop(undefined, { solid: "sphere", pose: "any" })).toBe("ball");
    expect(judgeDrop(undefined, { solid: "cylinder", pose: "down" })).toBe("lying");
    expect(judgeDrop(undefined, { solid: "cylinder", pose: "up" })).toBe("holds");
    expect(judgeDrop(undefined, { solid: "cone", pose: "tip" })).toBe("tip_down");
    expect(judgeDrop({ solid: "cone" }, { solid: "cube", pose: "any" })).toBe("on_point");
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
