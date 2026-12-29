import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { checkOutcome } from "../../../../shared/world-games/defineGame.js";
import activity from "./index";

type Lang = "en" | "fr";
const SEEDS = 150;

interface Rolled {
  a: number;
  b: number;
  gold: boolean;
  blank: boolean;
  correctId: string;
  ids: string[];
  tags: Record<string, string>;
  q: ReturnType<typeof activity.generateQuestion>;
}

function roll(tier: number, seed: number): Rolled {
  const q = activity.generateQuestion(tier, seed);
  const payload = q["payload"] as { a: number; b: number; gold: boolean; blank: boolean };
  return {
    a: payload.a,
    b: payload.b,
    gold: payload.gold,
    blank: payload.blank,
    correctId: q.correctId ?? "",
    ids: q["optionIds"] as string[],
    tags: (q["misconception"] as Record<string, string> | undefined) ?? {},
    q,
  };
}

describe("bridge-to-twenty", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "bridge-to-twenty" }).failures).toEqual([]);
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

  it("the right answer is: hop to ten, then hop the rest, landing on a + b (over 10, at most 18)", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const r = roll(tier, seed);
        const sum = r.a + r.b;
        expect(sum, `${String(tier)}/${String(seed)}`).toBeGreaterThanOrEqual(11);
        expect(sum).toBeLessThanOrEqual(18);
        expect(r.a).toBeLessThan(10);
        expect(r.correctId).toBe(`10>${String(sum)}`);
        expect(r.ids.filter((id) => checkOutcome(r.q, id).correct)).toEqual([r.correctId]);
      }
    }
  });

  it("one big hop onto the total, stopping on ten, or skipping ten is wrong, and every wrong option names its slip", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const r = roll(tier, seed);
        const sum = r.a + r.b;
        expect(checkOutcome(r.q, String(sum))).toEqual({ correct: false, misconception: "straight" });
        expect(checkOutcome(r.q, "10")).toEqual({ correct: false, misconception: "stopTen" });
        expect(checkOutcome(r.q, `${String(sum)}>${String(sum + 1)}`)).toEqual({ correct: false, misconception: "past" });
        expect(checkOutcome(r.q, `${String(r.a + 1)}>${String(sum)}`).correct).toBe(r.a === 9);
        expect(checkOutcome(r.q, `10>${String(sum + 1)}`).misconception).toBeDefined();
        expect(checkOutcome(r.q, `10>${String(10 + r.b)}`).correct).toBe(false);
        expect(new Set(r.ids).size).toBe(r.ids.length);
        for (const id of r.ids) if (id !== r.correctId) expect(r.tags[id], `${id}`).toBeDefined();
        expect(r.tags[r.correctId]).toBeUndefined();
      }
    }
  });

  it("starts on 8 or 9 with up to 5 stones in tier 1, and on 6 to 9 with up to 9 stones after that", () => {
    const gaps = new Set<number>();
    const rests = new Set<number>();
    for (let seed = 1; seed <= SEEDS; seed++) {
      const r = roll(1, seed);
      expect([8, 9]).toContain(r.a);
      expect(r.b).toBeLessThanOrEqual(5);
      expect(r.gold).toBe(true);
      expect(r.blank).toBe(false);
    }
    for (const tier of [2, 3]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const r = roll(tier, seed);
        expect(r.a).toBeGreaterThanOrEqual(6);
        expect(r.b).toBeLessThanOrEqual(9);
        expect(r.gold).toBe(false);
        expect(r.blank).toBe(tier === 3);
        gaps.add(10 - r.a);
        rests.add(r.a + r.b - 10);
      }
    }
    expect([...gaps].sort()).toEqual([1, 2, 3, 4]);
    expect(rests.size).toBeGreaterThanOrEqual(7);
  });

  it("does not let a constant, first or last option be the answer, and rolls many different sums", () => {
    const slots = new Set<number>();
    const sums = new Set<number>();
    for (let seed = 1; seed <= SEEDS; seed++) {
      const r = roll(2, seed);
      slots.add(r.ids.indexOf(r.correctId));
      sums.add(r.a + r.b);
    }
    expect(slots.size).toBeGreaterThan(20);
    expect(sums.size).toBeGreaterThanOrEqual(6);
  });

  it("speaks English and French, with a reason for each slip and a hint ladder", () => {
    const shown = new Set<string>();
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 40; seed++) {
        const r = roll(tier, seed);
        for (const lang of ["en", "fr"] as Lang[]) {
          const { presentation } = activity.toPresentation!(r.q, lang);
          const text = JSON.stringify(presentation);
          expect(text).not.toContain("undefined");
          expect(text).not.toMatch(/§|\{[ab]\}/);
          const ui = (presentation as unknown as { scene: { ui: Record<string, string> } }).scene.ui;
          expect(ui["hint.1"]).toBeTruthy();
          expect(ui["hint.3"]).toBeTruthy();
          const reasons = JSON.parse(ui["reasonFor"]!) as Record<string, string>;
          expect(reasons[`10>${String(r.a + r.b + 1)}`]).toBeTruthy();
          if (lang === "en") shown.add(text);
        }
      }
    }
    expect(shown.size).toBeGreaterThan(10);
  });
});
