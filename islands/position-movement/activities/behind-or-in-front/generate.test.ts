import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { clueHolds, stageLines, type StageClue } from "../../../../shared/world-games/stageswap";
import activity from "./index";

interface Payload {
  scenery: { id: string }[];
  toys: { id: string }[];
  goal: string[];
  clues: string[];
}

/** Reads the clues back from the sentences the child gets. */
function readClues(payload: Payload): StageClue[] {
  return payload.clues.map((text) => {
    const rel = /§ss\.rel\.(\w+)/.exec(text)![1] as StageClue["rel"];
    const [a, b, c] = [...text.matchAll(/§ss\.(?:sub|obj)\.(\w+)/g)].map((m) => m[1]!);
    return { rel, a: a!, b: b!, ...(c === undefined ? {} : { c }) };
  });
}

describe("behind-or-in-front", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "behind-or-in-front" }).failures).toEqual([]);
  });

  for (const tier of [1, 2, 3]) {
    it(`tier ${String(tier)}: the words pin down exactly the photo, using front and behind`, () => {
      const counts: Record<string, number> = { front: 0, behind: 0, between: 0 };
      const answers = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const payload = q["payload"] as Payload;
        const clues = readClues(payload);
        clues.forEach((c) => (counts[c.rel] = counts[c.rel]! + 1));
        const scenery = payload.scenery.map((p) => p.id);
        const lines = stageLines(scenery, payload.toys.map((p) => p.id));
        const good = lines.filter((line) => clues.every((c) => clueHolds(c, line)));
        expect(good).toEqual([payload.goal]);
        expect(q.correctId).toBe(payload.goal.join(","));
        for (const line of lines) expect(activity.validateAnswer(q, line.join(",")).correct).toBe(line === good[0]);
        answers.add(payload.goal.map((id) => (scenery.includes(id) ? "s" : "t")).join(""));
        expect(scenery.length).toBe(tier === 1 ? 1 : 2);
        expect(payload.toys.length).toBe(tier === 3 ? 2 : 1);
      }
      expect(counts["front"]).toBeGreaterThan(30);
      expect(counts["behind"]).toBeGreaterThan(30);
      if (tier === 1) expect(counts["between"]).toBe(0);
      else expect(counts["between"]).toBeGreaterThan(30);
      expect(answers.size).toBe(tier === 1 ? 2 : tier === 2 ? 3 : 6);
    });
  }

  it("writes whole sentences in English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toMatch(/§|undefined/);
        }
      }
    }
  });
});
