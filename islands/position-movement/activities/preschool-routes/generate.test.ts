import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeStones, type StoneCall, type StoneMove } from "../../../../shared/world-games/teddystones";
import activity from "./index";

type Scene = { start: [number, number]; heading: number; prints: boolean; calls: StoneCall[] };

const ROUNDS = 200;

function roll(tier: number, seed: number, lang: "en" | "fr" = "en") {
  const q = activity.generateQuestion(tier, seed);
  const shown = activity.toPresentation!(q, lang).presentation as unknown as { scene: Scene };
  return { q, scene: shown.scene };
}

/** A child who does each call, written apart from the game: the moves per call and every stone stood on. */
function follow(s: Scene): { done: StoneMove[][]; stones: [number, number][] } {
  const ahead: [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  let h = s.heading;
  let [x, y] = s.start;
  const stones: [number, number][] = [[x, y]];
  const done = s.calls.map((c): StoneMove[] => {
    if (c.kind !== "forward") {
      h = (h + (c.kind === "left" ? 3 : 1)) % 4;
      return [c.kind];
    }
    return Array.from({ length: c.n }, () => {
      x += ahead[h]![0];
      y += ahead[h]![1];
      stones.push([x, y]);
      return h as StoneMove;
    });
  });
  return { done, stones };
}

const judge = (s: Scene, done: StoneMove[][]): string => judgeStones(s.calls, s.heading, done);

describe("preschool-routes", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-routes" }).failures).toEqual([]);
  });

  for (const [tier, turns, longest] of [[1, 1, 2], [2, 1, 3], [3, 2, 3], [4, 2, 3]] as const) {
    it(`tier ${tier}: the route stays on the stones and only following it is right`, () => {
      const sides = new Set<string>();
      const lengths = new Set<number>();
      const headings = new Set<number>();
      for (let seed = 1; seed <= ROUNDS; seed++) {
        const { q, scene } = roll(tier, seed);
        expect(scene.calls.map((c) => c.kind === "forward")).toEqual(turns === 1 ? [true, false, true] : [true, false, true, false, true]);
        expect(scene.prints).toBe(tier < 4);
        const { done, stones } = follow(scene);
        for (const v of stones.flat()) expect(v >= 0 && v <= 4).toBe(true);
        expect(new Set(stones.map(String)).size).toBe(stones.length);
        expect(judge(scene, done)).toBe("right");
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        headings.add(scene.heading);
        for (const c of scene.calls) {
          if (c.kind === "forward") lengths.add(c.n);
          else sides.add(c.kind);
        }
      }
      expect([...sides].sort()).toEqual(["left", "right"]);
      expect([...lengths].sort()).toEqual(longest === 2 ? [1, 2] : [1, 2, 3]);
      expect([...headings].sort()).toEqual(tier === 1 ? [0] : tier === 4 ? [1, 2, 3] : [0, 1, 2, 3]);
    });

    it(`tier ${tier}: each slip is named`, () => {
      for (let seed = 1; seed <= 40; seed++) {
        const { q, scene } = roll(tier, seed);
        const { done } = follow(scene);
        const changed = (i: number, moves: StoneMove[]): string => judge(scene, done.map((d, k) => (k === i ? moves : d)));
        const final = done.length - 1;
        const heading = done[0]![0] as number;
        const side = done[1]![0] === "left" ? "right" : "left";
        expect(changed(final, [...done[final]!, done[final]![0]!])).toBe("count");
        expect(changed(0, done[0]!.map(() => ((heading + 2) % 4) as StoneMove))).toBe("ahead");
        expect(changed(1, [side])).toBe("side");
        expect(changed(1, [done[1]![0]!, done[1]![0]!])).not.toBe("right");
        expect(judge(scene, done.slice(0, -1))).toBe("count");
        expect(changed(1, [done[0]![0]!])).toBe("mix");
        for (const wrong of ["count", "ahead", "side", "once", "mix"]) {
          expect(activity.validateAnswer(q, wrong).correct).toBe(false);
        }
      }
    });
  }

  it("speaks French", () => {
    for (const tier of [1, 2, 3, 4]) {
      const { scene } = roll(tier, 1, "fr");
      expect(JSON.stringify(scene)).not.toMatch(/undefined|§/);
    }
  });
});
