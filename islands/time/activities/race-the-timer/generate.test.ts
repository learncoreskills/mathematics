import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { RACE_THINGS } from "../../../../shared/world-games/dunerace";

import activity from "./index";

interface Item {
  id: string;
  size: number;
}
interface Payload {
  mode: "racer" | "flags" | "timer";
  goal: "done" | "going" | "one" | "both" | "neither";
  timers: Item[];
  racers: Item[];
}

const SEEDS = 200;
const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, p: q["payload"] as Payload, correct: q.correctId!, ids: q.optionIds! };
};
const sizeOf = (id: string): number => RACE_THINGS.find((t) => t.id === id)!.size;

describe("race-the-timer", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "race-the-timer" }).failures).toEqual([]);
  });

  it("tier 1: the answer is the friend done in time, or still busy, with two friends far apart", () => {
    const goals = new Set<string>();
    const positions = new Set<number>();
    for (let seed = 1; seed <= SEEDS; seed++) {
      const { p, correct, ids } = roll(1, seed);
      const sand = sizeOf(p.timers[0]!.id);
      const fit = p.racers.filter((r) => (p.goal === "done" ? sizeOf(r.id) < sand : sizeOf(r.id) > sand));
      expect(fit.map((r) => r.id)).toEqual([correct]);
      expect(p.racers.every((r) => sizeOf(r.id) !== sand)).toBe(true);
      expect(Math.abs(sizeOf(p.racers[0]!.id) - sizeOf(p.racers[1]!.id))).toBeGreaterThanOrEqual(2);
      goals.add(p.goal);
      positions.add(ids.indexOf(correct));
    }
    expect(goals.size).toBe(2);
    expect(positions.size).toBe(2);
  });

  it("tier 2: the flags are exactly the friends who fit, and none, one and both all happen", () => {
    const counts = new Set<number>();
    const goals = new Set<string>();
    for (let seed = 1; seed <= SEEDS; seed++) {
      const { p, correct, ids } = roll(2, seed);
      const sand = sizeOf(p.timers[0]!.id);
      const fit = p.racers.filter((r) => (p.goal === "done" ? sizeOf(r.id) < sand : sizeOf(r.id) > sand));
      expect(correct).toBe(fit.map((r) => r.id).join("+") || "none");
      expect(p.racers.every((r) => Math.abs(sizeOf(r.id) - sand) === 1)).toBe(true);
      expect(new Set(ids).size).toBe(4);
      counts.add(fit.length);
      goals.add(p.goal);
    }
    expect([...counts].sort()).toEqual([0, 1, 2]);
    expect(goals.size).toBe(2);
  });

  it("tier 3: exactly one sand timer ends the race the asked way", () => {
    const goals = new Set<string>();
    const positions = new Set<number>();
    const ranksForOne = new Set<number>();
    const want = { neither: 0, one: 1, both: 2 } as Record<string, number>;
    for (let seed = 1; seed <= SEEDS; seed++) {
      const { p, correct, ids } = roll(3, seed);
      const fit = p.timers.filter((t) => p.racers.filter((r) => sizeOf(r.id) < sizeOf(t.id)).length === want[p.goal]);
      expect(fit.map((t) => t.id)).toEqual([correct]);
      const used = [...p.timers, ...p.racers].map((t) => sizeOf(t.id));
      expect(new Set(used).size).toBe(5);
      goals.add(p.goal);
      positions.add(ids.indexOf(correct));
      if (p.goal === "one") ranksForOne.add(p.timers.filter((t) => sizeOf(t.id) < sizeOf(correct)).length);
    }
    expect(goals.size).toBe(3);
    expect(positions.size).toBe(3);
    // the middle-sized timer is not always the answer
    expect(ranksForOne.size).toBeGreaterThan(1);
  });

  it("shows every string in English and French and checks its own answer", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = activity.toPresentation!(q, lang);
          // only values are checked for untranslated keys: `ui` rightly has keys named `hint.1` and `reason.<tag>`
          expect(JSON.stringify(shown.presentation)).not.toMatch(/undefined|§|:"(q|dr|hint|reason)\./);
          expect(activity.validateAnswer(q, shown.correctAnswer).correct).toBe(true);
        }
        expect(activity.validateAnswer(q, "not-an-answer").correct).toBe(false);
      }
    }
  });
});
