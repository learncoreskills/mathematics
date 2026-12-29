import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("preschool-days-in-order", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-days-in-order" }).failures).toEqual([]);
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

  it("lays the week out in order around the given stones, at every tier", () => {
    for (const tier of [1, 2, 3]) {
      const starts = new Set<number>();
      const anchors = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { path, tiles } = q["payload"] as { path: { id: string }[]; tiles: { id: string }[] };
        const week = q.correctId!.split(",").map(Number);
        expect(new Set(week).size).toBe(7);
        week.forEach((d, i) => expect(d).toBe((week[0]! + i) % 7));
        const given = path.flatMap((s, i) => (s.id ? [i] : []));
        for (const i of given) expect(Number(path[i]!.id)).toBe(week[i]);
        // the stones and the pile together hold each day once
        expect([...given.map((i) => path[i]!.id), ...tiles.map((t) => t.id)].sort()).toEqual(["0", "1", "2", "3", "4", "5", "6"]);
        const missing = week.filter((_, i) => !path[i]!.id).map(String);
        expect(tiles.map((t) => t.id)).not.toEqual(missing);
        if (tier === 1) {
          expect(given).toEqual([0, 1, 2]);
          expect([0, 6]).toContain(week[0]);
        } else if (tier === 2) {
          expect(given).toEqual([0]);
          expect(week[0]).toBeGreaterThanOrEqual(1);
          expect(week[0]).toBeLessThanOrEqual(5);
        } else {
          expect(given).toHaveLength(1);
          expect(given[0]).toBeGreaterThanOrEqual(2);
          expect(given[0]).toBeLessThanOrEqual(5);
          anchors.add(given[0]!);
        }
        starts.add(week[0]!);
      }
      expect(starts.size).toBe(tier === 1 ? 2 : tier === 2 ? 5 : 7);
      if (tier === 3) expect(anchors.size).toBe(4);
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
