import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Money {
  kind: "coin" | "note";
  value: number;
}
interface Tray {
  id: string;
  money: Money[];
}

const SHELVES: Record<number, number[]> = { 1: [2, 5, 10], 2: [5, 10, 20], 3: [2, 5, 10, 20] };
const TRAYS: Record<number, number> = { 1: 4, 2: 5, 3: 6 };
const worth = (tray: Tray): number => tray.money.reduce((sum, m) => sum + m.value, 0);

function roll(tier: number, seed: number) {
  const q = activity.generateQuestion(tier, seed);
  const payload = q["payload"] as { items: Tray[]; shelves: number[] };
  return { q, ...payload };
}

describe("coin-value-sort", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "coin-value-sort" }).failures).toEqual([]);
  });

  it("puts every tray on the shelf of its total, and every shelf is used", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 100; seed++) {
        const { q, items, shelves } = roll(tier, seed);
        expect(shelves).toEqual(SHELVES[tier]);
        expect(items).toHaveLength(TRAYS[tier]!);
        expect(q.correctId).toBe(items.map((t) => `${t.id}=s${worth(t)}`).join(","));
        expect(new Set(items.map(worth))).toEqual(new Set(shelves));
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
      }
    }
  });

  it("needs adding: handfuls outnumber single pieces and counting pieces fails", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 100; seed++) {
        const { items } = roll(tier, seed);
        const handfuls = items.filter((t) => t.money.length > 1);
        expect(handfuls.length).toBeGreaterThan(items.length / 2);
        expect(items.length - handfuls.length).toBeGreaterThanOrEqual(1);
        expect(handfuls.filter((t) => t.money.length !== worth(t)).length).toBeGreaterThanOrEqual(2);
        const notes = items.some((t) => t.money.some((m) => m.kind === "note"));
        expect(notes).toBe(tier > 1);
      }
    }
  });

  it("swaps five 1-coins for a 5, and rolls varied trays", () => {
    const seen = new Set<string>();
    let fiveOnes = false;
    for (let seed = 1; seed <= 100; seed++) {
      const { items } = roll(1, seed);
      seen.add(JSON.stringify(items));
      fiveOnes ||= items.some((t) => t.money.length === 5 && t.money.every((m) => m.value === 1));
    }
    expect(fiveOnes).toBe(true);
    expect(seen.size).toBeGreaterThan(60);
  });

  it("names the slip of a misplaced tray in both languages", () => {
    const { q, items, shelves } = roll(2, 3);
    const first = items[0]!;
    const wrongShelf = shelves.find((s) => s !== worth(first))!;
    const wrong = q.correctId!.replace(`${first.id}=s${worth(first)}`, `${first.id}=s${wrongShelf}`);
    expect(activity.validateAnswer(q, wrong).correct).toBe(false);
    expect((q["misconception"] as Record<string, string>)[wrong]).toBeDefined();
    for (const lang of ["en", "fr"] as const) {
      expect(JSON.stringify(activity.toPresentation!(q, lang).presentation)).not.toContain("undefined");
    }
  });
});
