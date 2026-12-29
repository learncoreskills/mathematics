import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { CARD_PIECES, QUARTERS, STRIP_CASES, type Piece, type StripStackPayload } from "../../../../shared/fractopia-games/stripStack.js";
// The pipeline shows seeds 1 and 2 of each tier side by side, so those two must be different questions.
import activity from "./index";

const length = (pieces: Piece[]): number => pieces.reduce((sum, p) => sum + QUARTERS[p], 0);

describe("fold-and-compare", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "fold-and-compare" }).failures).toEqual([]);
  });

  it("is right exactly when the pile makes the same length as the goal strip", () => {
    for (const tier of [1, 2, 3] as const) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { live, model, card, start } = q["payload"] as StripStackPayload;
        const goal = card === null ? model : CARD_PIECES[card];
        expect(card === null).toBe(tier < 3);
        expect(live).toBe(tier === 1);
        // Tiers 1 and 2 never come down to adding a single piece.
        if (tier < 3) expect(Number.parseInt(q.correctId!, 10)).toBeGreaterThanOrEqual(2);
        seen.add(JSON.stringify([model, card, start]));
        for (const id of q["optionIds"] as string[]) {
          const same = length(start) + Number.parseInt(id, 10) === length(goal);
          expect(activity.validateAnswer(q, id).correct, `${tier}/${seed} ${id}`).toBe(same);
        }
        expect(q["optionIds"]).toContain(q.correctId);
      }
      expect(seen.size).toBe(STRIP_CASES[tier].length);
    }
  });

  it("asks two different questions for the first two seeds of each tier", () => {
    for (const tier of [1, 2, 3]) {
      expect(activity.generateQuestion(tier, 1)["payload"]).not.toEqual(activity.generateQuestion(tier, 2)["payload"]);
    }
  });

  it("says every prompt in full in both languages", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const { presentation } = activity.toPresentation!(q, lang);
          expect(JSON.stringify(presentation)).not.toMatch(/undefined|NaN|\{goal\}|\{start\}|ss\.(goal|start)/);
        }
      }
    }
  });
});
