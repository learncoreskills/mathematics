import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Leg = { from: number; to: number; facing: "left" | "right" };
type Side = "left" | "right" | "top" | "bottom";
type Scene = { side: Side; legs: Leg[]; ask: number; shelves: { cards: { id: string }[] }[] };

const ROUNDS = 200;

function roll(tier: number, seed: number) {
  const q = activity.generateQuestion(tier, seed);
  const scene = activity.toPresentation!(q, "en").presentation as unknown as { scene: Scene };
  return { q, scene: scene.scene };
}

/** The two true words, worked out from the picture alone. */
function truth(side: Side, leg: Leg): string {
  const dx = leg.to - leg.from;
  const rock = side === "left" || side === "top" ? 0 : 6;
  const way = side === "top" || side === "bottom" ? (dx > 0 ? "down" : "up") : (dx > 0) === (leg.facing === "right") ? "forwards" : "backwards";
  return `${way},${Math.abs(leg.to - rock) < Math.abs(leg.from - rock) ? "towards" : "away"}`;
}

describe("move-like-me", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "move-like-me" }).failures).toEqual([]);
  });

  for (const tier of [1, 2, 3]) {
    it(`tier ${tier}: the answer describes the asked swim and every word comes up`, () => {
      const words = new Set<string>();
      const answers = new Set<string>();
      const asked = new Set<number>();
      for (let seed = 1; seed <= ROUNDS; seed++) {
        const { q, scene } = roll(tier, seed);
        const leg = scene.legs[scene.ask]!;
        expect(q.correctId).toBe(truth(scene.side, leg));
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        expect(scene.legs).toHaveLength(tier === 3 ? 2 : 1);
        for (const l of scene.legs) {
          expect(l.from).not.toBe(l.to);
          expect(Math.min(l.from, l.to)).toBeGreaterThanOrEqual(0);
          expect(Math.max(l.from, l.to)).toBeLessThanOrEqual(6);
        }
        const cards = scene.shelves.flatMap((s) => s.cards.map((c) => c.id));
        expect(cards.slice().sort()).toEqual(["away", "backwards", "down", "forwards", "towards", "up"]);
        expect(scene.shelves).toHaveLength(tier === 1 ? 2 : 1);
        for (const w of q.correctId!.split(",")) words.add(w);
        answers.add(q.correctId!);
        asked.add(scene.ask);
      }
      expect(words.size).toBe(6);
      expect(answers.size).toBe(8);
      expect(asked.size).toBe(tier === 3 ? 2 : 1);
    });
  }

  for (const tier of [1, 2, 3]) {
    it(`tier ${tier}: all four rock places, and each way word goes both towards and away`, () => {
      const sides = new Set<string>();
      const answers = new Set<string>();
      for (let seed = 1; seed <= ROUNDS; seed++) {
        const { q, scene } = roll(tier, seed);
        sides.add(scene.side);
        answers.add(q.correctId!);
      }
      expect(sides.size).toBe(4);
      for (const way of ["up", "down", "forwards", "backwards"]) {
        expect(answers).toContain(`${way},towards`);
        expect(answers).toContain(`${way},away`);
      }
    });

    it(`tier ${tier}: the first two samples show one up/down swim and one forwards/backwards swim`, () => {
      const flat = [1, 2].map((seed) => ["left", "right"].includes(roll(tier, seed).scene.side));
      expect(flat.sort()).toEqual([false, true]);
    });
  }

  it("tier 3: the second swim does not follow from the first", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= ROUNDS; seed++) {
      const { scene } = roll(3, seed);
      const [a, b] = scene.legs.map((l) => truth(scene.side, l).split(",")[1]!);
      seen.add(`${a} ${b}`);
    }
    expect(seen.size).toBe(4);
  });

  it("tier 3: the two swims never have the same two words, whichever is asked", () => {
    const asked = new Set<number>();
    for (let seed = 1; seed <= 1000; seed++) {
      const { scene } = roll(3, seed);
      const [first, second] = scene.legs.map((l) => truth(scene.side, l));
      expect(first, `seed ${seed}`).not.toBe(second);
      asked.add(scene.ask);
    }
    expect(asked.size).toBe(2);
  });

  it("screen direction alone does not give the way word or the rock word", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= ROUNDS; seed++) {
      const { q, scene } = roll(1, seed);
      const leg = scene.legs[0]!;
      if (scene.side === "left" || scene.side === "right") seen.add(`${leg.to > leg.from} ${q.correctId}`);
    }
    // Moving right (or left) can be any of forwards/backwards with towards/away.
    expect(seen.size).toBe(8);
  });

  it("speaks French", () => {
    const q = activity.generateQuestion(1, 1);
    expect(JSON.stringify(activity.toPresentation!(q, "fr").presentation)).not.toMatch(/undefined|§/);
  });
});
