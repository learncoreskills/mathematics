import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Payload = { plates: { want: number; start: number }[]; cap: number };

describe("grab-a-handful", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "grab-a-handful" }).failures).toEqual([]);
  });

  it("asks for exactly each card's number on its own plate", () => {
    for (const [tier, size, lo, hi] of [[1, 2, 1, 5], [2, 3, 2, 10], [3, 3, 3, 20]] as const) {
      const answers = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { plates, cap } = q["payload"] as Payload;
        const wants = plates.map((p) => p.want);
        expect(plates).toHaveLength(size);
        expect(new Set(wants).size).toBe(size);
        for (const p of plates) {
          expect(p.want).toBeGreaterThanOrEqual(lo);
          expect(p.want).toBeLessThanOrEqual(hi);
          expect(p.start).toBeLessThanOrEqual(cap);
        }
        expect(q.correctId).toBe(wants.join(","));
        expect(activity.validateAnswer(q, wants.join(",")).correct).toBe(true);
        // Doing nothing, or one acorn too many or too few, is never right.
        expect(activity.validateAnswer(q, plates.map((p) => p.start).join(",")).correct).toBe(false);
        for (const off of [-1, 1]) expect(activity.validateAnswer(q, wants.map((n, i) => (i === 0 ? n + off : n)).join(",")).correct).toBe(false);
        answers.add(q.correctId ?? "");
      }
      expect(answers.size).toBeGreaterThan(15);
    }
  });

  it("starts the top tier with one plate too full, one part full, one empty and one teen number", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const { plates } = activity.generateQuestion(3, seed)["payload"] as Payload;
      expect(plates.filter((p) => p.start > p.want)).toHaveLength(1);
      expect(plates.filter((p) => p.start > 0 && p.start < p.want)).toHaveLength(1);
      expect(plates.filter((p) => p.start === 0)).toHaveLength(1);
      expect(plates.filter((p) => p.want > 10)).toHaveLength(1);
    }
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      const q = activity.generateQuestion(tier, 1);
      for (const lang of ["en", "fr"] as const) {
        const text = JSON.stringify(activity.toPresentation!(q, lang).presentation);
        expect(text).not.toContain("undefined");
        expect(text).not.toContain("§");
      }
    }
  });
});
