import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Payload = { beats: { kind: "start" | "come" | "go"; n: number }[]; pictures: boolean };

const TIERS = [1, 2, 3] as const;

describe("preschool-solve-it", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-solve-it" }).failures).toEqual([]);
  });

  it("wants the hands to follow every part of the story, and the number it ends with", () => {
    for (const tier of TIERS) {
      const shapes = new Set<string>();
      const answers = new Map<number, number>();
      for (let seed = 1; seed <= 600; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { beats, pictures } = q["payload"] as Payload;
        shapes.add(beats.map((b) => b.kind).join(" "));
        let now = 0;
        const totals = beats.map(({ kind, n }) => (now += kind === "go" ? -n : n));
        const right = `${totals.join("-")}n${String(now)}`;
        expect(q.correctId).toBe(right);
        expect(activity.validateAnswer(q, right).correct).toBe(true);
        expect(activity.validateAnswer(q, `${totals.join("-")}n${String(now + 1)}`).correct).toBe(false);
        // The right number with hands that never showed the story is not enough.
        expect(activity.validateAnswer(q, `${totals.map(() => 0).join("-")}n${String(now)}`).correct).toBe(false);
        for (const t of totals) expect(t >= 1 && t <= (tier === 1 ? 5 : 10)).toBe(true);
        expect(beats.length).toBe(tier === 3 ? 3 : 2);
        expect(pictures).toBe(tier === 1);
        // The last number said is never the answer.
        expect(now).not.toBe(beats.at(-1)!.n);
        const ids = q["optionIds"] as string[];
        expect(new Set(ids).size).toBe(ids.length);
        answers.set(now, (answers.get(now) ?? 0) + 1);
      }
      expect([...shapes].sort()).toEqual(tier === 3 ? ["start come go", "start go come"] : ["start come", "start go"]);
      expect(Math.max(...answers.values())).toBeLessThan(600 * 0.4);
    }
  });

  it("speaks English and French with every word filled in", () => {
    for (const tier of TIERS) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toMatch(/undefined|§|\{[abc]\}|fh\.|q\.hands|ui\.title/);
        }
      }
    }
  });
});
