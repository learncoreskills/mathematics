import { describe, expect, it } from "vitest";

import { skillsReference, type SkillsFrameworkTier } from "../src/skillsReference.js";
import { skillsTitles } from "../src/skillsTitles.js";

const allTiers: SkillsFrameworkTier[] = ["K", "G1", "G2", "G3", "G4", "G5", "G6"];

describe("skillsTitles", () => {
  for (const lang of ["en", "fr"] as const) {
    for (const tier of allTiers) {
      it(`has one non-empty title per ${lang} ${tier} bullet, index-aligned`, () => {
        const titles = skillsTitles[lang][tier] ?? [];
        const bullets = skillsReference[lang][tier] ?? [];
        expect(titles).toHaveLength(bullets.length);
        titles.forEach((title, i) => {
          expect(title.trim(), `${lang} ${tier}[${i}]`).not.toBe("");
          expect(title.length, `${lang} ${tier}[${i}] too long`).toBeLessThanOrEqual(60);
        });
      });
    }
  }

  it("titles the first K skill", () => {
    expect(skillsTitles.fr.K?.[0]).toBe("Compter jusqu'à 30");
  });
});
