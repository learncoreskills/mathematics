import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Event = { dir: "join" | "leave"; moved: number; side: string; text: string };
type Payload = { hidden: boolean; start: number; events: Event[] };

const CASES = [
  ["m", "p"],
  ["m", "p"],
  ["mm", "mp", "pm", "pp"],
];

describe("preschool-story-plus-or-minus", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-story-plus-or-minus" }).failures).toEqual([]);
  });

  it("asks for the sign of each change, with every case in every tier", () => {
    for (const tier of [1, 2, 3]) {
      const answers = new Set<string>();
      const sides = new Set<string>();
      for (let seed = 1; seed <= 400; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { hidden, start, events } = q["payload"] as Payload;
        expect(hidden).toBe(tier > 1);
        expect(events.length).toBe(tier === 3 ? 2 : 1);
        const right = events.map((e) => (e.dir === "join" ? "p" : "m")).join("");
        expect(q.correctId).toBe(right);
        for (const id of q["optionIds"] as string[]) expect(activity.validateAnswer(q, id).correct).toBe(id === right);
        let now = start;
        for (const e of events) {
          now += e.dir === "join" ? e.moved : -e.moved;
          expect(now).toBeGreaterThanOrEqual(1);
          expect(now).toBeLessThanOrEqual(10);
          expect([2, 3]).toContain(e.moved);
          expect(e.text).toContain(`.${e.dir}`);
          sides.add(`${e.dir}-${e.side}`);
        }
        answers.add(right);
      }
      expect([...answers].sort()).toEqual(CASES[tier - 1]);
      // The side of the screen says nothing about the sign.
      expect(sides.size).toBe(4);
      expect(activity.generateQuestion(tier, 1).correctId).not.toBe(activity.generateQuestion(tier, 2).correctId);
    }
  });

  it("speaks English and French with every word filled in", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toMatch(/undefined|§|sbg\.|q\.signbridge/);
        }
      }
    }
  });
});
