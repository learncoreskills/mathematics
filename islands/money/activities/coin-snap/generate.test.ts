import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Piece = { id: string; kind: "coin" | "note"; value: number };
type Scene = { scene: { pieces: Piece[]; calls: string[] } };

const NUMBER: Record<string, number> = { one: 1, two: 2, five: 5, ten: 10, twenty: 20 };

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  const { scene } = activity.toPresentation!(q, "en").presentation as unknown as Scene;
  // read each spoken name ("the five coin") and find that piece on the belt
  const named = scene.calls.map((call) => {
    const [, number, kind] = call.split(" ");
    const found = scene.pieces.filter((p) => p.kind === kind && p.value === NUMBER[number!]);
    expect(found, call).toHaveLength(1);
    return found[0]!;
  });
  return { q, pieces: scene.pieces, named };
};

describe("coin-snap", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "coin-snap" }).failures).toEqual([]);
  });

  it("is answered by the pieces whose names are called, in order", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 60; seed++) {
        const { q, pieces, named } = roll(tier, seed);
        expect(q.correctId).toBe(named.map((p) => p.id).join("."));
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        expect(named).toHaveLength(tier);
        expect(pieces).toHaveLength(tier + 3);
        const twins = pieces.filter((p) => p.kind === "coin" && pieces.some((o) => o.kind === "note" && o.value === p.value));
        expect(twins).toHaveLength(tier - 1);
        if (tier === 2) expect(named[0]!.value).toBe(twins[0]!.value);
        if (tier === 3) expect(new Set(named.map((p) => p.kind)).size).toBe(2);
      }
    }
  });

  it("calls both coins and notes, and varies the belt", () => {
    for (const tier of [1, 2, 3]) {
      const rolls = Array.from({ length: 30 }, (_, i) => roll(tier, i + 1));
      expect(new Set(rolls.map((r) => r.named[0]!.kind)).size).toBe(2);
      expect(new Set(rolls.map((r) => r.q.correctId)).size).toBeGreaterThan(5);
    }
  });

  it("names the slip: a coin taken for a note, and the right money in the wrong order", () => {
    const two = roll(2, 1);
    const tags = two.q["misconception"] as Record<string, string>;
    const [first, second] = two.named as [Piece, Piece];
    expect(tags[`${second.id}.${first.id}`]).toBe("beltOrder");
    const twin = two.pieces.find((p) => p.value === first.value && p.kind !== first.kind)!;
    const other = two.pieces.find((p) => p.id !== twin.id && p.id !== second.id)!;
    if (twin.id !== second.id) expect(tags[`${twin.id}.${other.id}`]).toBe("beltKind");
  });
});
