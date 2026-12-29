import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { moveFrame } from "../../../../shared/world-games/mixup";
import activity from "./index";

interface Scene {
  frames: { id: string; pic: string; label: string }[];
}

const SEEDS = 200;

/** Every strip one move can make from `ids`. */
const oneMove = (ids: string[]): string[] =>
  ids.flatMap((_, from) => ids.flatMap((__, to) => (from === to ? [] : [moveFrame(ids, from, to).join(",")])));

const roll = (tier: number, seed: number, lang: "en" | "fr" = "en") => {
  const q = activity.generateQuestion(tier, seed);
  const scene = activity.toPresentation!(q, lang).presentation.scene as unknown as Scene;
  return { q, scene, start: scene.frames.map((f) => f.id) };
};

describe("story-strip-order", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "story-strip-order" }).failures).toEqual([]);
  });

  it("shows 3, 4, then 5 pictures, never solved, always one move from the true order", () => {
    for (const [tier, count] of [[1, 3], [2, 4], [3, 5]] as const) {
      const starts = new Set<string>();
      for (let seed = 1; seed <= SEEDS; seed++) {
        const { q, start } = roll(tier, seed);
        const truth = Array.from({ length: count }, (_, i) => String(i)).join(",");
        expect(start).toHaveLength(count);
        expect(q.correctId).toBe(truth);
        expect(start.join(",")).not.toBe(truth);
        expect(oneMove(start)).toContain(truth);
        expect(activity.validateAnswer(q, truth).correct).toBe(true);
        expect(activity.validateAnswer(q, start.join(",")).correct).toBe(false);
        starts.add(start.join(","));
      }
      // no one repeated move solves it: many different mix-ups turn up
      expect(starts.size).toBeGreaterThanOrEqual(count === 3 ? 4 : 8);
    }
  });

  it("moves the odd picture at least two places at tier 3", () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const { start } = roll(3, seed);
      const distances = start.flatMap((_, from) =>
        start.flatMap((__, to) => (from !== to && moveFrame(start, from, to).join(",") === "0,1,2,3,4" ? [Math.abs(from - to)] : [])),
      );
      expect(distances.length).toBeGreaterThan(0);
      expect(Math.min(...distances)).toBeGreaterThanOrEqual(2);
    }
  });

  it("gives each tier its own routines, several of them", () => {
    const seen = new Set<string>();
    for (const tier of [1, 2, 3]) {
      const stories = new Set<string>();
      for (let seed = 1; seed <= SEEDS; seed++) stories.add(JSON.stringify(roll(tier, seed).q["vars"]));
      expect(stories.size).toBe(3);
      for (const story of stories) {
        expect(seen.has(story)).toBe(false);
        seen.add(story);
      }
      // two questions in a row at one tier can tell different stories
      expect(roll(tier, 1).q["vars"]).not.toEqual(roll(tier, 2).q["vars"]);
    }
  });

  it("names a slip for every other move, in both languages", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 40; seed++) {
        const { q, start } = roll(tier, seed);
        const tags = q["misconception"] as Record<string, string>;
        for (const result of oneMove(start)) {
          if (result === q.correctId || result === start.join(",")) continue;
          expect(["wrongSpot", "wrongFrame"]).toContain(tags[result]);
        }
        const fr = roll(tier, seed, "fr").scene;
        expect(JSON.stringify(fr)).not.toMatch(/undefined|§/);
      }
    }
  });

  it("draws each picture of a strip differently", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const { scene } = roll(tier, seed);
        expect(new Set(scene.frames.map((f) => f.pic)).size).toBe(tier + 2);
        expect(new Set(scene.frames.map((f) => f.label)).size).toBe(tier + 2);
      }
    }
  });
});
