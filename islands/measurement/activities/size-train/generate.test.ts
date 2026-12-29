import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { moved, TRAIN_LADDERS } from "../../../../shared/world-games/sizetrain";
import activity from "./index";

interface Car { id: string; v: number }
interface Scene { attr: "length" | "weight" | "capacity"; dir: "asc" | "desc"; flag: boolean; cars: Car[] }

const sceneOf = (q: ReturnType<typeof activity.generateQuestion>, lang: "en" | "fr" = "en"): Scene =>
  (activity.toPresentation!(q, lang).presentation as unknown as { scene: Scene }).scene;

describe("size-train", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "size-train" }).failures).toEqual([]);
  });

  it("keys the sorted train (and the middle wagon), and one move always fixes it", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 150; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { cars, dir, flag, attr } = sceneOf(q);
        expect(cars).toHaveLength(tier + 2);
        expect(new Set(cars.map((c) => c.v)).size).toBe(cars.length);
        const sorted = [...cars].sort((a, b) => (dir === "asc" ? a.v - b.v : b.v - a.v)).map((c) => c.id);
        const key = flag ? `${sorted.join(",")}|${sorted[(sorted.length - 1) / 2]!}` : sorted.join(",");
        expect(flag).toBe(tier === 3);
        expect(q.correctId).toBe(key);
        expect(activity.validateAnswer(q, key).correct).toBe(true);
        const start = cars.map((c) => c.id);
        expect(start).not.toEqual(sorted);
        const fixes = start.flatMap((_, from) => start.map((__, to) => moved(start, from, to).join(",")));
        expect(fixes).toContain(sorted.join(","));
        // Weight and capacity follow the real-world ladder, so the pictures are true.
        if (attr !== "length") {
          for (const c of cars) expect(TRAIN_LADDERS[attr][c.v - 1]![0]).toBe(c.id);
        }
      }
    }
  });

  it("uses all three measures and both directions, with smallest first only on tier 1", () => {
    for (const tier of [1, 2, 3]) {
      const scenes = Array.from({ length: 60 }, (_, i) => sceneOf(activity.generateQuestion(tier, i + 1)));
      expect(new Set(scenes.map((s) => s.attr)).size).toBe(3);
      expect(new Set(scenes.map((s) => s.dir)).size).toBe(tier === 1 ? 1 : 2);
    }
  });

  it("speaks French without missing words", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 30; seed++) {
        const fr = activity.toPresentation!(activity.generateQuestion(tier, seed), "fr").presentation;
        expect(JSON.stringify(fr)).not.toMatch(/undefined|§/);
      }
    }
  });
});
