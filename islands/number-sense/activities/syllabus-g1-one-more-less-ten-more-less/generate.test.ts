import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

const ID = "syllabus-g1-one-more-less-ten-more-less";

type Lang = "en" | "fr";
// The scene is the same open data the app draws; the test reads it the way the child sees it.
type Scene = { type: string; game?: string; mode?: string; from?: number; to?: number; columns?: number; start?: number; steps?: number[]; expr?: string; ui: Record<string, string> };

function show(tier: number, seed: number, lang: Lang = "en") {
  const q = activity.generateQuestion(tier, seed);
  const r = activity.toPresentation!(q, lang);
  if (r.presentation.kind !== "choice") throw new Error("expected a choice question");
  return { q, r, p: r.presentation, scene: r.presentation.scene as unknown as Scene };
}

/** Where the frog lands, read from the English prompt: "The frog is on 47. Hop to 10 more, then to 1 less." */
function landing(prompt: string): { start: number; land: number; hops: number } {
  const start = Number(/\d+/.exec(prompt)![0]);
  const ops = [...prompt.matchAll(/(\d+) (more|less)/g)];
  const land = ops.reduce((at, m) => at + (m[2] === "more" ? 1 : -1) * Number(m[1]), start);
  return { start, land, hops: ops.length };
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

  it("tiers 1 and 2 put the frog on a hundred chart: hop sideways for 1, a row for 10", () => {
    for (const tier of [1, 2]) {
      for (let seed = 1; seed <= 60; seed++) {
        const { q, scene, p } = show(tier, seed);
        expect(scene).toMatchObject({ type: "number-chart", mode: "slide", from: 1, to: 100, columns: 10, steps: [1, 10] });
        const { start, land, hops } = landing(p.prompt);
        expect(start).toBe(scene.start);
        expect(hops).toBe(1);
        expect(p.prompt).toMatch(tier === 1 ? /\b1 (more|less)/ : /\b10 (more|less)/);
        expect(land).toBeGreaterThanOrEqual(1);
        expect(land).toBeLessThanOrEqual(100);
        expect(q["correctId"]).toBe(String(land));
      }
    }
  });

  it("tier 1 crosses the end of a row (39 -> 40, 40 -> 39) for 1 more and 1 less", () => {
    let across = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const { q, scene } = show(1, seed);
      if (Math.floor((scene.start! - 1) / 10) !== Math.floor((Number(q["correctId"]) - 1) / 10)) across++;
    }
    expect(across).toBeGreaterThan(5);
  });

  it("tier 3 makes a two-step hop on the chart, then types the landing number with no chart", () => {
    const kinds = new Set<string>();
    let typedTwoStep = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const { q, scene, p } = show(3, seed);
      const { land, hops } = landing(p.prompt);
      expect(q["correctId"]).toBe(String(land));
      expect(land).toBeGreaterThanOrEqual(1);
      expect(land).toBeLessThanOrEqual(100);
      if (scene.type === "number-chart") {
        kinds.add("chart");
        expect(hops).toBe(2);
        expect(scene).toMatchObject({ mode: "slide", steps: [1, 10] });
      } else {
        kinds.add("typed");
        expect(scene).toMatchObject({ type: "world-game", game: "keypad" });
        expect(p.prompt).toMatch(/Type where it lands/);
        if (hops === 2) typedTwoStep++;
        // typed answers are judged by value
        expect(activity.validateAnswer(q, String(land)).correct).toBe(true);
        expect(activity.validateAnswer(q, String(land + 1)).correct).toBe(false);
      }
    }
    expect([...kinds].sort()).toEqual(["chart", "typed"]);
    expect(typedTwoStep).toBeGreaterThan(3);
  });

  it("answers a typed miss with a gentle Look again that names the row rule", () => {
    const wrongs = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const { scene } = show(3, seed);
      if (scene.type !== "world-game") continue;
      expect(scene.ui["wrong"]).toMatch(/^Look again\./);
      expect(show(3, seed, "fr").scene.ui["wrong"]).toMatch(/^Regarde encore\./);
      wrongs.add(scene.ui["wrong"]!);
    }
    expect(wrongs).toContain("Look again. Up a row means 10 less. The ones digit stays the same.");
    expect(wrongs).toContain("Look again. Down a row means 10 more. The ones digit stays the same.");
  });
});
