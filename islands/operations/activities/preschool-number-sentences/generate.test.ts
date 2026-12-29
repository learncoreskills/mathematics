import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Story {
  join: boolean;
  left: number;
  right: number;
}

/** The sentence a child reads from a picture, worked out from what is drawn. */
function sentenceOf(mode: string, { join, left, right }: Story): string {
  if (mode === "after") return right > left ? `${left}+${right - left}` : `${left}-${left - right}`;
  return join ? `${left}+${right}` : `${left + right}-${right}`;
}

const valueOf = (id: string): number => {
  const [a, b] = id.split(/[+-]/).map(Number) as [number, number];
  return id.includes("+") ? a + b : a - b;
};

describe("preschool-number-sentences", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-number-sentences" }).failures).toEqual([]);
  });

  it("has exactly one right set of lines, matching the pictures, within the tier's range", () => {
    for (const tier of [1, 2, 3]) {
      const signs = new Set<string>();
      const spots = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const scene = activity.toPresentation!(q, "en").presentation.scene as unknown as { mode: string; stories: Story[]; sentences: { id: string; label: string }[] };
        const want = scene.stories.map((s) => sentenceOf(scene.mode, s));
        expect(scene.mode).toBe(tier === 3 ? "after" : "move");
        expect(q.correctId).toBe(want.join(";"));
        expect(new Set(want).size).toBe(3);
        expect(scene.sentences.length).toBe(tier === 1 ? 3 : 4);
        expect(new Set(scene.sentences.map((s) => s.id)).size).toBe(scene.sentences.length);
        for (const s of scene.sentences) {
          expect(s.label.endsWith(`= ${valueOf(s.id)}`)).toBe(true);
          const top = Math.max(Number.parseInt(s.id, 10), valueOf(s.id));
          expect(valueOf(s.id)).toBeGreaterThanOrEqual(1);
          expect(top).toBeLessThanOrEqual(tier === 1 ? 5 : 10);
          if (tier > 1) expect(top).toBeGreaterThanOrEqual(6);
        }
        signs.add(want.map((id) => (id.includes("+") ? "+" : "-")).join(""));
        spots.add(scene.sentences.findIndex((s) => s.id === want[0]));
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        expect(activity.validateAnswer(q, [...want].reverse().join(";")).correct).toBe(false);
      }
      // Both signs in every round, in every order, and no sentence place belongs to a story.
      expect(signs.size).toBe(6);
      expect(spots.size).toBeGreaterThanOrEqual(3);
    }
  });

  it("never offers a turnaround pair, and draws shore animals only", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const scene = activity.toPresentation!(q, "en").presentation.scene as unknown as { stories: { icon: string }[]; sentences: { id: string }[] };
        const ids = scene.sentences.map((s) => s.id);
        for (const id of ids) {
          const [a, b] = id.split("+");
          if (b !== undefined && a !== b) expect(ids).not.toContain(`${b}+${a!}`);
        }
        for (const { icon } of scene.stories) expect(["🦀", "🐢", "🦆", "🐸"]).toContain(icon);
      }
    }
  });

  it("puts every tier 3 start and end on two sentences, so one picture never settles a story", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const q = activity.generateQuestion(3, seed);
      const scene = activity.toPresentation!(q, "en").presentation.scene as unknown as { stories: Story[]; sentences: { id: string }[] };
      for (const { left, right } of scene.stories) {
        expect(scene.sentences.filter((s) => Number.parseInt(s.id, 10) === left).length).toBe(2);
        expect(scene.sentences.filter((s) => valueOf(s.id) === right).length).toBe(2);
      }
    }
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 10; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toContain("undefined");
          expect(shown).not.toContain("§");
        }
      }
    }
  });
});
