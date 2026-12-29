import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Payload {
  layout: "loose" | "frame";
  numbers: number[];
  ponds: { n: number; spots: number[] }[];
}

const TIERS = [1, 2, 3];
const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, p: q["payload"] as Payload };
};

describe("preschool-numeral-twins", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-numeral-twins" }).failures).toEqual([]);
  });

  it("joins every number to the pond with that many fish, and leaves exactly one card alone", () => {
    for (const tier of TIERS) {
      for (const seed of SEEDS) {
        const { q, p } = roll(tier, seed);
        const fish = p.ponds.map((x) => x.n);
        const twins = p.numbers.filter((n) => fish.includes(n)).sort((a, b) => a - b);
        expect(q.correctId).toBe(twins.map((n) => `${String(n)}-${String(n)}`).join("+"));
        expect(twins).toHaveLength(tier === 1 ? 3 : 4);
        expect(p.numbers.length + fish.length).toBe(2 * twins.length + 1);
        expect(new Set(p.numbers).size).toBe(p.numbers.length);
        expect(new Set(fish).size).toBe(fish.length);
        expect([...p.numbers, ...fish].every((n) => n >= 0 && n <= [6, 12, 20][tier - 1]!)).toBe(true);
        if (p.layout === "loose") for (const pond of p.ponds) expect(new Set(pond.spots).size).toBe(pond.n);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        for (const id of q["optionIds"] as string[]) expect(activity.validateAnswer(q, id).correct).toBe(id === q.correctId);
      }
    }
  });

  it("covers zero, the teens, twenty and both kinds of spare card", () => {
    const seen = new Set<number>();
    const spares = new Set<string>();
    for (const tier of TIERS) {
      for (const seed of SEEDS) {
        const { q, p } = roll(tier, seed);
        for (const n of p.numbers) seen.add(n);
        spares.add(`${String(tier)}:${String(q["promptKey"])}`);
      }
    }
    for (const n of [0, 1, 5, 10, 11, 15, 20]) expect(seen.has(n)).toBe(true);
    expect(spares.size).toBe(6);
  });

  it("speaks English and French with a hint and a reason", () => {
    for (const tier of TIERS) {
      for (let seed = 1; seed <= 12; seed++) {
        const { q } = roll(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = activity.toPresentation!(q, lang).presentation;
          const text = JSON.stringify(shown);
          expect(text).not.toContain("undefined");
          expect(text).not.toContain("§");
          const ui = (shown as unknown as { scene: { ui: Record<string, string> } }).scene.ui;
          const slips = new Set(Object.values(q["misconception"] as Record<string, string>));
          expect(slips.size).toBeGreaterThan(0);
          for (const key of ["hint.1", "hint.2", "hint.3", ...[...slips].map((tag) => `reason.${tag}`)]) expect(ui[key], key).toBeTruthy();
        }
      }
    }
  });
});
