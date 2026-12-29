import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

const ID = "syllabus-g1-compares-two-digit-numbers";

type Lang = "en" | "fr";
// The scene is the same open data the app draws; the test reads it the way the child sees it.
type Scene = { game: string; options?: { id: string; label: string }[]; picture?: { text?: string }; a?: { label: string }; b?: { label: string }; ask?: string; ui: Record<string, string> };

function show(tier: number, seed: number, lang: Lang = "en") {
  const q = activity.generateQuestion(tier, seed);
  const r = activity.toPresentation!(q, lang);
  if (r.presentation.kind !== "choice") throw new Error("expected a choice question");
  return { q, r, p: r.presentation, scene: r.presentation.scene as unknown as Scene };
}

describe(ID, () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: ID }).failures).toEqual([]);
  });

  it("offers three tiers", () => {
    expect(activity.manifest.tiers).toEqual([1, 2, 3]);
  });

  it("rolls at least 12 distinct questions per tier", () => {
    for (const tier of [1, 2, 3]) {
      const shown = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) shown.add(JSON.stringify(show(tier, seed).p));
      expect(shown.size, `tier ${String(tier)}`).toBeGreaterThanOrEqual(12);
    }
  });

  it("accepts its own correct answer, refuses a wrong one, and is deterministic", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 25; seed++) {
        const { q, r } = show(tier, seed);
        expect(activity.validateAnswer(q, r.correctAnswer).correct).toBe(true);
        expect(activity.validateAnswer(q, "not-an-answer").correct).toBe(false);
        expect(JSON.stringify(activity.generateQuestion(tier, seed))).toBe(JSON.stringify(q));
      }
    }
  });

  it("draws a world-game scene, never a plain text list", () => {
    for (const tier of [1, 2, 3]) expect(show(tier, 3).p.scene).toMatchObject({ type: "world-game" });
  });

  it("answers wrong with a gentle Look again, never a bare Not quite, in English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        expect(show(tier, seed, "en").scene.ui["wrong"]).toMatch(/^Look again\./);
        expect(show(tier, seed, "fr").scene.ui["wrong"]).toMatch(/^Regarde encore\./);
        expect(show(tier, seed, "en").scene.ui["right"]).not.toBe("Right!");
      }
    }
  });

  it("speaks French without leaking English or placeholders", () => {
    for (const tier of [1, 2, 3]) {
      const en = show(tier, 5, "en").p.prompt;
      const fr = show(tier, 5, "fr").p.prompt;
      expect(fr).not.toBe(en);
      expect(fr).not.toMatch(/undefined|\{\w+\}/);
    }
  });

  it("tiers 1-2 key the crocodile sign (or the bigger card) to the numbers shown", () => {
    for (const tier of [1, 2]) {
      let signs = 0;
      for (let seed = 1; seed <= 60; seed++) {
        const { q, scene } = show(tier, seed);
        if (scene.game === "pick") {
          const m = /^(\d+)\s+\S+\s+(\d+)$/.exec(scene.picture!.text!.trim());
          expect(m, scene.picture!.text).not.toBeNull();
          const [a, b] = [Number(m![1]), Number(m![2])];
          expect(q["correctId"]).toBe(a < b ? "<" : a > b ? ">" : "=");
          signs++;
        } else {
          expect(scene.game).toBe("duel");
          const [a, b] = [Number(scene.a!.label), Number(scene.b!.label)];
          const win = a === b ? "eq" : (scene.ask === "bigger" ? a > b : a < b) ? "a" : "b";
          expect(q["correctId"]).toBe(win);
        }
      }
      if (tier === 2) expect(signs).toBe(60);
    }
  });

  it("tier 3 shows three numbers that share a tens digit and asks for the biggest or smallest", () => {
    let sawSmallest = false;
    for (let seed = 1; seed <= 80; seed++) {
      const { q, scene, p } = show(3, seed);
      expect(scene.game).toBe("pick");
      const nums = scene.options!.map((o) => Number(o.label));
      expect(nums).toHaveLength(3);
      expect(new Set(nums).size).toBe(3);
      const tens = nums.map((n) => Math.floor(n / 10));
      expect(tens.some((t, i) => tens.indexOf(t) !== i), "two share a tens digit").toBe(true);
      const smallest = /smallest/.test(p.prompt);
      sawSmallest ||= smallest;
      expect(Number(q["correctId"])).toBe(smallest ? Math.min(...nums) : Math.max(...nums));
    }
    expect(sawSmallest).toBe(true);
  });

  it("says tens first when the tens differ", () => {
    let seen = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const { scene } = show(2, seed);
      const m = /(\d+) tens beats (\d+) tens/.exec(scene.ui["wrong"]!);
      if (m) {
        seen++;
        expect(Number(m[1])).toBeGreaterThan(Number(m[2]));
      }
    }
    expect(seen).toBeGreaterThan(5);
  });
});
