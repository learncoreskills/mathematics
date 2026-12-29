import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { ASK, BLANK, judgeCroc,judgeRow, mouthFor, type CrocAnswer, type CrocRow, type Mouth } from "../../../../shared/world-games/crocmouth.js";
import activity from "./index";

const roll = (tier: number, seed: number, lang: "en" | "fr" = "en") => {
  const q = activity.generateQuestion(tier, seed);
  const shown = activity.toPresentation!(q, lang);
  return { q, shown, rows: (shown.presentation.scene as unknown as { rows: CrocRow[] }).rows };
};

const MOUTHS: Mouth[] = ["left", "shut", "right"];

/** Every way a child can finish one row. */
const tries = (row: CrocRow): CrocAnswer[] =>
  row.cards.length === 0 ? MOUTHS.map((m) => ({ mouths: [m], card: null })) : row.cards.map((card) => ({ mouths: row.mouths.map(() => null), card }));

const solve = (row: CrocRow): CrocAnswer => tries(row).find((a) => judgeRow(row, a) === "right")!;

describe("preschool-bigger-smaller-same", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-bigger-smaller-same" }).failures).toEqual([]);
  });

  it("asks only about numerals to 10, and only comparing finishes every row", () => {
    for (const tier of [1, 2, 3, 4]) {
      const numbers = new Set<number>();
      let shut = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const { q, rows } = roll(tier, seed);
        expect(rows).toHaveLength([3, 3, 3, 2][tier - 1]!);
        for (const row of rows) {
          for (const n of [...row.slots, ...row.cards]) {
            if (n === BLANK) continue;
            expect(n).toBeGreaterThanOrEqual(0);
            expect(n).toBeLessThanOrEqual(10);
            numbers.add(n);
          }
          expect(new Set(row.cards).size).toBe(row.cards.length);
          const good = tries(row).filter((a) => judgeRow(row, a) === "right");
          // a mouth has one right position; a missing number may have two cards that fit, and both count
          if (row.cards.length === 0) expect(good).toHaveLength(1);
          else expect(good.length).toBeGreaterThanOrEqual(1);
          expect(good.length).toBeLessThan(tries(row).length);
          if (row.mouths[0] === "shut" || (row.cards.length === 0 && row.slots[0] === row.slots[1])) shut++;
        }
        expect(judgeCroc(rows, rows.map(solve))).toBe("right");
        // one mouth, the largest card or the smallest card everywhere never finishes the board
        for (const mouth of MOUTHS) {
          if (rows.every((r) => r.cards.length === 0)) expect(judgeCroc(rows, rows.map(() => ({ mouths: [mouth], card: null })))).not.toBe("right");
        }
        if (tier >= 3) {
          for (const choose of [Math.max, Math.min]) {
            const answers = rows.map((r) => ({ mouths: r.mouths.map(() => null), card: choose(...r.cards) }));
            expect(judgeCroc(rows, answers)).not.toBe("right");
          }
        }
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        expect(activity.validateAnswer(q, "empty").correct).toBe(false);
      }
      expect(numbers.size).toBe(11);
      if (tier < 4) expect(shut).toBeGreaterThan(60);
    }
  });

  it("turns the mouth toward the bigger numeral and names each slip", () => {
    expect(mouthFor(3, 8)).toBe("right");
    expect(mouthFor(8, 3)).toBe("left");
    expect(mouthFor(5, 5)).toBe("shut");
    const turn = (a: number, b: number, mouth: Mouth) => judgeRow({ slots: [a, b], mouths: [ASK], cards: [] },{ mouths: [mouth], card: null });
    expect(turn(3, 8, "left")).toBe("wrongway");
    expect(turn(3, 8, "shut")).toBe("shut");
    expect(turn(4, 4, "left")).toBe("notsame");
    const fed = (mouth: Mouth, card: number) => judgeRow({ slots: [5, BLANK],mouths: [mouth], cards: [4, 5, 6] }, { mouths: [null], card });
    expect(fed("right", 4)).toBe("feed");
    expect(fed("right", 5)).toBe("feedequal");
    expect(fed("shut", 6)).toBe("feedsame");
    const chain: CrocRow = { slots: [3, BLANK, 6], mouths: ["right", "right"], cards: [2, 3, 4, 6] };
    expect(judgeRow(chain, { mouths: [null, null], card: 6 })).toBe("between");
    expect(judgeRow(chain, { mouths: [null, null], card: 4 })).toBe("right");
    expect(judgeCroc([chain], [{ mouths: [null, null], card: null }])).toBe("empty");
  });

  it("speaks English and French with no missing words", () => {
    for (const tier of [1, 2, 3, 4]) {
      for (let seed = 1; seed <= 20; seed++) {
        const shown = JSON.stringify([roll(tier, seed, "en").shown.presentation, roll(tier, seed, "fr").shown.presentation]);
        expect(shown).not.toMatch(/undefined|NaN|\bnull\b|§|q\.crocmouth|"crocmouth\./);
      }
    }
  });
});
