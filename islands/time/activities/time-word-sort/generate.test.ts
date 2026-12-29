import { createRng, runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { timeRound, type TwLine } from "../../../../shared/world-games/timewords.js";
import activity from "./index";

const truth = (line: TwLine, now: number): string => {
  if (line.kind === "order") return line.a < line.b! ? "before" : "after";
  return line.a === now ? "now" : "later";
};

describe("time-word-sort", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "time-word-sort" }).failures).toEqual([]);
  });

  it("gives each sentence the time word that makes it true", () => {
    for (const tier of [1, 2, 3]) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const r = timeRound(createRng(seed), tier);
        expect(r.lines.length).toBe(tier + 1);
        for (const line of r.lines) {
          expect(line.word).toBe(truth(line, r.now));
          // Nothing in the past is ever called "now" or "later".
          if (line.kind === "when") expect(line.a).toBeGreaterThanOrEqual(r.now);
          seen.add(line.word);
        }
        if (tier < 3) {
          expect(r.path).toEqual([...r.path].sort((a, b) => a - b));
          expect(r.path).toContain(r.now);
          for (const line of r.lines) expect(r.path).toContain(line.a);
        } else {
          expect(r.path).toEqual([]);
        }
        expect(r.lines.filter((l) => l.word === "now").length).toBeLessThanOrEqual(1);
      }
      expect([...seen].sort()).toEqual(["after", "before", "later", "now"]);
    }
  });

  it("practises both now and later on each of the first two tiers, from the first rounds on", () => {
    for (const tier of [1, 2]) {
      const said = [1, 2].flatMap((seed) =>
        timeRound(createRng(seed), tier)
          .lines.filter((l) => l.kind === "when")
          .map((l) => l.word),
      );
      expect(said.sort()).toEqual(["later", "now"]);
    }
  });

  it("keeps every before/after sentence inside one day, in both languages", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const [lang, today] of [["en", "Today, "], ["fr", "Aujourd'hui, "]] as const) {
          const { scene } = activity.toPresentation!(q, lang).presentation as unknown as { scene: { lines: { kind: string; lead: string }[] } };
          for (const line of scene.lines.filter((l) => l.kind === "order")) expect(line.lead.startsWith(today)).toBe(true);
        }
      }
    }
  });

  it("accepts its own correct answer and refuses every other set of words", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { correctAnswer } = activity.toPresentation!(q, "en");
        expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
        for (const wrong of Object.keys(q["misconception"] as Record<string, string>)) {
          expect(activity.validateAnswer(q, wrong).correct).toBe(false);
        }
      }
    }
  });

  it("speaks English and French with every key filled in", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toContain("§");
          expect(shown).not.toContain("undefined");
        }
      }
    }
  });
});
