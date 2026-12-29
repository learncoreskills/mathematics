import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Load = { crates: number[]; balloon?: number };
type Payload = { left: Load; right: Load; starred: "left" | "right"; stock: number[]; once: boolean; most: number };
type Question = ReturnType<typeof activity.generateQuestion>;

const weigh = (l: Load): number => l.crates.reduce((a, b) => a + b, 0) - (l.balloon ?? 0);
const read = (q: Question) => {
  const p = q["payload"] as Payload;
  const mine = p[p.starred];
  const other = p[p.starred === "left" ? "right" : "left"];
  return { p, mine, other, gap: weigh(other) - weigh(mine) };
};

/** The fewest dock crates that make `n` (0 when they cannot). */
function fewest(n: number, stock: number[], once: boolean): number {
  const best = [0, ...Array.from({ length: n }, () => Infinity)];
  for (const c of stock) {
    if (once) for (let v = n; v >= c; v--) best[v] = Math.min(best[v]!, best[v - c]! + 1);
    else for (let v = c; v <= n; v++) best[v] = Math.min(best[v]!, best[v - c]! + 1);
  }
  return best[n] === Infinity ? 0 : best[n]!;
}

const rounds = (tier: number) => Array.from({ length: 300 }, (_, i) => activity.generateQuestion(tier, i + 1));

describe("balance-the-scale", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "balance-the-scale" }).failures).toEqual([]);
  });

  it("asks for exactly the weight that balances the two sides, and it can be built", () => {
    for (const tier of [1, 2, 3]) {
      for (const q of rounds(tier)) {
        const { p, mine, other, gap } = read(q);
        expect(q.correctId).toBe(String(gap));
        expect(gap).toBeGreaterThan(0);
        const n = fewest(gap, p.stock, p.once);
        expect(n).toBeGreaterThan(0);
        expect(n).toBeLessThanOrEqual(p.most);
        // no crate can be copied across, and the other side's total stays within 20
        for (const c of mine.crates) expect(other.crates).not.toContain(c);
        expect(weigh(other)).toBeLessThanOrEqual(20);
        expect(activity.validateAnswer(q, String(gap)).correct).toBe(true);
        expect(activity.validateAnswer(q, String(weigh(other))).correct).toBe(false);
      }
    }
  });

  it("gets harder by tier: two sums to 10, then teens, then three crates or a balloon on either side", () => {
    for (const q of rounds(1)) {
      const { mine, other } = read(q);
      expect([mine.crates.length, other.crates.length]).toEqual([1, 2]);
      expect(weigh(other)).toBeLessThanOrEqual(10);
    }
    for (const q of rounds(2)) expect(weigh(read(q).other)).toBeGreaterThanOrEqual(11);
    const cases = new Set<string>();
    for (const q of rounds(3)) {
      const { mine, other } = read(q);
      cases.add(mine.balloon !== undefined ? "awayHere" : other.balloon !== undefined ? "awayThere" : `crates${other.crates.length}`);
    }
    expect([...cases].sort()).toEqual(["awayHere", "awayThere", "crates3"]);
  });

  it("puts the gap on both pans and varies the answer", () => {
    for (const tier of [1, 2, 3]) {
      const all = rounds(tier).map(read);
      expect(new Set(all.map((r) => r.p.starred)).size).toBe(2);
      expect(new Set(all.map((r) => r.gap)).size).toBeGreaterThanOrEqual(6);
    }
  });

  it("names a reason for every wrong weight, in English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (const q of rounds(tier).slice(0, 40)) {
        const tags = q["misconception"] as Record<string, string>;
        const ids = q["optionIds"] as string[];
        expect(Object.keys(tags).sort()).toEqual(ids.filter((id) => id !== q.correctId).sort());
        for (const tag of Object.values(tags)) {
          expect(activity.strings.en[`reason.${tag}`]).toBeTruthy();
          expect(activity.strings.fr[`reason.${tag}`]).toBeTruthy();
        }
        for (const lang of ["en", "fr"] as const) {
          expect(JSON.stringify(activity.toPresentation!(q, lang))).not.toMatch(/undefined|§|NaN/);
        }
      }
    }
  });
});
