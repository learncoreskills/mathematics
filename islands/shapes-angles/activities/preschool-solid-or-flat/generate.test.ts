import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgePost, TWIN, type PostItem } from "../../../../shared/world-games/flatpost.js";
import activity from "./index";

type Scene = { scene: { items: PostItem[] } };

const itemsOf = (tier: number, seed: number, lang: "en" | "fr" = "en"): PostItem[] =>
  (activity.toPresentation!(activity.generateQuestion(tier, seed), lang).presentation as unknown as Scene).scene.items;

const FLAT_ARTS = ["circle", "square", "triangle", "rectangle", "coin", "ticket", "leaf", "star"];
const SIZE: Record<number, number> = { 1: 4, 2: 6, 3: 7 };

describe("preschool-solid-or-flat", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-solid-or-flat" }).failures).toEqual([]);
  });

  it("accepts its own correct answer and refuses a wrong one", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 12; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { correctAnswer } = activity.toPresentation!(q, "en");
        expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
        expect(activity.validateAnswer(q, "solid_in_slot").correct).toBe(false);
      }
    }
  });

  it("calls every thing flat or solid truthfully, with both kinds in every round", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 80; seed++) {
        const items = itemsOf(tier, seed);
        expect(items).toHaveLength(SIZE[tier]!);
        expect(new Set(items.map((i) => i.sort))).toEqual(new Set(["flat", "solid"]));
        for (const i of items) {
          const isSolid = i.thing !== undefined && i.card !== true;
          expect(i.sort).toBe(isSolid ? "solid" : "flat");
          if (!isSolid && i.card !== true) expect(FLAT_ARTS).toContain(i.art);
          expect(i.name).not.toMatch(/§|undefined|flat|solid/);
          expect(judgePost(i, i.sort === "flat" ? "slot" : "chest")).toBe("right");
          expect(judgePost(i, i.sort === "flat" ? "chest" : "slot")).not.toBe("right");
        }
      }
    }
  });

  it("gets harder: the last tier has a picture card and two twins of one outline and colour", () => {
    for (let seed = 1; seed <= 80; seed++) {
      const items = itemsOf(3, seed);
      expect(items.some((i) => i.card === true)).toBe(true);
      const twins = items.filter((s) => s.sort === "solid" && items.some((f) => f.art === TWIN[s.thing!.solid] && f.colour === s.colour));
      expect(twins.length).toBeGreaterThanOrEqual(2);
      expect(itemsOf(1, seed).concat(itemsOf(2, seed)).some((i) => i.card === true)).toBe(false);
    }
  });

  it("gives the same instruction at every tier, so the prompt never answers the picture card", () => {
    for (const lang of ["en", "fr"] as const) {
      const prompts = new Set<string>();
      for (const tier of [1, 2, 3]) {
        for (let seed = 1; seed <= 20; seed++) {
          const { presentation } = activity.toPresentation!(activity.generateQuestion(tier, seed), lang);
          prompts.add(presentation.kind === "choice" ? presentation.prompt : "");
        }
      }
      expect(prompts.size).toBe(1);
      expect([...prompts][0]).not.toMatch(/card|carte/i);
    }
  });

  it("speaks French and rolls new rounds for new seeds", () => {
    const shown = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      shown.add(JSON.stringify(itemsOf(1, seed)));
      expect(JSON.stringify(itemsOf(3, seed, "fr"))).not.toMatch(/undefined|§/);
    }
    expect(shown.size).toBeGreaterThan(5);
  });
});
