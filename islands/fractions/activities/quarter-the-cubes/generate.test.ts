import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { PART_LEVELS, thirdsAndQuartersInTurn, type BuildPartPayload } from "../../../../shared/fractopia-games/buildPart.js";
import activity from "./index";

/** Shares the pile one cube at a time between `d` parts, then takes `n` of them, as a child would. */
function tower(total: number, n: number, d: number): number {
  const parts = Array.from({ length: d }, () => 0);
  for (let i = 0; i < total; i++) parts[i % d]!++;
  expect(new Set(parts).size).toBe(1);
  return parts.slice(0, n).reduce((a, b) => a + b, 0);
}

describe("quarter-the-cubes", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "quarter-the-cubes" }).failures).toEqual([]);
  });

  it("is right only for a tower holding the ordered part of the pile", () => {
    for (const tier of [1, 2, 3] as const) {
      const { help, cases } = PART_LEVELS[tier];
      const seen = new Set<string>();
      for (let seed = 1; seed <= 400; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = q["payload"] as BuildPartPayload;
        seen.add(`${p.n}/${p.d} of ${p.total}`);
        expect(p.help).toBe(help);
        expect(new Set(p.spots).size).toBe(p.total);
        const right = String(tower(p.total, p.n, p.d));
        expect(q.correctId).toBe(right);
        for (const id of q["optionIds"] as string[]) expect(activity.validateAnswer(q, id).correct).toBe(id === right);
      }
      expect(seen.size).toBe(cases.length);
    }
  });

  it("keeps the set small, with at least 2 cubes in every part", () => {
    for (const tier of [1, 2, 3] as const) {
      for (const c of PART_LEVELS[tier].cases) {
        expect(c.total).toBeLessThanOrEqual(16);
        expect(c.total / c.d).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it("never asks a plates-tier order again in the loose-heap tier", () => {
    const orders = (tier: 2 | 3) => PART_LEVELS[tier].cases.map((c) => `${c.n}/${c.d} of ${c.total}`);
    expect(orders(3).filter((order) => orders(2).includes(order))).toEqual([]);
  });

  it("makes thirds and quarters take turns in a session", () => {
    for (const tier of [1, 2, 3] as const) {
      const unique = thirdsAndQuartersInTurn();
      let last = { d: 0, key: "" };
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { d } = q["payload"] as BuildPartPayload;
        const next = { d, key: unique(q) };
        // The same kind of part as the question before gets its key, so the session rejects it.
        expect(next.key === last.key).toBe(next.d === last.d);
        last = next;
      }
    }
  });

  it("asks unit and non-unit thirds and quarters", () => {
    const fractions = (tier: 1 | 2 | 3) => [...new Set(PART_LEVELS[tier].cases.map((c) => `${c.n}/${c.d}`))].sort();
    expect(fractions(1)).toEqual(["1/3", "1/4"]);
    expect(fractions(2)).toEqual(["1/3", "1/4", "2/3", "3/4"]);
    expect(fractions(3)).toEqual(["1/3", "1/4", "2/3", "3/4"]);
  });

  it("gives a reason for every wrong tower and words in both languages", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const tags = q["misconception"] as Record<string, string>;
        expect(Object.keys(tags)).toHaveLength(q.optionIds!.length - 1);
        for (const lang of ["en", "fr"] as const) {
          const { presentation } = activity.toPresentation!(q, lang);
          expect(JSON.stringify(presentation)).not.toMatch(/undefined|NaN|\{n\}|\{d\}|\{total\}|hint\.2\./);
          if (presentation.kind !== "choice") throw new Error("expected a choice question");
          const { ui } = presentation.scene as unknown as { ui: Record<string, string> };
          for (const tag of new Set(Object.values(tags))) expect(ui[`reason.${tag}`], `${lang} ${tag}`).toBeTruthy();
          for (const step of [1, 2, 3]) expect(ui[`hint.${step}`], `${lang} ${step}`).toBeTruthy();
        }
      }
    }
  });
});
