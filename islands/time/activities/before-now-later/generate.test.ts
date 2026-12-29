import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { SPOT_DAY } from "../../../../shared/world-games/spotlight";
import activity from "./index";

type Card = { id: string };
type Payload = { cards: Card[]; now?: Card; pins?: { b: Card; l: Card } };

const at = (c: Card): number => SPOT_DAY.findIndex((e) => e.id === c.id);
const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, p: q["payload"] as Payload, sides: q.correctId!.split(",") };
};

describe("before-now-later", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "before-now-later" }).failures).toEqual([]);
  });

  it("puts every card on the true side of now", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const { q, p, sides } = roll(tier, seed);
        expect(p.cards).toHaveLength(tier === 1 ? 2 : 3);
        const nowCard = p.now ?? p.cards[sides.indexOf("n")]!;
        const now = at(nowCard);
        p.cards.forEach((c, i) => {
          const side = at(c) < now ? "b" : at(c) > now ? "l" : "n";
          expect(sides[i]).toBe(side);
        });
        expect(p.pins !== undefined).toBe(tier === 3);
        expect(p.now === undefined).toBe(tier === 3);
        if (p.pins !== undefined) {
          expect(sides.filter((s) => s === "n")).toHaveLength(1);
          expect(at(p.pins.b)).toBeLessThan(now);
          expect(at(p.pins.l)).toBeGreaterThan(now);
          // Only one card in the hand fits between the pins.
          expect(p.cards.filter((c) => at(c) > at(p.pins!.b) && at(c) < at(p.pins!.l))).toHaveLength(1);
        }
        if (tier === 2) expect(p.cards.some((c) => Math.abs(at(c) - now) === 1)).toBe(true);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
      }
    }
  });

  it("varies the case, so one repeated move does not win", () => {
    for (const tier of [1, 2, 3]) {
      const cases = new Set<string>();
      const nows = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const { p, sides } = roll(tier, seed);
        cases.add([...sides].sort().join(""));
        nows.add(tier === 3 ? p.cards[sides.indexOf("n")]!.id : p.now!.id);
      }
      expect(cases.size).toBeGreaterThanOrEqual(3);
      expect(nows.size).toBeGreaterThanOrEqual(6);
    }
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const text = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(text).not.toContain("undefined");
          expect(text).not.toContain("§");
        }
      }
    }
  });
});
