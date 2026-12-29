import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Scene = { scene: { mode: "build" | "more" | "dark" | "off"; value: number } };

/** The right answer worked out from what the child is asked, independently of the generator. */
function solve({ mode, value }: Scene["scene"]): string {
  if (mode === "build") return `${value}-${10 - value}`;
  if (mode === "more") return `${5 + value}-${5 + value}`;
  if (mode === "dark") return `${10 - value}-${10 - value}`;
  return `${value}-${value - 5}-${10 - value}`;
}

describe("fill-the-frame", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "fill-the-frame" }).failures).toEqual([]);
  });

  it("asks for the full part and the empty part of every number, tier by tier", () => {
    const seen = [new Set<string>(), new Set<string>(), new Set<string>()];
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { presentation } = activity.toPresentation!(q, "en");
        const { scene } = presentation as unknown as Scene;
        seen[tier - 1]!.add(`${scene.mode}:${scene.value}`);
        expect(activity.validateAnswer(q, solve(scene)).correct).toBe(true);
        const wrong = (q["optionIds"] as string[]).filter((id) => id !== q.correctId);
        expect(wrong).toHaveLength(4);
        for (const id of wrong) expect(activity.validateAnswer(q, id).correct).toBe(false);
      }
    }
    expect(seen[0]!.size).toBe(10); // build 1..10
    expect(seen[1]!.size).toBe(14); // 5 and 1..5 more, 1..9 dark
    expect(seen[2]!.size).toBe(4); // 6..9 from a full tower
  });

  it("speaks French with no missing words", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const shown = JSON.stringify(activity.toPresentation!(activity.generateQuestion(tier, seed), "fr").presentation);
        expect(shown).not.toContain("undefined");
        expect(shown).not.toContain("§");
      }
    }
  });
});
