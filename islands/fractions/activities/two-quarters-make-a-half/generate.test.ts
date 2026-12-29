import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { SWAP_CASES, type Coin, type CoinSwapPayload, type SwapRule } from "../../../../shared/fractopia-games/coinSwap.js";
import activity from "./index";

const quarters = (coins: Coin[]): number => coins.reduce((sum, c) => sum + (c === "h" ? 2 : 1), 0);

/** Checked from the words of the request, not from the generator's formula. */
function follows(rule: SwapRule, h: number, q: number, count: number): boolean {
  if (rule === "halves") return q === 0;
  if (rule === "quarters") return h === 0;
  if (rule === "fewest") return q < 2;
  return h + q === count;
}

describe("two-quarters-make-a-half", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "two-quarters-make-a-half" }).failures).toEqual([]);
  });

  it("is right exactly when the same amount comes back in the asked coins", () => {
    for (const tier of [1, 2, 3] as const) {
      const seen = new Set<string>();
      const directions = new Set<string>();
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { rule, purse, count, shaped } = q["payload"] as CoinSwapPayload;
        expect(shaped).toBe(tier < 3);
        expect(rule === "count").toBe(tier === 3);
        seen.add(JSON.stringify([rule, [...purse].sort(), count]));
        let right = 0;
        for (const id of q["optionIds"] as string[]) {
          const [h, rest] = id.split("h");
          const halves = Number(h);
          const fourths = Number.parseInt(rest ?? "", 10);
          const same = 2 * halves + fourths === quarters(purse) && follows(rule, halves, fourths, count);
          expect(activity.validateAnswer(q, id).correct, `${tier}/${seed} ${id}`).toBe(same);
          if (same) {
            right++;
            directions.add(halves + fourths > purse.length ? "break" : "join");
          }
        }
        expect(right, `${tier}/${seed}`).toBe(1);
      }
      expect(seen.size).toBe(SWAP_CASES[tier].length);
      expect([...directions].sort()).toEqual(["break", "join"]);
    }
  });

  it("says every prompt and every reason in full in both languages", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const tags = q["misconception"] as Record<string, string>;
        expect(Object.keys(tags)).toHaveLength(q.optionIds!.length - 1);
        for (const lang of ["en", "fr"] as const) {
          const { presentation } = activity.toPresentation!(q, lang);
          const text = JSON.stringify(presentation);
          expect(text).not.toMatch(/undefined|NaN|\{n\}/);
          if (presentation.kind !== "choice") throw new Error("expected a choice question");
          const { ui } = presentation.scene as unknown as { ui: Record<string, string> };
          for (const tag of new Set(Object.values(tags))) expect(ui[`reason.${tag}`], `${lang} ${tag}`).toBeTruthy();
          expect(ui["hint.3"]).toBeTruthy();
        }
      }
    }
  });
});
