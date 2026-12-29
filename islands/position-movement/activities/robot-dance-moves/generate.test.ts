import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Say = "updown" | "nose" | "teddy";
type Scene = {
  path: [number, number][];
  says: Say[];
  facing: "left" | "right";
  teddy: "left" | "right" | null;
  cards: { id: string }[];
};

const ROUNDS = 200;

function roll(tier: number, seed: number, lang: "en" | "fr" = "en") {
  const q = activity.generateQuestion(tier, seed);
  const shown = activity.toPresentation!(q, lang).presentation as unknown as { scene: Scene };
  return { q, scene: shown.scene };
}

/** The true words, worked out from the stage alone. */
function truth(s: Scene): string[] {
  return s.says.map((say, i) => {
    const [x0, y0] = s.path[i]!;
    const [x1, y1] = s.path[i + 1]!;
    if (y1 !== y0) return y1 < y0 ? "up" : "down";
    if (say === "nose") return (x1 > x0) === (s.facing === "right") ? "forwards" : "backwards";
    const home = s.teddy === "left" ? 0 : 6;
    return Math.abs(x1 - home) < Math.abs(x0 - home) ? "towards" : "away";
  });
}

describe("robot-dance-moves", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "robot-dance-moves" }).failures).toEqual([]);
  });

  for (const [tier, steps] of [[1, 2], [2, 3], [3, 4]] as const) {
    it(`tier ${tier}: the answer is the dance on stage and all six words come up`, () => {
      const words = new Set<string>();
      for (let seed = 1; seed <= ROUNDS; seed++) {
        const { q, scene } = roll(tier, seed);
        const answer = truth(scene);
        expect(answer).toHaveLength(steps);
        expect(q.correctId).toBe(answer.join(","));
        expect(activity.validateAnswer(q, answer.join(",")).correct).toBe(true);
        expect(activity.validateAnswer(q, Array(steps).fill(answer[0]).join(",")).correct).toBe(false);
        // Every dance has a high-or-low step and a sideways step, one cell each, on the stage.
        expect(answer.some((w) => w === "up" || w === "down")).toBe(true);
        expect(answer.some((w) => w !== "up" && w !== "down")).toBe(true);
        for (let i = 0; i < steps; i++) {
          const [a, b] = [scene.path[i]!, scene.path[i + 1]!];
          expect(Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])).toBe(1);
          expect(b[0]).toBeGreaterThanOrEqual(1);
          expect(b[0]).toBeLessThanOrEqual(5);
          expect(b[1]).toBeGreaterThanOrEqual(0);
          expect(b[1]).toBeLessThanOrEqual(4);
        }
        const cards = scene.cards.map((c) => c.id);
        for (const w of answer) expect(cards).toContain(w);
        expect(cards).toHaveLength(tier === 3 ? 6 : 4);
        expect(new Set(scene.says.filter((s) => s !== "updown")).size).toBe(tier === 3 ? 2 : 1);
        // Up/down steps have their own boxes, so a Teddy box is always a step along Teddy's line.
        scene.says.forEach((say, i) => expect(say === "updown").toBe(scene.path[i]![1] !== scene.path[i + 1]![1]));
        for (const w of answer) words.add(w);
      }
      expect([...words].sort()).toEqual(["away", "backwards", "down", "forwards", "towards", "up"]);
    });
  }

  it("the screen direction alone never gives a sideways word", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= ROUNDS; seed++) {
      const { q, scene } = roll(3, seed);
      const words = q.correctId!.split(",");
      words.forEach((w, i) => {
        if (scene.path[i]![1] === scene.path[i + 1]![1]) seen.add(`${String(scene.path[i + 1]![0] > scene.path[i]![0])} ${w}`);
      });
    }
    expect(seen.size).toBe(8);
  });

  it("speaks French", () => {
    for (const tier of [1, 2, 3]) {
      const { scene } = roll(tier, 1, "fr");
      expect(JSON.stringify(scene)).not.toMatch(/undefined|§/);
    }
  });
});
