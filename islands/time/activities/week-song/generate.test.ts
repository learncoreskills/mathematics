import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("week-song", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "week-song" }).failures).toEqual([]);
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

  it("asks for the six days that follow the first one, in week order", () => {
    for (const tier of [1, 2, 3]) {
      const starts = new Set<number>();
      const spots = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { start, waves, hide } = q["payload"] as { start: { id: string }; waves: { id: string }[][]; hide: boolean };
        const first = Number(start.id);
        const song = [1, 2, 3, 4, 5, 6].map((i) => String((first + i) % 7));
        starts.add(first);
        expect(q.correctId).toBe(song.join("|"));
        expect(hide).toBe(tier === 3);
        expect(waves).toHaveLength(6);
        const tags = q["misconception"] as Record<string, string>;
        waves.forEach((wave, i) => {
          const ids = wave.map((n) => n.id);
          expect(new Set(ids).size).toBe(tier + 1);
          spots.add(ids.indexOf(song[i]!));
          // every wrong note a child can catch names its slip
          for (const id of ids.filter((x) => x !== song[i])) {
            const answer = [...song.slice(0, i), id].join("|");
            expect(tags[answer]).toBeDefined();
            expect(activity.validateAnswer(q, answer).correct).toBe(false);
          }
          // the last day sung falls again at the top tier
          if (tier === 3) expect(ids).toContain(String((first + i) % 7));
        });
      }
      expect([...starts].sort()).toEqual(tier === 1 ? [0, 6] : tier === 2 ? [1, 2, 3, 4, 5] : [1, 2, 3, 4, 5, 6]);
      expect(spots.size).toBe(tier + 1);
    }
  });

  it("speaks English and French and rolls new numbers for new seeds", () => {
    const shown = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const q = activity.generateQuestion(1, seed);
      const { presentation } = activity.toPresentation!(q, "en");
      shown.add(JSON.stringify(presentation));
      const fr = activity.toPresentation!(q, "fr").presentation;
      expect(JSON.stringify(fr)).not.toContain("undefined");
    }
    expect(shown.size).toBeGreaterThan(1);
  });
});
