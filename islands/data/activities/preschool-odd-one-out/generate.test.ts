import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { hasOdd } from "../../../../shared/world-games/critters.js";
import activity from "./index";

interface Critter {
  id: string;
  colour: string;
  size: string;
  spots: boolean;
}

const sceneOf = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  const scene = activity.toPresentation!(q, "en").presentation.scene as unknown as { game: string; critters: Critter[] };
  return { q, scene };
};

describe("preschool-odd-one-out", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-odd-one-out" }).failures).toEqual([]);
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

  it("exactly one critter is odd, in exactly one way, and only it is right", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 60; seed++) {
        const { q, scene } = sceneOf(tier, seed);
        expect(scene.game).toBe("critters");
        const row = scene.critters;
        expect(row.length).toBe(tier >= 3 ? 5 : 4);
        const cols = [row.map((c) => c.colour), row.map((c) => c.size), row.map((c) => String(c.spots))];
        const ways = cols.filter(hasOdd);
        expect(ways.length).toBe(1);
        const way = ways[0]!;
        const majority = way.filter((v) => way.filter((w) => w === v).length > 1)[0]!;
        const oddIndex = way.findIndex((v) => v !== majority);
        expect(activity.validateAnswer(q, row[oddIndex]!.id).correct).toBe(true);
        row.forEach((c, i) => {
          if (i !== oddIndex) expect(activity.validateAnswer(q, c.id).correct).toBe(false);
        });
        // Tier 1 changes only the colour; tier 2 adds size; spots appear only in tier 3.
        if (tier === 1) {
          expect(new Set(row.map((c) => c.size)).size).toBe(1);
          expect(row.some((c) => c.spots)).toBe(false);
        }
        if (tier === 2) expect(row.some((c) => c.spots)).toBe(false);
      }
    }
  });

  it("gives a reason for every wrong critter and distinct names, in English and French", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const { presentation } = activity.toPresentation!(q, lang);
          if (presentation.kind !== "choice") throw new Error("expected a choice presentation");
          const labels = presentation.options.map((o) => o.label);
          expect(new Set(labels).size).toBe(labels.length);
          expect(JSON.stringify(presentation)).not.toMatch(/undefined|§|\{[a-z]+\}/);
          const ui = (presentation.scene as unknown as { ui: Record<string, string> }).ui;
          expect(ui["hint.1"]).toBeTruthy();
          expect(ui["hint.3"]).toBeTruthy();
          const reasons = JSON.parse(ui["reasonFor"]!) as Record<string, string>;
          expect(Object.keys(reasons).length).toBe(labels.length - 1);
        }
      }
    }
  });

  it("rolls new rows for new seeds", () => {
    const shown = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) shown.add(JSON.stringify(sceneOf(2, seed).scene.critters));
    expect(shown.size).toBeGreaterThan(5);
  });
});
