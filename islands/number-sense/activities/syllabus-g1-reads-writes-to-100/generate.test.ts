import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { numberWords } from "../../../../shared/world-games/text";
import activity from "./index";

const ID = "syllabus-g1-reads-writes-to-100";

type Lang = "en" | "fr";
// The scene is the same open data the app draws; the test reads it the way the child sees it.
type Picture = { kind: string; ticks?: { label: string }[]; marker?: number; t?: number; o?: number; h?: number };
type Scene = { game: string; expr: string; picture?: Picture; ui: Record<string, string> };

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
        expect(activity.validateAnswer(q, String(Number(r.correctAnswer) + 1)).correct).toBe(false);
        expect(JSON.stringify(activity.generateQuestion(tier, seed))).toBe(JSON.stringify(q));
      }
    }
  });

  it("draws a digit-pad world-game scene, never a plain text list", () => {
    for (const tier of [1, 2, 3]) {
      expect(show(tier, 3).p.scene).toMatchObject({ type: "world-game", game: "keypad" });
    }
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
      for (let seed = 1; seed <= 20; seed++) {
        const en = show(tier, seed, "en").p.prompt;
        const fr = show(tier, seed, "fr").p.prompt;
        expect(fr).not.toBe(en);
        expect(fr).not.toMatch(/undefined|\{\w+\}/);
      }
    }
  });

  it("tier 1 reads the rocket's number off a 0-100 number line", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const { q, scene } = show(1, seed);
      const pic = scene.picture!;
      expect(pic.kind).toBe("line");
      expect(pic.ticks).toHaveLength(11);
      const start = Number(pic.ticks![0]!.label);
      expect(Number(pic.ticks![10]!.label)).toBe(start + 10);
      expect(start % 10).toBe(0);
      expect(q["correctId"]).toBe(String(start + pic.marker!));
    }
  });

  it("tier 2 writes a number from its word or from blocks", () => {
    const kinds = new Set<string>();
    for (let seed = 1; seed <= 80; seed++) {
      const { q, scene } = show(2, seed);
      const n = Number(q["correctId"]);
      if (scene.picture === undefined) {
        kinds.add("word");
        expect(scene.expr).toBe(numberWords(n, "en"));
      } else {
        kinds.add("blocks");
        expect(scene.picture.kind).toBe("blocks");
        expect(scene.picture.t! * 10 + scene.picture.o!).toBe(n);
      }
    }
    expect([...kinds].sort()).toEqual(["blocks", "word"]);
  });

  it("tier 3 writes from blocks with no line, including 10 tens = 100 and numbers with a zero", () => {
    let hundred = 0;
    let zeros = 0;
    const wrongs = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const { q, scene } = show(3, seed);
      const pic = scene.picture!;
      expect(pic.kind).toBe("blocks");
      const n = pic.t! * 10 + pic.o!;
      expect(q["correctId"]).toBe(String(n));
      if (n === 100) {
        hundred++;
        expect(pic.t).toBe(10);
      }
      if (n % 10 === 0 && n < 100) zeros++;
      wrongs.add(scene.ui["wrong"]!);
    }
    expect(hundred).toBeGreaterThan(5);
    expect(zeros).toBeGreaterThan(10);
    expect(wrongs).toContain("Look again. 4 tens and 0 ones. We still write the 0!");
  });
});
