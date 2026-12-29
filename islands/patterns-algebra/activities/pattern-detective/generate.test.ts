import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Payload = { trail: string[]; badges: { id: string }[] };

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  const payload = q["payload"] as Payload;
  const [badge, list] = String(q.correctId).split(":") as [string, string];
  const step = (badge.startsWith("add") ? 1 : -1) * Number(badge.slice(3));
  return { q, payload, badge, step, numbers: list.split(",").map(Number) };
};

describe("pattern-detective", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "pattern-detective" }).failures).toEqual([]);
  });

  it("has one rule that explains the whole trail, within 0 to 100", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const { q, payload, badge, step, numbers } = roll(tier, seed);
        let next = 0;
        const full = payload.trail.map((n) => (n === "" ? numbers[next++]! : Number(n)));
        expect(next).toBe(numbers.length);
        expect(full).toHaveLength(6);
        for (let i = 1; i < 6; i++) expect(full[i]! - full[i - 1]!).toBe(step);
        for (const n of full) expect(n >= 0 && n <= 100).toBe(true);
        // two neighbouring numbers always show, so the rule can be found
        expect(payload.trail.some((n, i) => n !== "" && (payload.trail[i + 1] ?? "") !== "")).toBe(true);
        expect(payload.badges.map((b) => b.id)).toContain(badge);
        expect(new Set(payload.badges.map((b) => b.id)).size).toBe(4);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        const tags = q["misconception"] as Record<string, string>;
        for (const id of q["optionIds"] as string[]) {
          if (id === q.correctId) continue;
          expect(tags[id]).toBeDefined();
          expect(activity.validateAnswer(q, id).correct).toBe(false);
        }
      }
    }
  });

  it("covers every rule of each tier and leaves the right prints empty", () => {
    const wanted = {
      1: ["add2", "add5", "add10"],
      2: ["add2", "add3", "add4", "add5", "add10", "sub2", "sub3", "sub4", "sub5", "sub10"],
      3: ["add3", "add4", "add6", "add9", "sub3", "sub4", "sub6", "sub9"],
    };
    const gaps = { 1: ["4,5"], 2: ["4,5"], 3: ["0,1,4", "0,3,5", "2,3,5"] };
    for (const tier of [1, 2, 3] as const) {
      const seen = new Set<string>();
      const holes = new Set<string>();
      for (let seed = 1; seed <= 300; seed++) {
        const { payload, badge } = roll(tier, seed);
        seen.add(badge);
        holes.add(payload.trail.flatMap((n, i) => (n === "" ? [i] : [])).join(","));
      }
      expect([...seen].sort()).toEqual([...wanted[tier]].sort());
      expect([...holes].sort()).toEqual(gaps[tier]);
    }
  });

  it("changes the rule from one question to the next, also for the first seeds", () => {
    for (const tier of [1, 2, 3]) expect(roll(tier, 1).badge).not.toBe(roll(tier, 2).badge);
  });
});
