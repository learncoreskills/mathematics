import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

const ID = "syllabus-g1-number-words-to-20";

type Lang = "en" | "fr";
// The scene is the same open data the app draws; the test reads it the way the child sees it.
type Scene = {
  game: string;
  items?: { id: string; label: string }[];
  bins?: { id: string; label: string }[];
  options?: { id: string; label: string }[];
  picture?: { kind: string; text?: string };
  ui: Record<string, string>;
};

function show(tier: number, seed: number, lang: Lang = "en") {
  const q = activity.generateQuestion(tier, seed);
  const r = activity.toPresentation!(q, lang);
  if (r.presentation.kind !== "choice") throw new Error("expected a choice question");
  return { q, r, p: r.presentation, scene: r.presentation.scene as unknown as Scene };
}

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];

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
      for (let seed = 1; seed <= 20; seed++) {
        const en = show(tier, seed, "en").p.prompt;
        const fr = show(tier, seed, "fr").p.prompt;
        expect(fr).not.toBe(en);
        expect(fr).not.toMatch(/undefined|\{\w+\}/);
      }
    }
  });

  it("tiers 1-2 drop each word card on the stepping stone with its number (0-10, then 11-20)", () => {
    for (const tier of [1, 2]) {
      for (let seed = 1; seed <= 40; seed++) {
        const { q, scene } = show(tier, seed);
        expect(scene.game).toBe("sort");
        expect(scene.items).toHaveLength(3);
        expect(scene.bins).toHaveLength(3);
        const range = tier === 1 ? [0, 10] : [11, 20];
        for (const pair of (q["correctId"] as string).split(",")) {
          const [card, stone] = pair.split("=") as [string, string];
          const n = Number(stone.slice(1));
          expect(n).toBeGreaterThanOrEqual(range[0]!);
          expect(n).toBeLessThanOrEqual(range[1]!);
          expect(scene.items!.find((i) => i.id === card)!.label).toBe(WORDS[n]);
          expect(scene.bins!.find((b) => b.id === stone)!.label).toBe(String(n));
        }
      }
    }
  });

  it("tier 3 fills a missing word in a counting row and tells teen from ty", () => {
    let teenVsTy = 0;
    let rows = 0;
    for (let seed = 1; seed <= 120; seed++) {
      const { q, scene } = show(3, seed);
      expect(scene.game).toBe("pick");
      const labels = scene.options!.map((o) => o.label);
      const right = scene.options!.find((o) => o.id === q["correctId"])!.label;
      expect(labels).toContain(right);
      expect(new Set(labels).size).toBe(labels.length);
      const row = /^(\w+), \?, (\w+)$/.exec(scene.picture!.text ?? "");
      if (row) {
        rows++;
        const n = WORDS.indexOf(right);
        expect(WORDS[n - 1]).toBe(row[1]);
        expect(WORDS[n + 1]).toBe(row[2]);
      }
      if (labels.some((l) => l.endsWith("teen")) && labels.some((l) => l.endsWith("ty"))) {
        teenVsTy++;
        if (right.endsWith("teen")) expect(scene.ui["wrong"]).toMatch(/ends with teen, so it is \d+\./);
      }
    }
    expect(rows).toBeGreaterThan(10);
    expect(teenVsTy).toBeGreaterThan(10);
  });

  it("says Thir-TEEN ends with teen, so it is 13", () => {
    const wrongs = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) wrongs.add(show(3, seed).scene.ui["wrong"]!);
    expect(wrongs).toContain("Look again. Thir-TEEN ends with teen, so it is 13.");
  });
});
