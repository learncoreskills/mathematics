import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("abc-parade", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "abc-parade" }).failures).toEqual([]);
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

  it("continues every ABB or ABC line and gives it the dance of the same shape", () => {
    // Which places of a round hold the same thing: "frog cat cat" and "clap stomp stomp" are both 0,1,1.
    const shape = (round: string[]): string => round.map((x) => round.indexOf(x)).join("");
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const scene = activity.toPresentation!(q, "en").presentation.scene as unknown as {
          add: number;
          lines: { shown: string[]; pads: string[] }[];
          dances: { id: string; moves: { name: string }[] }[];
        };
        const parts = q.correctId!.split("|");
        expect(parts).toHaveLength(scene.lines.length);
        scene.lines.forEach((line, i) => {
          const [added, dance] = parts[i]!.split(":") as [string, string];
          const all = [...line.shown, ...added.split(".")];
          expect(added.split(".")).toHaveLength(scene.add);
          expect(all.every((x, k) => x === all[k % 3])).toBe(true);
          expect(["011", "012"]).toContain(shape(all.slice(0, 3)));
          const fitting = scene.dances.filter((d) => shape(d.moves.map((m) => m.name)) === shape(all.slice(0, 3)));
          expect(fitting.map((d) => d.id)).toEqual([dance]);
          expect(line.pads).toHaveLength(3);
          for (const x of all) expect(line.pads).toContain(x);
        });
      }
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
