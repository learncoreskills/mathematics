import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Payload {
  mode: "most" | "least" | "order";
  containers: { id: string; shape: string; holds: number }[];
  captions: boolean;
}

describe("g1-capacity-pouring", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "g1-capacity-pouring" }).failures).toEqual([]);
  });

  it("answers by what the containers hold, at every tier", () => {
    const modes: Record<number, Set<string>> = { 1: new Set(), 2: new Set(), 3: new Set() };
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { mode, containers, captions } = q["payload"] as Payload;
        modes[tier]!.add(mode);
        expect(new Set(containers.map((c) => c.holds)).size).toBe(3);
        expect(new Set(containers.map((c) => c.shape)).size).toBe(3);
        expect(captions).toBe(tier === 1);
        const ordered = [...containers].sort((x, y) => y.holds - x.holds).map((c) => c.id);
        const want = mode === "most" ? ordered[0]! : mode === "least" ? ordered[2]! : ordered.join(",");
        expect(q.correctId).toBe(want);
        expect(activity.validateAnswer(q, want).correct).toBe(true);
        const ids = q["optionIds"] as string[];
        expect(ids.length).toBe(mode === "order" ? 6 : 3);
        for (const id of ids.filter((i) => i !== want)) expect(activity.validateAnswer(q, id).correct).toBe(false);
      }
    }
    expect([...modes[1]!]).toEqual(["most"]);
    expect([...modes[2]!].sort()).toEqual(["least", "most"]);
    expect([...modes[3]!]).toEqual(["order"]);
  });

  it("does not let a position or a shape give the answer away, and speaks French", () => {
    const winners = new Set<string>();
    const shapes = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const q = activity.generateQuestion(1, seed);
      const { containers } = q["payload"] as Payload;
      winners.add(q.correctId!);
      shapes.add(containers.find((c) => c.id === q.correctId)!.shape);
      expect(JSON.stringify(activity.toPresentation!(q, "fr").presentation)).not.toContain("undefined");
    }
    expect(winners.size).toBe(3);
    expect(shapes.size).toBe(6);
  });
});
