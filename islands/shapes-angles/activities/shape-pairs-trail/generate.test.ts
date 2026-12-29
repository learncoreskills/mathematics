import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import type { RopePiece } from "../../../../shared/world-games/shaperopes";
import { STONE_PLANS, STRETCHABLE, stoneRoute,touches, type Stone } from "../../../../shared/world-games/shapestones";
import activity from "./index";

type Payload = { sign: RopePiece; stones: Stone[]; cols: number; rows: number };

const rounds = (tier: number) =>
  Array.from({ length: 200 }, (_, i) => {
    const q = activity.generateQuestion(tier, i + 1);
    return { q, ...(q["payload"] as Payload) };
  });

const tiers = activity.manifest.tiers as number[];

describe("shape-pairs-trail", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "shape-pairs-trail" }).failures).toEqual([]);
  });

  it("always has a way across on the sign's shape, and no way by one wrong shape or by going straight", () => {
    for (const tier of tiers) {
      for (const { q, sign, stones, rows, cols } of rounds(tier)) {
        const route = stoneRoute(stones, sign.kind, rows);
        expect(route[0]?.row).toBe(0);
        expect(route[route.length - 1]?.row).toBe(rows - 1);
        route.slice(1).forEach((s, i) => expect(touches(route[i]!, s)).toBe(true));
        expect(stones).toHaveLength(rows * cols);
        for (let row = 0; row < rows; row++) expect(stones.some((s) => s.row === row && s.kind !== sign.kind)).toBe(true);
        expect(activity.validateAnswer(q, "across").correct).toBe(true);
        expect(activity.validateAnswer(q, "shape").correct).toBe(false);
        expect(activity.validateAnswer(q, "colour").correct).toBe(false);
      }
    }
  });

  it("never lets size or colour find a stone, and never shows two names for one shape", () => {
    for (const tier of tiers) {
      for (const { sign, stones } of rounds(tier)) {
        for (const s of stones.filter((x) => x.kind === sign.kind)) {
          expect(s.colour).not.toBe(sign.colour);
          expect(s.scale).not.toBe(sign.scale);
        }
        expect(stones.some((s) => s.kind !== sign.kind && s.colour === sign.colour)).toBe(true);
        const kinds = new Set(stones.map((s) => s.kind));
        expect(kinds.has("square") && (kinds.has("rectangle") || kinds.has("rhombus"))).toBe(false);
      }
    }
  });

  it("gets harder: longer river, turned shapes, then other proportions; many target shapes", () => {
    expect(STONE_PLANS.map((p) => p.rows)).toEqual([4, 5, 6]);
    expect(rounds(1).every((r) => r.stones.every((s) => s.angle === 0))).toBe(true);
    expect(rounds(2).some((r) => r.stones.some((s) => s.kind === r.sign.kind && s.angle !== 0))).toBe(true);
    expect(rounds(3).some((r) => r.stones.some((s) => s.kind === "triangle" && r.sign.kind === "triangle" && s.points.join() !== r.sign.points.join()))).toBe(true);
    expect(new Set([...rounds(1), ...rounds(2)].map((r) => r.sign.kind)).size).toBeGreaterThanOrEqual(7);
  });

  it("asks for stretched or irregular versions in every tier 3 round, never with a circle or square sign", () => {
    const all = rounds(3);
    expect(new Set(all.map((r) => r.sign.kind))).toEqual(new Set(STRETCHABLE));
    for (const { sign, stones } of all) {
      const right = stones.filter((s) => s.kind === sign.kind);
      expect(right.some((s) => s.points.join() !== sign.points.join())).toBe(true);
    }
  });

  it("speaks English and French with every word filled in", () => {
    for (const tier of tiers) {
      for (const { q } of rounds(tier).slice(0, 30)) {
        for (const lang of ["en", "fr"] as const) {
          expect(JSON.stringify(activity.toPresentation!(q, lang).presentation)).not.toMatch(/undefined|NaN|§/);
        }
      }
    }
  });
});
