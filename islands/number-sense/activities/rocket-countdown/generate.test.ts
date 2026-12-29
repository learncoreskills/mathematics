import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Scene = { start: number; lit: number; checkAt: number; top: number; maxTaps: number };

const roll = (tier: number, seed: number, lang: "en" | "fr" = "en") => {
  const q = activity.generateQuestion(tier, seed);
  const shown = activity.toPresentation!(q, lang);
  return { q, shown, scene: shown.presentation.scene as unknown as Scene };
};

const RANGE: Record<number, [number, number]> = { 1: [3, 6], 2: [7, 10], 3: [11, 20] };

describe("rocket-countdown", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "rocket-countdown" }).failures).toEqual([]);
  });

  it("needs both the number the rocket is on and a launch at zero", () => {
    for (const tier of [1, 2, 3]) {
      const starts = new Set<number>();
      for (let seed = 1; seed <= 300; seed++) {
        const { q, scene } = roll(tier, seed);
        const { start, checkAt, lit, top, maxTaps } = scene;
        starts.add(start);
        const right = start - checkAt;
        const ok = (answer: string) => activity.validateAnswer(q, answer).correct;
        expect(ok(`${right}>${start}`)).toBe(true);
        expect(ok(`${right}>${start - 1}`)).toBe(false);
        expect(ok(`${right}>${start + 1}`)).toBe(false);
        expect(ok(`${right + 1}>stop`)).toBe(false);
        expect(ok(String(start))).toBe(false);
        // asked in the dark, before zero, and the answer is on the pad
        expect(checkAt).toBeGreaterThan(lit);
        expect(right).toBeGreaterThanOrEqual(1);
        expect(right).toBeLessThanOrEqual(top);
        expect(start + 1).toBeLessThan(maxTaps);
      }
      const [lo, hi] = RANGE[tier]!;
      expect([...starts].sort((a, b) => a - b)).toEqual(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i));
    }
  });

  it("starts the first two samples from different numbers", () => {
    for (const tier of [1, 2, 3]) expect(roll(tier, 1).scene.start).not.toBe(roll(tier, 2).scene.start);
  });

  it("names the start number and the launch, in English and French, at every tier", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 30; seed++) {
        const { shown: en, scene } = roll(tier, seed, "en");
        const fr = roll(tier, seed, "fr").shown;
        const prompt = (p: typeof en.presentation) => (p.kind === "choice" ? p.prompt : "");
        expect(prompt(en.presentation)).toContain(`The rocket says ${scene.start}.`);
        expect(prompt(fr.presentation)).toContain(`La fusée affiche ${scene.start}.`);
        expect(JSON.stringify([en.presentation, fr.presentation])).not.toMatch(/undefined|NaN|§|\{n\}|q\.rocket|"rocket\./);
      }
    }
  });
});
