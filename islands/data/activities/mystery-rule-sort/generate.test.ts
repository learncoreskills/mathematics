import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { HOOP_VALUES, fitsSign, judgeHoops, traitsOfTier } from "../../../../shared/world-games/mysteryhoops";
import activity from "./index";

type HoopBalloon = Parameters<typeof fitsSign>[0];

interface Payload {
  shownA: HoopBalloon[];
  shownB: HoopBalloon[];
  fresh: HoopBalloon[];
  signs: { id: string }[];
  rule: string;
}

const roll = (tier: number, seed: number): Payload => activity.generateQuestion(tier, seed)["payload"] as Payload;
const sorted = (p: Payload): Record<string, "a" | "b"> => Object.fromEntries(p.fresh.map((b) => [b.id, fitsSign(b, p.rule) ? "a" : "b"]));

describe("mystery-rule-sort", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "mystery-rule-sort" }).failures).toEqual([]);
  });

  it("has exactly one rule that explains the hoops, at every tier", () => {
    for (const tier of [1, 2, 3]) {
      const traits = traitsOfTier(tier);
      const ruled = new Set<string>();
      const counts = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const p = roll(tier, seed);
        const [trait] = p.rule.split(":") as [string];
        ruled.add(trait);
        expect(p.shownA.every((b) => fitsSign(b, p.rule))).toBe(true);
        expect(p.shownB.some((b) => fitsSign(b, p.rule))).toBe(false);
        expect(p.signs.filter((s) => s.id === p.rule)).toHaveLength(1);
        for (const t of traits) {
          for (const value of HOOP_VALUES[t]) {
            const sign = `${t}:${value}`;
            // big / small and spotted / plain say the same split backwards
            if (sign === p.rule || (t === trait && HOOP_VALUES[t].length === 2)) continue;
            const a = p.shownA.filter((b) => fitsSign(b, sign)).length;
            const b = p.shownB.filter((x) => fitsSign(x, sign)).length;
            expect(a === p.shownA.length && b === 0, `${tier}/${seed} ${sign}`).toBe(false);
            expect(a === 0 && b === p.shownB.length, `${tier}/${seed} ${sign}`).toBe(false);
          }
        }
        const every = [...p.shownA, ...p.shownB, ...p.fresh];
        expect(new Set(every.map((b) => b.name)).size).toBe(every.length);
        const inside = p.fresh.filter((b) => fitsSign(b, p.rule)).length;
        counts.add(inside);
        expect(inside).toBeGreaterThan(0);
        expect(inside).toBeLessThan(p.fresh.length);
        // tiers 2 and 3 plant false clues that all of hoop A shares
        const clues = p.signs.filter((s) => s.id !== p.rule && p.shownA.every((b) => fitsSign(b, s.id)));
        if (tier === 1) expect(clues).toHaveLength(0);
        else expect(clues.length).toBeGreaterThanOrEqual(tier - 1);
      }
      expect([...ruled].sort()).toEqual([...traits].sort());
      expect(counts.size).toBeGreaterThan(1);
    }
  });

  it("accepts only the right sorting with the right sign, and names each slip", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = roll(tier, seed);
        const good = sorted(p);
        const bad = { ...good, [p.fresh[0]!.id]: good[p.fresh[0]!.id] === "a" ? ("b" as const) : ("a" as const) };
        const judge = (placed: Record<string, "a" | "b">, sign: string): string => judgeHoops(p.rule, p.shownA, p.fresh, placed, sign);
        expect(judge(good, p.rule)).toBe("right");
        expect(judge(bad, p.rule)).toBe("place");
        for (const { id } of p.signs.filter((s) => s.id !== p.rule)) {
          const clue = p.shownA.every((b) => fitsSign(b, id));
          expect(judge(good, id)).toBe(clue ? "halfway" : "sign");
          expect(judge(bad, id)).toBe(clue ? "halfway" : "both");
        }
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        expect(activity.validateAnswer(q, "sign").correct).toBe(false);
      }
    }
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          expect(JSON.stringify(activity.toPresentation!(q, lang).presentation)).not.toMatch(/§|undefined/);
        }
      }
    }
  });
});
