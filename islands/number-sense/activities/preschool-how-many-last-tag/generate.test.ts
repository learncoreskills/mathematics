import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("preschool-how-many-last-tag", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-how-many-last-tag" }).failures).toEqual([]);
  });

  it("accepts its own correct answer and refuses a wrong one", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 12; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { correctAnswer } = activity.toPresentation!(q, "en");
        expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
        expect(activity.validateAnswer(q, "not-an-answer").correct).toBe(false);
      }
    }
  });

  it("keys the last number said for the kind asked, with no shortcut", () => {
    for (const tier of [1, 2, 3]) {
      const answers = new Set<string>();
      let biggestTag = 0;
      let lastCounted = 0;
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { groups, ask, rack, keep } = q["payload"] as { groups: { order: number[] }[]; ask: number; rack: number[]; keep: boolean };
        const n = groups[ask]!.order.length;
        expect(q.correctId).toBe(String(n));
        expect(rack).toContain(n);
        expect(keep).toBe(tier === 1);
        expect(groups.length).toBe(tier === 3 ? 2 : 1);
        for (const g of groups) expect([...g.order].sort((a, b) => a - b)).toEqual(g.order.map((_, i) => i));
        if (groups.length === 2) expect(groups[0]!.order.length).not.toBe(groups[1]!.order.length);
        answers.add(q.correctId!);
        if (n === rack.at(-1)) biggestTag++;
        if (ask === groups.length - 1) lastCounted++;
      }
      expect(answers.size).toBeGreaterThanOrEqual(tier === 1 ? 5 : 7);
      expect(biggestTag).toBeLessThan(60);
      if (tier === 3) expect(lastCounted).toBeLessThan(140);
    }
  });

  it("names the kind asked in the prompt, hints and reasons, in both languages", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const { presentation } = activity.toPresentation!(q, lang);
          const text = JSON.stringify(presentation);
          expect(text).not.toMatch(/undefined|\{kind\}|§/);
          const ui = (presentation as unknown as { scene: { ui: Record<string, string> } }).scene.ui;
          expect(ui["hint.3"]).toBeDefined();
          expect(Object.keys(JSON.parse(ui["reasonFor"]!) as object).length).toBe(q["optionIds"] === undefined ? 0 : (q["optionIds"] as string[]).length - 1);
        }
      }
    }
  });

  it("speaks English and French and rolls new numbers for new seeds", () => {
    const shown = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const q = activity.generateQuestion(1, seed);
      const { presentation } = activity.toPresentation!(q, "en");
      shown.add(JSON.stringify(presentation));
      const fr = activity.toPresentation!(q, "fr").presentation;
      expect(JSON.stringify(fr)).not.toContain("undefined");
    }
    expect(shown.size).toBeGreaterThan(1);
  });
});
