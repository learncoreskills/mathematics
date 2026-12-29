import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { fitsCard, judgeRule, solveRule, type HungSign, type RuleGoal, type RuleKite, type RuleTrait } from "../../../../shared/world-games/ownrule";

import activity from "./index";

interface Round {
  kites: RuleKite[];
  cards: { id: string }[];
  goal: RuleGoal;
}

function round(tier: number, seed: number): Round {
  return activity.generateQuestion(tier, seed)["payload"] as Round;
}

const split = (kites: RuleKite[], card: string): Record<string, number> => Object.fromEntries(kites.map((k) => [k.id, fitsCard(k, card) ? 0 : 1]));
const signsFor = (card: string): [HungSign, HungSign] => [{ card, not: false }, { card, not: true }];

describe("syllabus-g1-sorts-objects-by-criterion", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g1-sorts-objects-by-criterion" }).failures).toEqual([]);
  });

  it("always has a right way, with at least two kites in each hoop whatever card is used", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 150; seed++) {
        const { kites, cards, goal } = round(tier, seed);
        const ids = cards.map((c) => c.id);
        const way = solveRule(kites, ids, goal);
        expect(judgeRule(kites, ids, goal, way.placed, way.signs)).toBe("right");
        expect(kites).toHaveLength(tier === 1 ? 4 : 6);
        expect(new Set(kites.map((k) => k.name)).size).toBe(kites.length);
        for (const card of ids) {
          const inside = kites.filter((k) => fitsCard(k, card)).length;
          expect(inside).toBeGreaterThanOrEqual(2);
          expect(kites.length - inside).toBeGreaterThanOrEqual(2);
        }
      }
    }
  });

  it("refuses mixed hoops, empty hoops and signs that do not say the rule", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const { kites, cards, goal } = round(1, seed);
      const ids = cards.map((c) => c.id);
      const [first, second] = ids.filter((c) => c.startsWith("colour:")) as [string, string];
      const placed = split(kites, first);
      const plain: [HungSign, HungSign] = [{ card: first, not: false }, { card: second, not: false }];
      expect(judgeRule(kites, ids, goal, placed, plain)).toBe("right");
      expect(judgeRule(kites, ids, goal, placed, [plain[1], plain[0]])).toBe("sign");
      const lopsided = Object.fromEntries(kites.map((k, i) => [k.id, i === 0 ? 0 : 1]));
      expect(judgeRule(kites, ids, goal, lopsided, plain)).toBe("mixed");
      expect(judgeRule(kites, ids, goal, Object.fromEntries(kites.map((k) => [k.id, 0])), plain)).toBe("empty");
    }
  });

  it("tier 1 never needs or offers 'not': every rule can be said with two plain cards", () => {
    for (let seed = 1; seed <= 100; seed++) {
      const { kites, cards, goal } = round(1, seed);
      const ids = cards.map((c) => c.id);
      expect(activity.generateQuestion(1, seed)["payload"]).toMatchObject({ negation: false });
      expect(ids).toHaveLength(4);
      for (const card of ids) {
        const signs = ids.filter((o) => judgeRule(kites, ids, goal, split(kites, card), [{ card, not: false }, { card: o, not: false }]) === "right");
        expect(signs).toHaveLength(1);
      }
    }
  });

  it("tier 2 bans each property in turn and refuses it", () => {
    const seen = new Set<RuleTrait>();
    for (let seed = 1; seed <= 100; seed++) {
      const { kites, cards, goal } = round(2, seed);
      seen.add(goal.trait!);
      const ids = cards.map((c) => c.id);
      const old = ids.find((c) => c.startsWith(`${goal.trait}:`))!;
      expect(judgeRule(kites, ids, goal, split(kites, old), signsFor(old))).toBe("old");
    }
    expect([...seen].sort()).toEqual(["colour", "shape", "size"]);
  });

  it("tier 3 asks for both together and apart, and each needs the right thinking", () => {
    const seen = new Set<string>();
    const splitters = new Set<string>();
    for (let seed = 1; seed <= 100; seed++) {
      const { kites, cards, goal } = round(3, seed);
      seen.add(goal.kind);
      const [a, b] = goal.pins!.map((id) => kites.find((k) => k.id === id)!) as [RuleKite, RuleKite];
      const differ = (["colour", "shape", "size"] as const).filter((t) => a[t] !== b[t]);
      const ids = cards.map((c) => c.id);
      const good = ids.filter((c) => judgeRule(kites, ids, goal, split(kites, c), signsFor(c)) === "right");
      if (goal.kind === "together") {
        expect(differ).toHaveLength(3);
        // Only a card that neither flag kite has works, so "not" is needed.
        expect(good.length).toBeGreaterThan(0);
        expect(good.every((c) => !fitsCard(a, c) && !fitsCard(b, c))).toBe(true);
      } else {
        expect(differ).toHaveLength(1);
        splitters.add(differ[0]!);
        expect(good.length).toBeGreaterThan(0);
        expect(good.every((c) => c.startsWith(`${differ[0]}:`))).toBe(true);
      }
    }
    expect([...seen].sort()).toEqual(["apart", "together"]);
    expect([...splitters].sort()).toEqual(["colour", "shape", "size"]);
  });

  it("speaks English and French with no missing words", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          expect(JSON.stringify(activity.toPresentation!(q, lang).presentation)).not.toMatch(/§|undefined|or\.[a-z]|q\.ownrule/);
        }
      }
    }
  });
});
