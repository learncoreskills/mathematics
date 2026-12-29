import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Thing = { id: string; size: number; weight: number };
type Payload = { things: Thing[]; need: [string, string]; choices: { id: string }[] };

describe("balance-play", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "balance-play" }).failures).toEqual([]);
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

  it("answers by the hidden weights, every answer happens, and size gives nothing away", () => {
    for (const tier of [1, 2, 3]) {
      const seen = new Set<string>();
      let biggerIsLighter = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { things, need, choices } = q["payload"] as Payload;
        const [a, b] = need.map((id) => things.find((t) => t.id === id)!) as [Thing, Thing];
        const diff = Math.sign(a.weight - b.weight);
        const prompt = String(q["promptKey"]);
        let truth: string;
        if (prompt === "scale.finish") truth = diff > 0 ? "heavier" : diff < 0 ? "lighter" : "same";
        else truth = diff === 0 ? "same" : (diff > 0) === prompt.startsWith("scale.heavier") ? a.id : b.id;
        // The question mentions "the same weight" exactly when that button is offered (the sentence has its own).
        if (tier < 3) expect(prompt.endsWith("OrSame")).toBe(choices.some((c) => c.id === "same"));
        expect(q.correctId).toBe(truth);
        expect(choices.map((c) => c.id)).toContain(truth);
        seen.add(tier === 3 || truth === "same" ? truth : prompt);
        if (diff !== 0 && (a.size - b.size) * diff < 0) biggerIsLighter++;
        expect(things).toHaveLength(tier === 3 ? 3 : 2);
        if (tier === 1) expect(a.size).toBe(b.size);
        else expect(a.size).not.toBe(b.size);
      }
      const expected = tier === 1 ? ["scale.heavier", "scale.lighter"] : tier === 2 ? ["same", "scale.heavierOrSame", "scale.lighterOrSame"] : ["heavier", "lighter", "same"];
      expect([...seen].sort()).toEqual(expected);
      if (tier > 1) expect(biggerIsLighter).toBeGreaterThan(80);
    }
  });

  it("speaks English and French with no missing words", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toMatch(/undefined|§|\{[aAb]\}|scale\./);
        }
      }
    }
  });
});
