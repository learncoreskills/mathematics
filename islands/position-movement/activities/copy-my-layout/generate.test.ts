import { createRng, runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { BLOCKS, copyShelf, shelfKey, shelfTier } from "../../../../shared/world-games/copyshelf.js";
import activity from "./index";

const SEEDS = 200;

const roll = (tier: number, seed: number) => copyShelf(createRng(seed * 977 + tier), { lv: 0, tier });

describe("copy-my-layout", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "copy-my-layout" }).failures).toEqual([]);
  });

  for (const tier of [1, 2, 3]) {
    it(`tier ${tier}: only the model's own layout is right, and every likely slip is named`, () => {
      const t = shelfTier(tier);
      const seen = new Set<string>();
      for (let seed = 1; seed <= SEEDS; seed++) {
        const ask = roll(tier, seed);
        const model = ask.payload["model"] as string[];
        const tray = (ask.payload["tray"] as { id: string }[]).map((b) => b.id);
        const used = model.filter((v) => v !== ".");
        expect(model).toHaveLength(t.rows * t.cols);
        expect(used).toHaveLength(t.blocks);
        expect(new Set(used).size).toBe(t.kinds);
        expect(tray).toHaveLength(t.tray);
        for (const v of used) expect(tray).toContain(v);
        for (const v of tray) expect(BLOCKS).toContain(v);
        expect(ask.correctId).toBe(shelfKey(model, t.cols));
        const ids = ask.options.map((o) => o.id);
        expect(new Set(ids).size).toBe(ids.length);
        expect(ids.filter((id) => id === ask.correctId)).toHaveLength(1);
        for (const id of ids) if (id !== ask.correctId) expect(ask.misconception?.[id]).toBeDefined();
        seen.add(ask.correctId);
      }
      expect(seen.size).toBeGreaterThan(SEEDS / 2);
    });

    it(`tier ${tier}: every layout has above/below and next-to, and uses every shelf`, () => {
      const { rows, cols } = shelfTier(tier);
      for (let seed = 1; seed <= SEEDS; seed++) {
        const model = roll(tier, seed).payload["model"] as string[];
        const shelves = Array.from({ length: rows }, (_, r) => model.slice(r * cols, (r + 1) * cols));
        for (const shelf of shelves) expect(shelf.some((v) => v !== ".")).toBe(true);
        expect(model.some((v, i) => v !== "." && i >= cols && model[i - cols] !== ".")).toBe(true);
        expect(model.some((v, i) => v !== "." && i % cols > 0 && model[i - 1] !== ".")).toBe(true);
        if (tier === 3) {
          for (let c = 0; c < cols; c++) expect(shelves.some((shelf) => shelf[c] !== ".")).toBe(true);
          expect(shelves.some((shelf) => /[^.]\.+[^.]/.test(shelf.join("")))).toBe(true);
        }
      }
    });
  }

  it("names the typical slips", () => {
    const ask = roll(2, 5);
    const tags = new Set(Object.values(ask.misconception ?? {}));
    for (const tag of ["swapped", "block", "missing", "extra", "place", "shelf"]) expect(tags).toContain(tag);
  });

  it("accepts the model's layout and refuses an empty shelf, in English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 12; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const { correctAnswer, presentation } = activity.toPresentation!(q, lang);
          expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
          expect(JSON.stringify(presentation)).not.toContain("undefined");
          expect(JSON.stringify(presentation)).not.toContain("§");
        }
        expect(activity.validateAnswer(q, ".../...").correct).toBe(false);
      }
    }
  });
});
