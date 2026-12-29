import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { BOARD, judgeGrow, shapeText, type GrowRound, type Tile } from "../../../../shared/world-games/growtiles.js";
import activity from "./index";

const roundOf = (tier: number, seed: number): GrowRound => activity.generateQuestion(tier, seed)["payload"] as GrowRound;

describe("growing-tile-staircase", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "growing-tile-staircase" }).failures).toEqual([]);
  });

  it("grows every shape by the same number of tiles, keeps the old ones and fits the board", () => {
    for (const tier of [1, 2, 3]) {
      const adds = new Set<number>();
      const targets = new Set<string>();
      for (let seed = 1; seed <= 400; seed++) {
        const round = roundOf(tier, seed);
        const [one, two, three] = round.figures as [Tile[], Tile[], Tile[]];
        const has = (tiles: Tile[], t: Tile): boolean => tiles.some((o) => o[0] === t[0] && o[1] === t[1]);
        expect(two.length - one.length).toBe(round.add);
        expect(three.length - two.length).toBe(round.add);
        expect(one.every((t) => has(two, t)) && two.every((t) => has(three, t))).toBe(true);
        expect(round.step).toBe(tier === 3 ? 5 : 4);
        expect(round.target.length).toBe(three.length + round.add * (round.step - 3));
        expect(round.before.length).toBe(round.target.length - round.add);
        expect(round.target.length).toBeLessThanOrEqual(20);
        for (const [x, y] of round.target) {
          expect(x >= 0 && x < BOARD && y >= 0 && y < BOARD, `${tier}/${seed}`).toBe(true);
        }
        expect(new Set(round.target.map(String)).size).toBe(round.target.length);
        adds.add(round.add);
        targets.add(shapeText(round.target));
      }
      expect([...adds].sort()).toEqual(tier === 1 ? [1, 2] : tier === 2 ? [2, 3, 4] : [1, 2, 3]);
      expect(targets.size, `tier ${tier}`).toBeGreaterThanOrEqual(12);
    }
  });

  it("draws only staircases: one unbroken path of tiles that turns", () => {
    const touching = (tiles: Tile[], [x, y]: Tile): Tile[] => tiles.filter(([u, v]) => Math.abs(u - x) + Math.abs(v - y) === 1);
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 300; seed++) {
        const round = roundOf(tier, seed);
        for (const shape of [round.figures[2]!, round.target]) {
          const links = shape.map((t) => touching(shape, t).length);
          // A path: two ends, every other tile between two neighbours, so no cross, fork or block.
          expect(links.filter((n) => n === 1), `${tier}/${seed}`).toHaveLength(2);
          expect(links.every((n) => n === 1 || n === 2), `${tier}/${seed}`).toBe(true);
          expect(new Set(shape.map((t) => t[0])).size).toBeGreaterThan(1);
          expect(new Set(shape.map((t) => t[1])).size).toBeGreaterThan(1);
        }
      }
    }
  });

  it("accepts the right shape anywhere with the right number, and names each slip", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 100; seed++) {
        const round = roundOf(tier, seed);
        // Every spot on the board where the whole shape fits.
        for (let dx = 0; dx < BOARD; dx++) {
          for (let dy = 0; dy < BOARD; dy++) {
            const moved = round.target.map(([x, y]): Tile => [x + dx, y + dy]);
            if (moved.every(([x, y]) => x < BOARD && y < BOARD)) expect(judgeGrow(round, moved, round.add)).toBe("right");
          }
        }
        expect(judgeGrow(round, round.target, round.add + 1)).toBe("rule");
        expect(judgeGrow(round, round.figures[2]!, round.add)).toBe("copied");
        expect(judgeGrow(round, round.target.slice(1), round.add)).not.toBe("right");
        expect(judgeGrow(round, [...round.target, [9, 9]], round.add)).toBe("many");
        if (tier === 3) expect(judgeGrow(round, round.before, round.add)).toBe("short");
      }
    }
  });

  it("speaks English and French and only accepts `right`", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = activity.generateQuestion(tier, seed);
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        expect(activity.validateAnswer(q, "copied").correct).toBe(false);
        for (const lang of ["en", "fr"] as const) {
          const text = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(text).not.toMatch(/undefined|§|gt\./);
        }
      }
    }
  });
});
