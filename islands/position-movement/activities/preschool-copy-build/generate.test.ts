import { createRng, runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { TOWER_BLOCKS, towerCopy, towerKey, towerTier } from "../../../../shared/world-games/towercopy.js";
import activity from "./index";

const SEEDS = 200;

const roll = (tier: number, seed: number) => towerCopy(createRng(seed * 977 + tier), { lv: 0, tier });

describe("preschool-copy-build", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-copy-build" }).failures).toEqual([]);
  });

  for (const tier of [1, 2, 3]) {
    it(`tier ${tier}: only the model's own build is right, bottom block first`, () => {
      const t = towerTier(tier);
      const seen = new Set<string>();
      const shapes = new Set<string>();
      for (let seed = 1; seed <= SEEDS; seed++) {
        const ask = roll(tier, seed);
        const model = ask.payload["model"] as string[][];
        const bin = (ask.payload["bin"] as { id: string }[]).map((b) => b.id);
        const used = model.flat();
        expect(model).toHaveLength(t.towers);
        expect(used).toHaveLength(t.blocks);
        expect(new Set(used).size).toBe(t.kinds);
        expect(bin).toHaveLength(t.bin);
        for (const v of used) expect(bin).toContain(v);
        for (const v of bin) expect(TOWER_BLOCKS).toContain(v);
        expect(ask.correctId).toBe(towerKey(model));
        // Building from the top down is wrong for every tower.
        for (const tower of model) expect([...tower].reverse()).not.toEqual(tower);
        const upside = towerKey(model.map((tower) => [...tower].reverse()));
        expect(ask.misconception?.[upside]).toBe("upside");
        const ids = ask.options.map((o) => o.id);
        expect(new Set(ids).size).toBe(ids.length);
        expect(ids.filter((id) => id === ask.correctId)).toHaveLength(1);
        for (const id of ids) if (id !== ask.correctId) expect(ask.misconception?.[id]).toBeDefined();
        seen.add(ask.correctId);
        shapes.add(model.map((tower) => tower.length).join("+"));
      }
      expect(seen.size).toBeGreaterThan(SEEDS / 5);
      expect([...shapes].sort()).toEqual(tier === 1 ? ["3"] : tier === 2 ? ["4"] : ["2+4", "3+3", "4+2"]);
    });
  }

  it("accepts its own answer and refuses the upside-down one, in English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 12; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { correctAnswer } = activity.toPresentation!(q, "en");
        expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
        const upside = String(correctAnswer).split("/").map((tower) => Array.from(tower).reverse().join("")).join("/");
        expect(activity.validateAnswer(q, upside).correct).toBe(false);
        expect(JSON.stringify(activity.toPresentation!(q, "fr").presentation)).not.toContain("undefined");
      }
    }
  });
});
