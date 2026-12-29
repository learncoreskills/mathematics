import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

const RELS = ["in", "on", "under", "next"];
const SUPPORTS: Record<string, string[]> = {
  box: ["in", "next"],
  wagon: ["in", "under", "next"],
  table: ["on", "under", "next"],
  chair: ["on", "under", "next"],
  bed: ["on", "under", "next"],
};

interface Scene {
  toys: { id: string; at: string; rel: string }[];
  tags: string[];
  bins: { id: string }[];
}

const sceneOf = (tier: number, seed: number, lang: "en" | "fr" = "en") => {
  const q = activity.generateQuestion(tier, seed);
  const shown = activity.toPresentation!(q, lang);
  return { q, shown, scene: (shown.presentation as unknown as { scene: Scene }).scene };
};

describe("teddy-room-tidy", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "teddy-room-tidy" }).failures).toEqual([]);
  });

  for (const [tier, toys, words] of [[1, 3, 3], [2, 4, 3], [3, 5, 4]] as const) {
    it(`tier ${tier}: the answer names where every toy really is, and every word comes up`, () => {
      const used: Record<string, number> = { in: 0, on: 0, under: 0, next: 0 };
      const firstBins = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const { q, shown, scene } = sceneOf(tier, seed);
        expect(scene.toys).toHaveLength(toys);
        expect(new Set(scene.toys.map((t) => t.rel)).size).toBe(words);
        expect(new Set(scene.toys.map((t) => `${t.at}/${t.rel}`)).size).toBe(toys);
        for (const t of scene.toys) {
          expect(SUPPORTS[t.at]).toContain(t.rel);
          used[t.rel]! += 1;
        }
        const truth = scene.tags.map((id) => `${id}=${scene.toys.find((t) => t.id === id)!.rel}`).join(",");
        expect(shown.correctAnswer).toBe(truth);
        expect(activity.validateAnswer(q, truth).correct).toBe(true);
        for (const rel of RELS) expect(activity.validateAnswer(q, scene.tags.map((id) => `${id}=${rel}`).join(",")).correct).toBe(false);
        expect(scene.bins.map((b) => b.id).sort()).toEqual([...RELS].sort());
        firstBins.add(scene.bins[0]!.id);
        if (tier === 3) expect(scene.toys.filter((t) => t.at === "wagon").map((t) => t.rel)).toEqual(expect.arrayContaining(["in", "under"]));
      }
      expect(firstBins.size).toBe(4);
      const total = Object.values(used).reduce((a, b) => a + b, 0);
      for (const rel of RELS) expect(used[rel]! / total).toBeGreaterThan(0.15);
    });
  }

  it("puts toys under furniture from tier 1, and changes which word is left out", () => {
    for (const tier of [1, 2]) {
      const leftOut: Record<string, number> = { in: 0, on: 0, under: 0, next: 0 };
      for (let seed = 1; seed <= 200; seed++) {
        const rels = sceneOf(tier, seed).scene.toys.map((t) => t.rel);
        for (const rel of RELS) if (!rels.includes(rel)) leftOut[rel]! += 1;
      }
      // Each word is left out about a quarter of the time, so "under" has a toy in most rounds.
      for (const rel of RELS) {
        expect(leftOut[rel]).toBeGreaterThan(20);
        expect(leftOut[rel]).toBeLessThan(90);
      }
    }
  });

  it("speaks French", () => {
    for (let seed = 1; seed <= 30; seed++) expect(JSON.stringify(sceneOf(3, seed, "fr").shown.presentation)).not.toMatch(/undefined|§/);
  });
});
