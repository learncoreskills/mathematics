/**
 * Compatibility adapter (057-detailed-syllabus-migration, one release): short row titles, one per
 * `skillsReference` bullet (index-aligned), computed from the `syllabus` dataset over tiers K, G1–G6.
 */
import type { SkillsFrameworkTier } from "./skillsReference.js";
import { syllabus } from "./syllabus/index.js";

export interface MathematicsSkillsTitles {
  en: Partial<Record<SkillsFrameworkTier, string[]>>;
  fr: Partial<Record<SkillsFrameworkTier, string[]>>;
}

function titles(lang: "en" | "fr"): Partial<Record<SkillsFrameworkTier, string[]>> {
  const out: Partial<Record<SkillsFrameworkTier, string[]>> = {};
  for (const skill of syllabus.skills) (out[skill.level] ??= []).push(skill.title[lang]);
  return out;
}

export const skillsTitles: MathematicsSkillsTitles = { en: titles("en"), fr: titles("fr") };
