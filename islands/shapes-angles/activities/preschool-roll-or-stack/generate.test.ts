import { createRng, runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { happens, judgeRamp, slideRamp, testedPose, truthOf, type Guess, type RampTurn } from "../../../../shared/world-games/slideramp.js";
import activity from "./index";

const roll = (tier: number, seed: number): RampTurn[] => slideRamp(createRng(seed), { lv: 0, tier }).payload["turns"] as RampTurn[];
const kinds = (turns: RampTurn[], test: "ramp" | "block"): Set<Guess> => new Set(turns.filter((t) => t.test === test).map(truthOf));

describe("preschool-roll-or-stack", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-roll-or-stack" }).failures).toEqual([]);
  });

  it("knows which solids roll and which hold a block", () => {
    expect(happens("sphere", "any", "ramp")).toBe("roll");
    expect(happens("sphere", "any", "block")).toBe("off");
    expect(happens("cube", "any", "ramp")).toBe("stay");
    expect(happens("cube", "any", "block")).toBe("on");
    expect(happens("cylinder", "up", "ramp")).toBe("stay");
    expect(happens("cylinder", "up", "block")).toBe("on");
    expect(happens("cylinder", "down", "ramp")).toBe("roll");
    expect(happens("cylinder", "down", "block")).toBe("off");
    expect(happens("cone", "up", "ramp")).toBe("stay");
    expect(happens("cone", "up", "block")).toBe("off");
    expect(happens("cone", "down", "ramp")).toBe("roll");
  });

  it("asks both tests in every round, with things that roll and things that stay", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const turns = roll(tier, seed);
        expect(turns.length).toBe(tier === 1 ? 5 : 6);
        expect(kinds(turns, "ramp").size).toBe(2);
        expect(turns.some((t) => t.test === "block")).toBe(true);
        expect(turns.some((t) => t.solid === "cylinder")).toBe(true);
        expect(turns.some((t) => t.move !== undefined)).toBe(tier === 3);
      }
    }
  });

  it("turns shapes only at tier 3, and the turn changes some answers", () => {
    for (let seed = 1; seed <= 100; seed++) {
      const turns = roll(3, seed);
      const changed = turns.filter((t) => t.move !== undefined && happens(t.solid, t.pose, t.test) !== truthOf(t));
      expect(changed.length).toBeGreaterThanOrEqual(2);
      for (const t of changed) expect(judgeRamp(t, happens(t.solid, t.pose, t.test))).toBe("forgot_turn");
      for (const t of turns) if (t.move === "stand") expect(testedPose(t)).toBe("up");
    }
  });

  it("accepts only the true guess, and every slip is an offered option", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 100; seed++) {
        const ask = slideRamp(createRng(seed), { lv: 0, tier });
        const ids = ask.options.map((o) => o.id);
        for (const t of ask.payload["turns"] as RampTurn[]) {
          for (const g of (t.test === "ramp" ? ["roll", "stay"] : ["on", "off"]) as Guess[]) {
            expect(judgeRamp(t, g) === "right").toBe(g === truthOf(t));
            expect(ids).toContain(judgeRamp(t, g));
          }
        }
      }
    }
  });
});
