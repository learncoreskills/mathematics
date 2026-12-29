import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { chantId, hopSlip } from "../../../../shared/world-games/hopchant";
import activity from "./index";

type Payload = { mode: "tap" | "name" | "infer"; step: number; start: number; hops: number; choices: number[][] };

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, p: q["payload"] as Payload };
};

describe("skip-count-hops", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "skip-count-hops" }).failures).toEqual([]);
  });

  it("shows 5s, 2s and tens up to 100 in the first two rounds of the tiers", () => {
    expect([1, 2].map((seed) => roll(1, seed).p.step)).toEqual([5, 10]);
    expect([1, 2].map((seed) => roll(2, seed).p.step)).toEqual([5, 2]);
    expect([1, 2].map((seed) => roll(3, seed).p.step)).toEqual([2, 10]);
    const { p } = roll(1, 2);
    expect([p.start, p.hops]).toEqual([0, 10]);
  });

  it("wants the whole chant of equal hops, with every tens round ending on 100 and 2s and 5s as short starts", () => {
    for (const [tier, mode, steps] of [[1, "tap", [2, 5, 10]], [2, "name", [2, 5]], [3, "infer", [2, 5, 10]]] as const) {
      const seenSteps = new Set<number>();
      for (let seed = 1; seed <= 300; seed++) {
        const { q, p } = roll(tier, seed);
        expect(p.mode).toBe(mode);
        const chant = Array.from({ length: p.hops }, (_, i) => p.start + (i + 1) * p.step);
        expect(p.start % p.step).toBe(0);
        expect(q.correctId).toBe(chantId(chant));
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        for (const id of q["optionIds"] as string[]) if (id !== q.correctId) expect(activity.validateAnswer(q, id).correct).toBe(false);
        seenSteps.add(p.step);
        const end = chant.at(-1)!;
        if (p.step === 10) expect(end).toBe(100);
        else expect(end).toBeLessThanOrEqual(p.step === 5 ? 50 : 20);
        // The last tier shows two chant numbers above 0 before the first hop, in the data and in the prompt.
        const given = (q["payload"] as { given: number[] }).given;
        expect(given).toEqual(mode === "infer" ? [p.start - p.step, p.start] : [p.start]);
        if (mode === "infer") {
          expect(given[0]).toBeGreaterThanOrEqual(p.step);
          for (const lang of ["en", "fr"] as const) {
            const { presentation } = activity.toPresentation!(q, lang);
            if (presentation.kind === "choice") expect(presentation.prompt).toContain(given.join(", "));
          }
        }
      }
      expect([...seenSteps].sort((a, b) => a - b)).toEqual(steps);
    }
  });

  it("offers the right number once among wrong ones, never always smallest, middle or largest", () => {
    for (const tier of [2, 3]) {
      const ranks = new Map<number, Set<number>>();
      for (let seed = 1; seed <= 300; seed++) {
        const { p } = roll(tier, seed);
        p.choices.forEach((three, i) => {
          const from = p.start + i * p.step;
          expect(new Set(three).size).toBe(3);
          expect(three.filter((n) => hopSlip(from, n, p.step) === undefined)).toEqual([from + p.step]);
          const seen = ranks.get(p.step) ?? new Set<number>();
          ranks.set(p.step, seen.add([...three].sort((a, b) => a - b).indexOf(from + p.step)));
        });
      }
      for (const [step, seen] of ranks) expect(seen.size, `tier ${String(tier)} step ${String(step)}`).toBeGreaterThanOrEqual(2);
    }
  });

  it("names the hop mistake", () => {
    expect(hopSlip(10, 11, 5)).toBe("one");
    expect(hopSlip(10, 14, 5)).toBe("off");
    expect(hopSlip(10, 16, 5)).toBe("off");
    expect(hopSlip(10, 20, 5)).toBe("two");
    expect(hopSlip(10, 13, 5)).toBe("uneven");
    expect(hopSlip(10, 5, 5)).toBe("back");
    expect(hopSlip(10, 15, 5)).toBeUndefined();
  });

  it("fills every sentence in English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 60; seed++) {
        const { q } = roll(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const { presentation } = activity.toPresentation!(q, lang);
          expect(JSON.stringify(presentation)).not.toMatch(/undefined|NaN|⟦|§|\{[a-z]+\}|hc\.|hint\.[a-z]+\.[0-9]"/);
        }
      }
    }
  });
});
