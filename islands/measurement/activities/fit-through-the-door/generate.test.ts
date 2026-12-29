import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Place {
  kind: "door" | "thing";
  size: number;
  left: number;
  icon: string;
  art?: string;
}

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  const payload = q["payload"] as { source: Place; places: Place[]; max: number };
  return { q, ...payload, answer: q.correctId ?? "" };
};

describe("fit-through-the-door", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "fit-through-the-door" }).failures).toEqual([]);
  });

  it("says yes exactly when the furniture is shorter than the door is wide", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 60; seed++) {
        const { q, source, places, max, answer } = roll(tier, seed);
        const fromDoor = tier === 3;
        expect(source.kind).toBe(fromDoor ? "door" : "thing");
        expect(places.length).toBe(tier === 1 ? 2 : 3);
        expect(source.size).toBeLessThanOrEqual(max);
        expect(source.size % 2).toBe(0);
        const truth = places.map((p) => {
          expect(p.kind).toBe(fromDoor ? "thing" : "door");
          const door = fromDoor ? source.size : p.size;
          const thing = fromDoor ? p.size : source.size;
          const gap = Math.abs(door - thing);
          expect(gap).toBeGreaterThanOrEqual(tier === 1 ? 16 : 6);
          expect(gap).toBeLessThanOrEqual(tier === 1 ? 22 : 10);
          // Both the place and the string stay inside the picture, with wall on each side.
          expect(p.left).toBeGreaterThanOrEqual(2);
          expect(p.left + Math.max(p.size, source.size)).toBeLessThanOrEqual(98);
          return thing < door ? "y" : "n";
        });
        expect(answer).toBe(truth.join(""));
        expect(activity.validateAnswer(q, answer).correct).toBe(true);
        const flipped = [...answer].map((c) => (c === "y" ? "n" : "y")).join("");
        expect(activity.validateAnswer(q, flipped).correct).toBe(false);
      }
    }
  });

  it("always has something that fits and something that is too big", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const { answer } = roll(tier, seed);
        expect(answer).toContain("y");
        expect(answer).toContain("n");
      }
    }
  });

  it("varies the answer, so no single rule wins", () => {
    for (const tier of [1, 2, 3]) {
      const answers = new Set<string>();
      for (let seed = 1; seed <= 100; seed++) answers.add(roll(tier, seed).answer);
      expect(answers.size).toBe(tier === 1 ? 2 : 6);
    }
  });

  it("gives every door and piece of furniture a picture", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 60; seed++) {
        const { source, places } = roll(tier, seed);
        for (const p of [source, ...places]) expect(p.icon || p.art).toBeTruthy();
      }
    }
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 12; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toMatch(/undefined|§|\{thing\}/);
        }
      }
    }
  });
});
