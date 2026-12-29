import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeTags, SOLID_NAMES, type Exhibit, type Look, type SolidName } from "../../../../shared/world-games/nametags";
import activity from "./index";

/** What each everyday thing is, written out here so the generator is checked against it. */
const IS: Record<Exclude<Look, "plain">, SolidName> = {
  dice: "cube", block: "cube", ball: "sphere", orange: "sphere", can: "cylinder", drum: "cylinder", log: "cylinder", hat: "cone", wafer: "cone",
};

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, things: (q["payload"] as { things: Exhibit[] }).things };
};
const rightNames = (things: Exhibit[]): Record<string, SolidName> => Object.fromEntries(things.map((t) => [t.id, t.solid]));

describe("preschool-name-the-thing", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-name-the-thing" }).failures).toEqual([]);
  });

  it("shows things that really are the solid they are judged as", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 150; seed++) {
        const { things } = roll(tier, seed);
        for (const t of things) {
          if (t.look !== "plain") expect(t.solid, `${tier}/${seed} ${t.look}`).toBe(IS[t.look]);
          if (t.solid === "cube" || t.solid === "sphere") expect(t.w).toBe(t.h);
        }
      }
    }
  });

  it("accepts only the right name on every solid", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 60; seed++) {
        const { q, things } = roll(tier, seed);
        const right = rightNames(things);
        expect(activity.validateAnswer(q, judgeTags(things, right)).correct).toBe(true);
        for (const t of things) {
          for (const other of SOLID_NAMES.filter((s) => s !== t.solid)) {
            const verdict = judgeTags(things, { ...right, [t.id]: other });
            expect(activity.validateAnswer(q, verdict).correct).toBe(false);
            expect(q["optionIds"]).toContain(verdict);
          }
        }
      }
    }
  });

  it("grows harder, asks all four names at every tier and leaves no name to guess", () => {
    for (const tier of [1, 2, 3]) {
      const seen = new Set<SolidName>();
      let repeats = 0;
      let missing = 0;
      for (let seed = 1; seed <= 150; seed++) {
        const { things } = roll(tier, seed);
        expect(things).toHaveLength(tier + 2);
        const kinds = things.map((t) => t.solid);
        kinds.forEach((k) => seen.add(k));
        expect(new Set(kinds).size).toBeGreaterThanOrEqual(tier === 1 ? 2 : 3);
        if (new Set(kinds).size < kinds.length) repeats++;
        if (new Set(kinds).size < 4) missing++;
        expect(things.every((t) => (t.look === "plain") === (tier === 1)) || tier === 3).toBe(true);
      }
      expect(seen.size).toBe(4);
      expect(repeats).toBeGreaterThan(20);
      expect(missing).toBeGreaterThan(20);
    }
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const { q } = roll(tier, seed);
        for (const lang of ["en", "fr"] as const) expect(JSON.stringify(activity.toPresentation!(q, lang).presentation)).not.toMatch(/undefined|NaN|§/);
      }
    }
  });
});
