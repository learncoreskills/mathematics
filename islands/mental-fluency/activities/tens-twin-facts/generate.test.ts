import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

const holds = (x: number, sign: string, y: number, z: number): boolean => (sign === "+" ? x + y === z : x - y === z);

describe("tens-twin-facts", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "tens-twin-facts" }).failures).toEqual([]);
  });

  it("derives a true tens fact from a fact to 10, at every tier", () => {
    for (const tier of [1, 2, 3]) {
      const signs = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { presentation, correctAnswer } = activity.toPresentation!(q, "en");
        const scene = presentation.scene as unknown as { sign: string; fact: number[]; tens: number[] };
        signs.add(scene.sign);
        const answer = String(correctAnswer);
        const values = answer.split("|").map(Number);
        const last = values[values.length - 1]!;
        const full: number[] = tier === 1 ? values : scene.tens.map((n) => n || last);
        const [x, y, z] = full as [number, number, number];
        expect(holds(x, scene.sign, y, z)).toBe(true);
        for (const n of full) {
          expect(n % 10).toBe(0);
          expect(n).toBeGreaterThan(0);
          expect(n).toBeLessThanOrEqual(100);
        }
        if (tier === 1) expect(full).toEqual(scene.fact.map((n) => n * 10));
        // The child's little fact is the tens sentence in ones.
        if (tier === 3) expect(values.slice(0, 3)).toEqual(full.map((n) => n / 10));
        expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
        const tags = q["misconception"] as Record<string, string>;
        expect(Object.keys(tags).length).toBeGreaterThanOrEqual(2);
        for (const id of Object.keys(tags)) expect(activity.validateAnswer(q, id).correct).toBe(false);
      }
      expect([...signs].sort()).toEqual(["+", "−"]);
    }
  });

  it("keeps the tens fact in the same order as the little fact shown, in English and French", () => {
    for (const lang of ["en", "fr"] as const) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(2, seed);
        const { presentation, correctAnswer } = activity.toPresentation!(q, lang);
        const scene = presentation.scene as unknown as { sign: string; fact: number[]; tens: number[] };
        const [x, y, z] = scene.fact;
        expect(presentation.kind === "choice" ? presentation.prompt : "").toContain(`${x} ${scene.sign} ${y} = ${z}`);
        const full = scene.tens.map((n) => n || Number(correctAnswer));
        expect(full).toEqual(scene.fact.map((n) => n * 10));
      }
    }
  });

  it("speaks French with no missing words", () => {
    for (const tier of [1, 2, 3]) {
      const fr = activity.toPresentation!(activity.generateQuestion(tier, 3), "fr").presentation;
      expect(JSON.stringify(fr)).not.toMatch(/undefined|§|q\.tt|ui\.title/);
    }
  });
});
