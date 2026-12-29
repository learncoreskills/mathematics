import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeSigns, signIsRight, type BeaverSign } from "../../../../shared/world-games/signfix.js";
import activity from "./index";

const roll = (tier: number, seed: number, lang: "en" | "fr" = "en") => {
  const q = activity.generateQuestion(tier, seed);
  const shown = activity.toPresentation!(q, lang);
  return { q, shown, signs: (shown.presentation.scene as unknown as { signs: BeaverSign[] }).signs };
};

const repaired = (s: BeaverSign): BeaverSign => ({ value: s.value, digits: [...String(s.value)].map((d) => ({ d, h: false, v: false })) });

describe("preschool-pick-the-right-way", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-pick-the-right-way" }).failures).toEqual([]);
  });

  it("paints distinct numbers, with good signs and wrong ones to repair on every board", () => {
    for (const tier of [1, 2, 3]) {
      const counts = new Set<number>();
      for (let seed = 1; seed <= 300; seed++) {
        const { q, signs } = roll(tier, seed);
        expect(signs.length).toBe(tier === 1 ? 4 : tier === 2 ? 5 : 4);
        expect(new Set(signs.map((s) => s.value)).size).toBe(signs.length);
        expect(signs.every((s) => (tier === 3 ? s.value >= 12 && s.value <= 20 : s.value >= 2 && s.value <= 9))).toBe(true);
        const bad = signs.filter((s) => !signIsRight(s));
        counts.add(bad.length);
        expect(bad.length).toBeGreaterThan(0);
        expect(bad.length).toBeLessThan(signs.length);
        const down = signs.filter((s) => s.digits.some((p) => p.v));
        const order = signs.filter((s) => s.digits.map((p) => p.d).join("") !== String(s.value));
        expect(down.length > 0).toBe(tier === 2);
        expect(order.length > 0).toBe(tier === 3);
        // Every painted fault can be seen.
        expect(signs.every((s) => s.digits.every((p) => !(p.h && ["0", "1", "8"].includes(p.d)) && !(p.v && ["0", "3", "8"].includes(p.d))))).toBe(true);
        expect(judgeSigns(signs, signs.map(repaired))).toBe("right");
        expect(judgeSigns(signs, signs)).toBe("untouched");
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        expect(activity.validateAnswer(q, "untouched").correct).toBe(false);
      }
      expect(counts.size).toBeGreaterThan(1);
    }
  });

  it("names each slip", () => {
    const sign = (value: number, painted: string, h = -1, v = false): BeaverSign => ({ value, digits: [...painted].map((d, i) => ({ d, h: i === h, v })) });
    const start = [sign(5, "5", 0), sign(6, "6", -1, true), sign(13, "31"), sign(7, "7")];
    const done = start.map(repaired);
    const withSign = (at: number, s: BeaverSign) => done.map((d, i) => (i === at ? s : d));
    expect(judgeSigns(start, withSign(0, start[0]!))).toBe("back");
    expect(judgeSigns(start, withSign(1, start[1]!))).toBe("down");
    expect(judgeSigns(start, withSign(2, start[2]!))).toBe("order");
    expect(judgeSigns(start, withSign(3, sign(7, "7", 0)))).toBe("spoiled");
    // Turning a zero or an eight round changes nothing to see.
    expect(judgeSigns([sign(20, "02")], [sign(20, "20", 1)])).toBe("right");
  });

  it("speaks English and French with no missing words", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const shown = JSON.stringify([roll(tier, seed, "en").shown.presentation, roll(tier, seed, "fr").shown.presentation]);
        expect(shown).not.toMatch(/undefined|NaN|\bnull\b|§|q\.signfix|"signfix\./);
      }
    }
  });
});
