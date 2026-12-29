import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { checkOutcome } from "../../../../shared/world-games/defineGame";
import activity from "./index";

interface Beach {
  mode: string;
  shells: number[];
  asked: number[];
}

const PAIRS: Record<number, number> = { 1: 3, 2: 4, 3: 3, 4: 3 };
const LONELY: Record<number, number[]> = { 1: [0], 2: [1], 3: [1, 2], 4: [2, 3] };

/** Pops pairs that make 10 until none is left: what remains has no partner. */
function play(shells: number[]): { pairs: string[]; lonely: number[] } {
  const rest = [...shells].sort((a, b) => a - b);
  const pairs: string[] = [];
  const lonely: number[] = [];
  while (rest.length > 0) {
    const a = rest.shift()!;
    const at = rest.indexOf(10 - a);
    if (at < 0) lonely.push(a);
    else pairs.push(`${String(a)}+${String(rest.splice(at, 1)[0])}`);
  }
  return { pairs, lonely };
}

describe("ten-pairs-match", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "ten-pairs-match" }).failures).toEqual([]);
  });

  it("accepts exactly the pairs that make 10 and the true partners, on every beach", () => {
    for (const tier of [1, 2, 3, 4]) {
      const lonelyCounts = new Set<number>();
      const values = new Set<number>();
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { shells, asked } = q["payload"] as Beach;
        const { pairs, lonely } = play(shells);
        shells.forEach((n) => values.add(n));
        lonelyCounts.add(lonely.length);
        expect(pairs.length).toBe(PAIRS[tier]);
        expect(asked.length).toBe(tier < 3 ? 0 : tier === 3 ? 1 : lonely.length);
        for (const n of asked) expect(lonely).toContain(n);
        const right = [...pairs, ...asked.map((n) => `${String(n)}>${String(10 - n)}`)].join(" ");
        expect(q.correctId).toBe(right);
        expect(checkOutcome(q, right)).toEqual({ correct: true });
        shells.forEach((a, i) =>
          shells.slice(i + 1).forEach((b) => {
            if (a + b === 10) return;
            const out = checkOutcome(q, `${String(Math.min(a, b))}&${String(Math.max(a, b))}`);
            expect(out).toEqual({ correct: false, misconception: a + b < 10 ? "under" : "over" });
          }),
        );
        if (tier >= 3) expect(checkOutcome(q, "early")).toEqual({ correct: false, misconception: "early" });
        for (const n of asked) {
          for (let g = 0; g <= 10; g++) {
            if (n + g !== 10) expect(checkOutcome(q, `n${String(n)}:${String(g)}`).misconception).toBeDefined();
          }
        }
      }
      expect([...lonelyCounts].sort()).toEqual(LONELY[tier]);
      expect([...values].sort((a, b) => a - b)).toEqual(Array.from({ length: tier === 1 ? 9 : 11 }, (_, i) => i + (tier === 1 ? 1 : 0)));
    }
  });

  it("speaks English and French and rolls new beaches for new seeds", () => {
    for (const tier of [1, 2, 3, 4]) {
      const shown = new Set<string>();
      for (let seed = 1; seed <= 20; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const text = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(text).not.toMatch(/undefined|§|sp\.|q\.shellpop/);
          if (lang === "en") shown.add(text);
        }
      }
      expect(shown.size).toBeGreaterThan(1);
    }
  });
});
