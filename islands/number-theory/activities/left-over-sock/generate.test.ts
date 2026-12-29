import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { SOCK_ANSWERS, type SockLoad } from "../../../../shared/world-games/lonelysock.js";
import activity from "./index";

const RANGES: Record<number, [number, number]> = { 1: [2, 7], 2: [4, 9], 3: [3, 10] };
const loadsOf = (tier: number, seed: number) => (activity.generateQuestion(tier, seed)["payload"] as { loads: SockLoad[] }).loads;
const truthOf = (loads: SockLoad[]) => loads.map((l) => (l.n % 2 === 0 ? "e" : "o")).join("");

describe("left-over-sock", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "left-over-sock" }).failures).toEqual([]);
  });

  it("accepts only the real pairs-or-alone pattern, and names each slip", () => {
    for (const tier of [1, 2, 3]) {
      const [lo, hi] = RANGES[tier]!;
      const sizes = new Set<number>();
      const answers = new Set<string>();
      for (let seed = 1; seed <= 600; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const loads = loadsOf(tier, seed);
        const truth = truthOf(loads);
        answers.add(truth);
        expect(new Set(loads.map((l) => l.n)).size).toBe(3);
        for (const load of loads) {
          sizes.add(load.n);
          expect(load.n).toBeGreaterThanOrEqual(lo);
          expect(load.n).toBeLessThanOrEqual(hi);
          expect(new Set(load.spots).size).toBe(load.n);
        }
        for (const answer of SOCK_ANSWERS) expect(activity.validateAnswer(q, answer).correct).toBe(answer === truth);
      }
      expect(sizes.size).toBe(hi - lo + 1);
      expect(answers.size).toBe(8);
    }
  });

  it("makes every load position sometimes even and sometimes odd, in every tier", () => {
    for (const tier of [1, 2, 3]) {
      const truths = Array.from({ length: 200 }, (_, s) => truthOf(loadsOf(tier, s + 1)));
      for (const position of [0, 1, 2]) {
        const even = truths.filter((t) => t[position] === "e").length;
        expect(even).toBeGreaterThan(60);
        expect(even).toBeLessThan(140);
      }
      // Two or three even loads happen too, not only two odd ones.
      expect(new Set(truths.map((t) => [...t].filter((c) => c === "e").length))).toEqual(new Set([0, 1, 2, 3]));
    }
  });

  it("gives the number-only tier its own sets, never one from a picture tier", () => {
    const setsOf = (tier: number) => new Set(Array.from({ length: 1500 }, (_, s) => loadsOf(tier, s + 1).map((l) => l.n).sort((a, b) => a - b).join()));
    const seen = new Set([...setsOf(1), ...setsOf(2)]);
    expect([...setsOf(3)].filter((set) => seen.has(set))).toEqual([]);
  });

  it("tags a missed lonely sock, an invented one, and both", () => {
    const q = activity.generateQuestion(1, 1);
    const truth = truthOf(loadsOf(1, 1));
    const tags = q["misconception"] as Record<string, string>;
    const swap = (c: string) => (c === "e" ? "o" : "e");
    expect(tags[truth.replaceAll("o", "e")]).toBe("missed-lonely");
    expect(tags[truth.replaceAll("e", "o")]).toBe("saw-lonely");
    expect(tags[[...truth].map(swap).join("")]).toBe("mixed-both");
  });

  it("speaks English and French, with no missing words", () => {
    for (const tier of [1, 2, 3]) {
      for (const lang of ["en", "fr"] as const) {
        const shown = JSON.stringify(activity.toPresentation!(activity.generateQuestion(tier, 5), lang).presentation);
        expect(shown).not.toMatch(/undefined|NaN|§/);
      }
    }
  });
});
