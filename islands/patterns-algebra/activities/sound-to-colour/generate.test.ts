import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("sound-to-colour", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "sound-to-colour" }).failures).toEqual([]);
  });

  it("accepts its own correct answer and refuses a wrong one", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 12; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { correctAnswer } = activity.toPresentation!(q, "en");
        expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
        expect(activity.validateAnswer(q, "not-an-answer").correct).toBe(false);
      }
    }
  });

  it("the answer is the key's partner of every item in the row, and only that answer is right", () => {
    type Piece = { id: string };
    let sawBack = false;
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const scene = activity.toPresentation!(q, "en").presentation.scene as unknown as {
          game: string;
          row: Piece[];
          key: { from: Piece; to: Piece }[];
          pads: Piece[];
        };
        expect(scene.game).toBe("lantern");
        const { row, key, pads } = scene;
        // The key pairs are one-to-one, and the pads are exactly the partners the row can be played with.
        expect(new Set(key.map((p) => p.from.id)).size).toBe(key.length);
        expect(new Set(key.map((p) => p.to.id)).size).toBe(key.length);
        const back = !key.some((p) => p.from.id === row[0]!.id);
        sawBack ||= back;
        if (tier < 3) expect(back).toBe(false);
        const partner = (item: Piece): string => {
          const pair = key.find((p) => (back ? p.to.id : p.from.id) === item.id)!;
          return back ? pair.from.id : pair.to.id;
        };
        const expected = row.map(partner);
        expect(activity.validateAnswer(q, expected.join(",")).correct).toBe(true);
        expect(pads.map((p) => p.id).sort()).toEqual(key.map((p) => (back ? p.from.id : p.to.id)).sort());
        // The row repeats a unit at least twice, and the same item always gets the same partner.
        expect(row.length).toBeGreaterThanOrEqual(4);
        const used = new Set(row.map((r) => r.id)).size;
        expect(used).toBeGreaterThanOrEqual(2);
        expect(key.length).toBe(tier >= 3 ? used + 1 : used);
        expect(new Set(expected).size).toBe(used);
        // One wrong partner anywhere is wrong; so is playing the key's order or one sound for all.
        for (let i = 0; i < expected.length; i++) {
          const other = pads.find((p) => p.id !== expected[i])!.id;
          const slip = expected.map((x, j) => (j === i ? other : x));
          expect(activity.validateAnswer(q, slip.join(",")).correct).toBe(false);
        }
        expect(activity.validateAnswer(q, Array(row.length).fill(expected[0]).join(",")).correct).toBe(false);
        expect(activity.validateAnswer(q, expected.slice(0, -1).join(",")).correct).toBe(false);
      }
    }
    expect(sawBack).toBe(true);
  });

  it("speaks English and French and rolls new numbers for new seeds", () => {
    const shown = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const q = activity.generateQuestion(1, seed);
      const { presentation } = activity.toPresentation!(q, "en");
      shown.add(JSON.stringify(presentation));
      const fr = activity.toPresentation!(q, "fr").presentation;
      expect(JSON.stringify(fr)).not.toContain("undefined");
    }
    expect(shown.size).toBeGreaterThan(1);
  });
});
