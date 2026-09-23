import { describe, expect, it } from "vitest";

import { skillsReference, type SkillsFrameworkTier } from "../src/skillsReference.js";

/**
 * 030-math-skills-reference-migration: validates the invariants data-model.md documents for
 * `MathematicsSkillsReference` — the same invariants the original framework file's header comment
 * already asserted (skillsFrameworkSkills.ts): a tier present in one language must be present in
 * the other with the same array length/order (index-aligned translation pairs, subjectSyllabus.ts
 * depends on this), and no tier array may be present-but-empty.
 */
describe("skillsReference", () => {
  const allTiers: SkillsFrameworkTier[] = ["P", "G1", "G2", "G3", "G4", "G5"];

  it("has every tier present in en also present in fr, with the same array length and order", () => {
    for (const tier of allTiers) {
      const enTier = skillsReference.en[tier];
      const frTier = skillsReference.fr[tier];
      expect(Boolean(frTier)).toBe(Boolean(enTier));
      if (enTier && frTier) {
        expect(frTier).toHaveLength(enTier.length);
      }
    }
  });

  it("has every tier present in fr also present in en", () => {
    for (const tier of allTiers) {
      const enTier = skillsReference.en[tier];
      const frTier = skillsReference.fr[tier];
      expect(Boolean(enTier)).toBe(Boolean(frTier));
    }
  });

  it("never has a tier array that is present-but-empty, in either language", () => {
    for (const tier of allTiers) {
      if (skillsReference.en[tier]) {
        expect(skillsReference.en[tier]!.length).toBeGreaterThan(0);
      }
      if (skillsReference.fr[tier]) {
        expect(skillsReference.fr[tier]!.length).toBeGreaterThan(0);
      }
    }
  });

  it("defines all six tiers (P, G1-G5), matching the current framework content", () => {
    expect(Object.keys(skillsReference.en).sort()).toEqual([...allTiers].sort());
    expect(Object.keys(skillsReference.fr).sort()).toEqual([...allTiers].sort());
  });
});
