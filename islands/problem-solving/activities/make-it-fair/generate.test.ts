import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Side {
  who: "me" | "friend";
  pieces: { size: string; cell: number }[];
}

const SEEDS = 200;

function roll(tier: number, seed: number) {
  const q = activity.generateQuestion(tier, seed);
  const { presentation, correctAnswer } = activity.toPresentation!(q, "en");
  const scene = presentation.scene as unknown as { mode: "box" | "give"; scattered: boolean; sides: Side[] };
  const count = (who: Side["who"]): number => scene.sides.find((s) => s.who === who)!.pieces.length;
  return { q, scene, correctAnswer, mine: count("me"), theirs: count("friend") };
}

describe("make-it-fair", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "make-it-fair" }).failures).toEqual([]);
  });

  it("wants the true sentence about the start and two equal piles", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const { q, scene, mine, theirs } = roll(tier, seed);
        const word = mine > theirs ? "more" : mine < theirs ? "fewer" : "same";
        const goal = scene.mode === "box" ? theirs : (mine + theirs) / 2;
        expect(Number.isInteger(goal)).toBe(true);
        expect(goal).toBeGreaterThan(0);
        const right = `${word}:${String(goal)},${String(goal)}`;
        expect(q.correctId).toBe(right);
        expect(activity.validateAnswer(q, right).correct).toBe(true);
        for (const other of ["more", "fewer", "same"].filter((w) => w !== word)) {
          expect(activity.validateAnswer(q, `${other}:${String(goal)},${String(goal)}`).correct).toBe(false);
        }
        if (mine !== theirs) expect(activity.validateAnswer(q, `${word}:${String(mine)},${String(theirs)}`).correct).toBe(false);
      }
    }
  });

  it("offers every case at every tier, with my pile on either side", () => {
    for (const tier of [1, 2, 3]) {
      const words = new Set<string>();
      const places = new Set<number>();
      for (let seed = 1; seed <= SEEDS; seed++) {
        const { q, scene } = roll(tier, seed);
        words.add(q.correctId!.split(":")[0]!);
        places.add(scene.sides.findIndex((s) => s.who === "me"));
      }
      expect([...words].sort()).toEqual(["fewer", "more", "same"]);
      expect(places.size).toBe(2);
    }
  });

  it("gets harder: a box, then giving across, then scattered big and small pieces", () => {
    const sizes = new Set<string>();
    for (let seed = 1; seed <= SEEDS; seed++) {
      expect(roll(1, seed).scene).toMatchObject({ mode: "box", scattered: false });
      expect(roll(2, seed).scene).toMatchObject({ mode: "give", scattered: false });
      const top = roll(3, seed);
      expect(top.scene).toMatchObject({ mode: "give", scattered: true });
      expect(Math.max(top.mine, top.theirs)).toBeLessThanOrEqual(10);
      for (const side of top.scene.sides) {
        expect(new Set(side.pieces.map((p) => p.cell)).size).toBe(side.pieces.length);
      }
      const me = top.scene.sides.find((s) => s.who === "me")!.pieces[0]!.size;
      if (top.mine > top.theirs) sizes.add(me);
    }
    // Having more does not go with having the bigger pieces.
    expect([...sizes].sort()).toEqual(["big", "small"]);
  });

  it("speaks French", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const fr = activity.toPresentation!(activity.generateQuestion(1, seed), "fr").presentation;
      expect(JSON.stringify(fr)).not.toContain("undefined");
      expect(JSON.stringify(fr)).not.toContain("§");
    }
  });
});
