import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { SKY_POOLS, type SkyPart } from "../../../../shared/world-games/skydial.js";
import activity from "./index";

const SEEDS = 200;

type Scene = { scene: { cards: { id: string; text: string }[]; settings: { id: SkyPart }[] } };

/** The part of day an event belongs to in one tier's pools. */
const partOf = (tier: 1 | 2 | 3, id: string): SkyPart => {
  const found = (Object.keys(SKY_POOLS[tier]) as SkyPart[]).filter((p) => SKY_POOLS[tier][p]!.some((e) => e.id === id));
  expect(found, `${id} has exactly one setting in tier ${String(tier)}`).toHaveLength(1);
  return found[0]!;
};

const rounds = (tier: 1 | 2 | 3) =>
  Array.from({ length: SEEDS }, (_, i) => {
    const q = activity.generateQuestion(tier, i + 1);
    const { scene } = activity.toPresentation!(q, "en").presentation as unknown as Scene;
    return { q, scene, answer: q.correctId!.split(",") as SkyPart[] };
  });

describe("preschool-when-does-it-happen", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-when-does-it-happen" }).failures).toEqual([]);
  });

  const expected: [1 | 2 | 3, number, SkyPart[]][] = [
    [1, 3, ["day", "night"]],
    [2, 4, ["morning", "evening"]],
    [3, 5, ["morning", "day", "evening", "night"]],
  ];

  for (const [tier, count, parts] of expected) {
    it(`tier ${String(tier)}: the answer is when each card happens, and every setting is needed`, () => {
      for (const { q, scene, answer } of rounds(tier)) {
        expect(scene.settings.map((s) => s.id)).toEqual(parts);
        expect(scene.cards).toHaveLength(count);
        expect(new Set(scene.cards.map((c) => c.id)).size).toBe(count);
        expect(answer).toEqual(scene.cards.map((c) => partOf(tier, c.id)));
        expect(new Set(answer)).toEqual(new Set(parts));
        for (const part of parts) expect(activity.validateAnswer(q, Array(count).fill(part).join(",")).correct).toBe(false);
      }
    });

    it(`tier ${String(tier)}: every card position takes every setting, and every event appears`, () => {
      const all = rounds(tier);
      for (let i = 0; i < count; i++) expect(new Set(all.map((r) => r.answer[i]))).toEqual(new Set(parts));
      const seen = new Set(all.flatMap((r) => r.scene.cards.map((c) => c.id)));
      expect(seen.size).toBe(Object.values(SKY_POOLS[tier]).flat().length);
    });
  }

  it("tier 2: the order is free, so alternating the dial does not work", () => {
    const answers = rounds(2).map((r) => r.answer);
    const alternating = answers.filter((a) => a.every((part, i) => i === 0 || part !== a[i - 1]));
    expect(alternating.length).toBeLessThan(SEEDS * 0.3);
    expect(answers.some((a) => a.filter((p) => p === "morning").length === 3)).toBe(true);
    expect(answers.some((a) => a.filter((p) => p === "evening").length === 3)).toBe(true);
  });

  it("tier 3: cards that could be evening or night are left out", () => {
    for (const { scene } of rounds(3)) {
      for (const card of scene.cards) expect(["story", "pyjamas", "lights"]).not.toContain(card.id);
    }
  });

  it("speaks French with no missing words", () => {
    for (const tier of [1, 2, 3]) {
      const q = activity.generateQuestion(tier, 1);
      const fr = JSON.stringify(activity.toPresentation!(q, "fr").presentation);
      expect(fr).not.toMatch(/undefined|§/);
    }
  });
});
