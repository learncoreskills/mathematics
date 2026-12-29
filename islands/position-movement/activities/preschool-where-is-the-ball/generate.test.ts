import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Spot {
  id: string;
  rel: "in" | "on" | "under" | "next";
}

interface Scene {
  stations: { id: string; spots: Spot[] }[];
  balls: string[];
}

const WORDS = { in: "in", on: "on", under: "under", next: "next to" } as const;
const SEEDS = 200;

/** Reads the request the child hears and works out which place each sentence means. */
function solve(tier: number, seed: number) {
  const q = activity.generateQuestion(tier, seed);
  const { presentation } = activity.toPresentation!(q, "en");
  const scene = presentation.scene as unknown as Scene;
  const prompt = presentation.kind === "choice" ? presentation.prompt : "";
  const asked = [...prompt.matchAll(/ball (in|on|under|next to) the (\w+)\./g)];
  const found = asked.map(([, word, thing]) =>
    scene.stations.filter((s) => s.id === thing).flatMap((s) => s.spots.filter((p) => WORDS[p.rel] === word)),
  );
  return { q, scene, asked, found };
}

describe("preschool-where-is-the-ball", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-where-is-the-ball" }).failures).toEqual([]);
  });

  for (const tier of [1, 2, 3]) {
    it(`tier ${tier}: each request means exactly one place, and only that answer is accepted`, () => {
      const words: Record<string, number> = {};
      const slots: Record<number, number> = {};
      for (let seed = 1; seed <= SEEDS; seed++) {
        const { q, scene, asked, found } = solve(tier, seed);
        expect(scene.stations).toHaveLength(tier + 1);
        expect(scene.balls).toHaveLength(tier === 3 ? 2 : 1);
        expect(asked).toHaveLength(scene.balls.length);
        expect(found.map((f) => f.length)).toEqual(scene.balls.map(() => 1));
        const right = found.map((f) => f[0]!.id).join("+");
        expect(q.correctId).toBe(right);
        const ids = q["optionIds"] as string[];
        expect(ids.filter((id) => activity.validateAnswer(q, id).correct)).toEqual([right]);
        if (tier === 3) expect(new Set(asked.map((a) => a[1])).size).toBe(2);
        const word = asked[0]![1]!;
        words[word] = (words[word] ?? 0) + 1;
        const spots = scene.stations.flatMap((s) => s.spots);
        const slot = spots.findIndex((p) => p.id === found[0]![0]!.id);
        slots[slot] = (slots[slot] ?? 0) + 1;
      }
      for (const word of Object.values(WORDS)) expect(words[word]).toBeGreaterThan(SEEDS / 8);
      // Always using the same place does not pay.
      expect(Math.max(...Object.values(slots))).toBeLessThan(SEEDS / 3);
    });
  }

  it("explains slips and speaks French", () => {
    for (let seed = 1; seed <= 30; seed++) {
      for (const tier of [1, 2, 3]) {
        const q = activity.generateQuestion(tier, seed);
        const tags = q["misconception"] as Record<string, string>;
        const wrong = (q["optionIds"] as string[]).filter((id) => id !== q.correctId);
        expect(wrong.every((id) => tags[id] !== undefined)).toBe(true);
        const fr = activity.toPresentation!(q, "fr").presentation;
        expect(JSON.stringify(fr)).not.toMatch(/undefined|§|bd\./);
      }
    }
  });
});
