import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { checkOutcome } from "../../../../shared/world-games/defineGame.js";
import { reasonForAnswer } from "../../../../shared/world-games/feedback.js";
import activity from "./index";

type Lang = "en" | "fr";
const SEEDS = 150;
const TIERS = [1, 2, 3];
const MODES = ["open", "pile", "closed"];

interface Rolled {
  a: number;
  b: number;
  mode: string;
  plates: number[];
  correctId: string;
  ids: string[];
  tags: Record<string, string>;
  q: ReturnType<typeof activity.generateQuestion>;
}

function roll(tier: number, seed: number): Rolled {
  const q = activity.generateQuestion(tier, seed);
  const payload = q["payload"] as { a: number; b: number; mode: string; plates: number[] };
  return {
    a: payload.a,
    b: payload.b,
    mode: payload.mode,
    plates: payload.plates,
    correctId: q.correctId ?? "",
    ids: q["optionIds"] as string[],
    tags: (q["misconception"] as Record<string, string> | undefined) ?? {},
    q,
  };
}

describe("teen-train", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "teen-train" }).failures).toEqual([]);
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

  it("the answer is a + b, always over ten (11 to 18), and only that plate is right", () => {
    for (const tier of TIERS) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const r = roll(tier, seed);
        const where = `${String(tier)}/${String(seed)}`;
        expect(r.a, where).toBeLessThan(10);
        expect(r.a + r.b, where).toBeGreaterThanOrEqual(11);
        expect(r.a + r.b, where).toBeLessThanOrEqual(18);
        // the front carriage cannot take all of b: the rest is left over, so the ten really has to be bridged
        expect(r.b, where).toBeGreaterThan(10 - r.a);
        expect(r.correctId, where).toBe(String(r.a + r.b));
        expect(r.ids.filter((id) => checkOutcome(r.q, id).correct), where).toEqual([r.correctId]);
        // the engine may reorder the options; the plates on the train hold the same five numbers
        expect(r.plates.map(String).sort(), where).toEqual([...r.ids].sort());
      }
    }
  });

  it("offers five different plates, four of them wrong and each naming its slip, at least two of them teens", () => {
    for (const tier of TIERS) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const r = roll(tier, seed);
        const where = `${String(tier)}/${String(seed)}`;
        expect(r.ids, where).toHaveLength(5);
        expect(new Set(r.ids).size, where).toBe(5);
        const wrong = r.ids.filter((id) => id !== r.correctId);
        for (const id of wrong) {
          expect(r.tags[id], `${where} ${id}`).toBeDefined();
          expect(checkOutcome(r.q, id).correct).toBe(false);
        }
        expect(r.tags[r.correctId]).toBeUndefined();
        expect(wrong.filter((id) => Number(id) > 10).length, where).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it("the usual slips are wrong: stopping at ten, adding the whole back carriage, the rest alone, the start alone", () => {
    for (const tier of TIERS) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const r = roll(tier, seed);
        const sum = r.a + r.b;
        for (const [value, tag] of [
          [10, "ten"],
          [10 + r.b, "whole"],
          [r.b - (10 - r.a), "rest"],
          [r.a, "first"],
        ] as [number, string][]) {
          if (r.ids.includes(String(value))) expect(checkOutcome(r.q, String(value)), `${String(tier)}/${String(seed)} ${tag}`).toEqual({ correct: false, misconception: tag });
        }
        // the first or last plate, a constant plate, or the biggest number is not a way to the answer
        expect(checkOutcome(r.q, String(r.b)).correct).toBe(false);
        expect(checkOutcome(r.q, String(sum + 1)).correct).toBe(false);
      }
    }
  });

  it("tiers climb: ten-frame, then a heap, then a shut wagon, with a wider range each time", () => {
    const gaps = new Set<number>();
    const rests = new Set<number>();
    for (const tier of TIERS) {
      const as = new Set<number>();
      let bMax = 0;
      for (let seed = 1; seed <= SEEDS; seed++) {
        const r = roll(tier, seed);
        expect(r.mode).toBe(MODES[tier - 1]);
        as.add(r.a);
        bMax = Math.max(bMax, r.b);
        if (tier === 3) {
          gaps.add(10 - r.a);
          rests.add(r.a + r.b - 10);
        }
      }
      if (tier === 1) {
        expect([...as].sort()).toEqual([8, 9]);
        expect(bMax).toBe(5);
      }
      if (tier === 2) {
        expect([...as].sort()).toEqual([6, 7, 8, 9]);
        expect(bMax).toBe(7);
      }
      if (tier === 3) {
        expect([...as].sort()).toEqual([5, 6, 7, 8, 9]);
        expect(bMax).toBe(9);
      }
    }
    expect([...gaps].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(rests.size).toBeGreaterThanOrEqual(7);
  });

  it("does not let a constant, first or last plate be the answer, and rolls many different sums", () => {
    for (const tier of TIERS) {
      const slots = new Set<number>();
      const sums = new Set<number>();
      const answers = new Set<string>();
      for (let seed = 1; seed <= SEEDS; seed++) {
        const r = roll(tier, seed);
        slots.add(r.ids.indexOf(r.correctId));
        sums.add(r.a + r.b);
        answers.add(r.correctId);
      }
      expect(slots.size, `tier ${String(tier)} slots`).toBe(5);
      expect(sums.size, `tier ${String(tier)} sums`).toBeGreaterThanOrEqual(tier === 1 ? 4 : 6);
      expect(answers.size).toBeGreaterThan(3);
    }
  });

  it("the first two seeds of a tier differ", () => {
    for (const tier of TIERS) {
      const same = [1, 2, 3, 4, 5, 6].filter((s) => {
        const x = roll(tier, s);
        const y = roll(tier, s + 1);
        return x.a === y.a && x.b === y.b;
      });
      expect(same.length).toBeLessThan(6);
    }
  });

  it("speaks English and French, with a reason for each slip and a hint ladder", () => {
    const shown = new Set<string>();
    for (const tier of TIERS) {
      for (let seed = 1; seed <= 40; seed++) {
        const r = roll(tier, seed);
        for (const lang of ["en", "fr"] as Lang[]) {
          const { presentation } = activity.toPresentation!(r.q, lang);
          const text = JSON.stringify(presentation);
          expect(text).not.toContain("undefined");
          expect(text).not.toMatch(/§|\{[a-z]\}/);
          const ui = (presentation as unknown as { scene: { ui: Record<string, string> } }).scene.ui;
          expect(ui["hint.1"]).toBeTruthy();
          expect(ui["hint.3"]).toBeTruthy();
          for (const id of r.ids.filter((x) => x !== r.correctId)) expect(reasonForAnswer(ui, id), `${lang} ${id}`).toBeTruthy();
          if (lang === "en") shown.add(text);
        }
      }
    }
    expect(shown.size).toBeGreaterThan(10);
  });
});
