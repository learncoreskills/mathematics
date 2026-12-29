import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

const ID = "syllabus-g1-estimates-up-to-50";

type Lang = "en" | "fr";
// The scene is the same open data the app draws; the test reads it the way the child sees it.
type Picture = { kind: string; count?: number; t?: number; o?: number };
type Scene = { game: string; ticks?: { id: string; label: string }[]; picture?: Picture; options?: { id: string; label: string }[]; ui: Record<string, string> };

function show(tier: number, seed: number, lang: Lang = "en") {
  const q = activity.generateQuestion(tier, seed);
  const r = activity.toPresentation!(q, lang);
  if (r.presentation.kind !== "choice") throw new Error("expected a choice question");
  return { q, r, p: r.presentation, scene: r.presentation.scene as unknown as Scene };
}

/** How many buttons the jar holds, read from its picture. */
const jar = (pic: Picture): number => (pic.kind === "blocks" ? pic.t! * 10 + pic.o! : pic.count!);
const nearestTen = (n: number): number => Math.round(n / 10) * 10;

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
        expect(show(tier, seed, "en").scene.ui["right"]).toMatch(/^Great guess! Close to \d+\.$/);
      }
    }
  });

  it("speaks French without leaking English or placeholders", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const en = show(tier, seed, "en").p.prompt;
        const fr = show(tier, seed, "fr").p.prompt;
        expect(fr).not.toBe(en);
        expect(fr).not.toMatch(/undefined|\{\w+\}/);
      }
    }
  });

  it("tiers 1-2 hop to the closest 10-wide band on a 0-50 line; tier 1 groups the jar in tens", () => {
    for (const tier of [1, 2]) {
      for (let seed = 1; seed <= 40; seed++) {
        const { q, scene } = show(tier, seed);
        expect(scene.game).toBe("hop");
        expect(scene.ticks!.map((t) => t.label)).toEqual(["0", "10", "20", "30", "40", "50"]);
        expect(scene.picture!.kind).toBe(tier === 1 ? "blocks" : "dots");
        const n = jar(scene.picture!);
        expect(n).toBeGreaterThanOrEqual(10);
        expect(n).toBeLessThanOrEqual(49);
        // never a jar that sits right between two bands
        expect([4, 5, 6]).not.toContain(n % 10);
        expect(q["correctId"]).toBe(String(nearestTen(n)));
      }
    }
  });

  it("tier 3 asks for the better of two guesses, then for a close-enough typed estimate", () => {
    const kinds = new Set<string>();
    for (let seed = 1; seed <= 80; seed++) {
      const { q, scene } = show(3, seed);
      const n = jar(scene.picture!);
      if (scene.game === "pick") {
        kinds.add("better");
        const guesses = scene.options!.map((o) => Number(o.label));
        expect(guesses).toHaveLength(2);
        const closer = guesses.reduce((x, y) => (Math.abs(x - n) <= Math.abs(y - n) ? x : y));
        expect(Math.abs(guesses[0]! - n)).not.toBe(Math.abs(guesses[1]! - n));
        expect(q["correctId"]).toBe(String(closer));
      } else {
        kinds.add("close-enough");
        expect(scene.game).toBe("keypad");
        // anything within 5 of the real number counts; 6 or more away does not
        for (const d of [-5, -3, 0, 4, 5]) expect(activity.validateAnswer(q, String(n + d)).correct, `${String(n)} ${String(d)}`).toBe(true);
        for (const d of [-9, -6, 6, 9]) expect(activity.validateAnswer(q, String(n + d)).correct, `${String(n)} ${String(d)}`).toBe(false);
      }
    }
    expect([...kinds].sort()).toEqual(["better", "close-enough"]);
  });

  it("names the band to look at when the guess is off", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const { scene } = show(2, seed);
      const n = jar(scene.picture!);
      expect(scene.ui["wrong"]).toContain(`about ${String(nearestTen(n))}`);
    }
  });
});
