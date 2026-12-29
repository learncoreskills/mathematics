import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { signSentence } from "../../../../shared/world-games/signboard";
import activity from "./index";

interface Scene {
  mode: string;
  equals: boolean;
  join: boolean;
  a: number;
  b: number;
  tiles: string[];
}

const sceneOf = (q: ReturnType<typeof activity.generateQuestion>): Scene => activity.toPresentation!(q, "en").presentation.scene as unknown as Scene;

describe("sentence-builder", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "sentence-builder" }).failures).toEqual([]);
  });

  it("asks for the sentence of the drawn story, in range, with tiles that can build it", () => {
    for (const tier of [1, 2, 3]) {
      const signs = new Set<boolean>();
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { join, a, b, tiles, equals, mode } = sceneOf(q);
        const end = join ? a + b : a - b;
        const top = Math.max(a, end);
        signs.add(join);
        expect(end).toBeGreaterThanOrEqual(1);
        expect(top).toBeGreaterThanOrEqual(tier === 1 ? 2 : 6);
        expect(top).toBeLessThanOrEqual(tier === 1 ? 5 : 10);
        expect(equals).toBe(tier > 1);
        expect(mode).toBe(tier === 3 ? "one" : "frames");
        expect(q.correctId).toBe(`${a} ${join ? "+" : "−"} ${b} = ${end}`);
        for (const token of q.correctId!.split(" ")) if (token !== "=" || equals) expect(tiles).toContain(token);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        // Every other listed sentence is wrong, tagged, and reaches the check unchanged.
        const tags = q["misconception"] as Record<string, string>;
        for (const id of q["optionIds"] as string[]) {
          if (id === q.correctId) continue;
          expect(activity.validateAnswer(q, id).correct).toBe(false);
          expect(tags[id]).toBeDefined();
          expect(signSentence(id.split(" "), { join, a, b })).toBe(id);
        }
      }
      expect(signs.size).toBe(2);
    }
  });

  it("rolls joining and leaving stories about equally, with many sizes of change, in every tier", () => {
    for (const tier of [1, 2, 3]) {
      const changes = { join: new Set<number>(), leave: new Set<number>() };
      let joins = 0;
      for (let seed = 1; seed <= 600; seed++) {
        const { join, b } = sceneOf(activity.generateQuestion(tier, seed));
        changes[join ? "join" : "leave"].add(b);
        if (join) joins++;
      }
      const all = tier === 1 ? [1, 2, 3, 4] : [1, 2, 3, 4, 5, 6];
      for (const seen of [changes.join, changes.leave]) expect([...seen].sort()).toEqual(all);
      expect(joins).toBeGreaterThan(240);
      expect(joins).toBeLessThan(360);
      // The first two questions of a tier are not the same kind of story.
      expect(sceneOf(activity.generateQuestion(tier, 1)).join).not.toBe(sceneOf(activity.generateQuestion(tier, 2)).join);
    }
  });

  it("accepts either order of two joined groups and a sentence written total first, but never a swapped take-away", () => {
    const join = { join: true, a: 3, b: 2 };
    expect(signSentence(["2", "+", "3", "=", "5"], join)).toBe("3 + 2 = 5");
    expect(signSentence(["5", "=", "2", "+", "3"], join)).toBe("3 + 2 = 5");
    expect(signSentence(["5", "=", "3", "+", "3"], join)).toBe("5 = 3 + 3");
    const leave = { join: false, a: 5, b: 2 };
    expect(signSentence(["3", "=", "5", "−", "2"], leave)).toBe("5 − 2 = 3");
    expect(signSentence(["5", "−", "3", "=", "2"], leave)).toBe("5 − 3 = 2");
    expect(signSentence(["2", "−", "5", "=", "3"], leave)).toBe("2 − 5 = 3");
  });
});
