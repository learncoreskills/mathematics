import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import type { DoorPaintPayload } from "../../../../shared/fractopia-games/doorPaint.js";
import activity from "./index";

const rolls = (tier: number) =>
  Array.from({ length: 200 }, (_, i) => {
    const q = activity.generateQuestion(tier, i + 1);
    return { q, p: q["payload"] as DoorPaintPayload };
  });

const sizes = (tiles: number[]): number[] => [0, 1, 2, 3].map((part) => tiles.filter((p) => p === part).length);
const inQuarters = (tiles: number[]): boolean => sizes(tiles).every((s) => s === 4);

/** Every tile of a part can be reached from its first tile without leaving the part. */
const joined = (tiles: number[], part: number): boolean => {
  const seen = new Set([tiles.indexOf(part)]);
  for (const at of seen) {
    for (const next of [at - 4, at + 4, at % 4 > 0 ? at - 1 : -1, at % 4 < 3 ? at + 1 : -1]) if (tiles[next] === part) seen.add(next);
  }
  return seen.size === tiles.filter((p) => p === part).length;
};

describe("shade-three-quarters", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "shade-three-quarters" }).failures).toEqual([]);
  });

  it("has one door in quarters, and the answer paints three of them and makes 3/4", () => {
    for (const tier of [1, 2, 3]) {
      for (const { q, p } of rolls(tier)) {
        const right = p.doors.filter((d) => inQuarters(d.tiles));
        expect(right).toHaveLength(1);
        const { id } = right[0]!;
        expect(p.k).toBe(3);
        expect(p.ticket).toBe("paint");
        expect(q.correctId).toBe(`${id}:3:3/4`);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        // the fraction must match the painting, and both its numbers count
        for (const wrong of [`${id}:1:1/4`, `${id}:2:3/4`, `${id}:4:3/4`, `${id}:3:4/3`, `${id}:3:3/1`]) expect(activity.validateAnswer(q, wrong).correct).toBe(false);
        for (const door of p.doors) for (const part of [0, 1, 2, 3]) expect(joined(door.tiles, part)).toBe(true);
      }
    }
  });

  it("gets harder: one door, then a decoy, then two nearly equal decoys", () => {
    for (const tier of [1, 2, 3]) expect(rolls(tier).every(({ p }) => p.doors.length === tier)).toBe(true);
    for (const { p } of rolls(3)) {
      for (const door of p.doors) expect(Math.max(...sizes(door.tiles))).toBeLessThanOrEqual(5);
    }
    // the door in quarters is not always in the same place
    for (const tier of [2, 3]) {
      expect(new Set(rolls(tier).map(({ q }) => q.correctId!.split(":")[0])).size).toBe(tier);
    }
  });

  it("reads in both languages", () => {
    for (const lang of ["en", "fr"] as const) {
      for (const tier of [1, 2, 3]) {
        const { presentation } = activity.toPresentation!(activity.generateQuestion(tier, 3), lang);
        expect(JSON.stringify(presentation)).not.toMatch(/undefined|NaN|\{word\}|ui\.dp/);
      }
    }
  });
});
