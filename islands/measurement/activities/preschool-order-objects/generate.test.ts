import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Payload = { attr: string; task: string; dir: string; things: { id: string; v: number; size: number }[] };

describe("preschool-order-objects", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-order-objects" }).failures).toEqual([]);
  });

  it("orders by the hidden amount, or picks the middle one, for many seeds", () => {
    const seen = new Set<string>();
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { attr, task, dir, things } = q["payload"] as Payload;
        seen.add(`${tier} ${attr} ${task} ${dir}`);
        expect(things).toHaveLength(tier + 2);
        expect(new Set(things.map((t) => t.v)).size).toBe(things.length);
        for (const t of things) expect(t.v >= 1 && t.v <= 9).toBe(true);
        const rising = [...things].sort((a, b) => a.v - b.v);
        const line = (dir === "asc" ? rising : [...rising].reverse()).map((t) => t.id);
        expect(q.correctId).toBe(task === "middle" ? rising[(things.length - 1) / 2]!.id : line.join(","));
        // The quay does not show the answer, and drawn size is no shortcut.
        expect([line.join(), [...line].reverse().join()]).not.toContain(things.map((t) => t.id).join());
        if (tier > 1) {
          const sizes = rising.map((t) => t.size);
          expect(sizes.join()).not.toBe([...sizes].sort((a, b) => a - b).join());
          expect(sizes.join()).not.toBe([...sizes].sort((a, b) => b - a).join());
        }
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        expect(activity.validateAnswer(q, [...line].reverse().join(",")).correct).toBe(false);
      }
    }
    for (const attr of ["weight", "length", "capacity"]) {
      for (const tier of [1, 3]) expect(seen).toContain(`${tier} ${attr} middle asc`);
      for (const tier of [2, 3]) expect(seen).toContain(`${tier} ${attr} line desc`);
    }
  });

  it("speaks English and French with no unfilled words", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = activity.generateQuestion(3, seed);
      for (const lang of ["en", "fr"] as const) {
        expect(JSON.stringify(activity.toPresentation!(q, lang).presentation)).not.toMatch(/undefined|§|\{\w+\}/);
      }
    }
  });
});
