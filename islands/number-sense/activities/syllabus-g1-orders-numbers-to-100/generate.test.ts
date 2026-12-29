import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

const ID = "syllabus-g1-orders-numbers-to-100";

type Lang = "en" | "fr";
// The scene is the same open data the app draws; the test reads it the way the child sees it.
type Scene = {
  game: string;
  dir?: "asc" | "desc";
  items?: { id: string; label: string }[];
  options?: { id: string; label: string }[];
  picture?: { kind: string; text?: string };
  skin: { vehicle: string };
  ui: Record<string, string>;
};

function show(tier: number, seed: number, lang: Lang = "en") {
  const q = activity.generateQuestion(tier, seed);
  const r = activity.toPresentation!(q, lang);
  if (r.presentation.kind !== "choice") throw new Error("expected a choice question");
  return { q, r, p: r.presentation, scene: r.presentation.scene as unknown as Scene };
}

const reversed = (n: number): number => Number(String(n).padStart(2, "0").split("").reverse().join(""));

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

  it("puts the cards on a train: 3 cards to 20, 4 cards to 99, then 5 cards biggest to smallest", () => {
    const want = { 1: { cards: 3, max: 20 }, 2: { cards: 4, max: 99 }, 3: { cards: 5, max: 100 } } as const;
    for (const tier of [1, 2, 3] as const) {
      let trains = 0;
      for (let seed = 1; seed <= 60; seed++) {
        const { q, scene } = show(tier, seed);
        if (scene.game !== "order") continue;
        trains++;
        expect(scene.skin.vehicle).toBe("🚂");
        const nums = scene.items!.map((i) => Number(i.label));
        expect(nums).toHaveLength(want[tier].cards);
        expect(new Set(nums).size).toBe(nums.length);
        for (const n of nums) {
          expect(n).toBeGreaterThanOrEqual(1);
          expect(n).toBeLessThanOrEqual(want[tier].max);
        }
        const sorted = [...nums].sort((a, b) => (scene.dir === "asc" ? a - b : b - a));
        expect(q["correctId"]).toBe(sorted.map(String).join(","));
        if (tier === 3) expect(scene.dir).toBe("desc");
      }
      expect(trains, `tier ${String(tier)} trains`).toBeGreaterThan(20);
    }
  });

  it("asks Which is smaller, 38 or 83? about a close or digit-swapped pair on the train", () => {
    let swapped = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const { scene } = show(3, seed);
      if (scene.game !== "order") continue;
      const m = /^Look again\. Which is smaller, (\d+) or (\d+)\?$/.exec(scene.ui["wrong"]!);
      expect(m, scene.ui["wrong"]).not.toBeNull();
      const nums = scene.items!.map((i) => Number(i.label));
      expect(nums).toContain(Number(m![1]));
      expect(nums).toContain(Number(m![2]));
      if (reversed(Number(m![1])) === Number(m![2])) swapped++;
    }
    expect(swapped).toBeGreaterThan(10);
  });

  it("fills a missing slot in tiers 2 and 3 with the one number that fits in order", () => {
    for (const tier of [2, 3]) {
      let gaps = 0;
      for (let seed = 1; seed <= 80; seed++) {
        const { q, scene } = show(tier, seed);
        if (scene.game !== "pick") continue;
        gaps++;
        const row = scene.picture!.text!.split(", ");
        expect(row).toHaveLength(tier === 2 ? 3 : 5);
        const at = row.indexOf("?");
        expect(at).toBeGreaterThan(0);
        expect(at).toBeLessThan(row.length - 1);
        const others = row.filter((x) => x !== "?").map(Number);
        expect(others).toEqual([...others].sort((a, b) => a - b));
        const fit = scene.options!.filter((o) => Number(o.label) > Number(row[at - 1]) && Number(o.label) < Number(row[at + 1]));
        expect(fit).toHaveLength(1);
        expect(q["correctId"]).toBe(fit[0]!.id);
        expect(scene.ui["wrong"]).toContain(`bigger than ${row[at - 1]!} and smaller than ${row[at + 1]!}`);
      }
      expect(gaps, `tier ${String(tier)} gaps`).toBeGreaterThan(5);
    }
  });
});
