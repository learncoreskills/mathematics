/**
 * Compatibility adapter (057-detailed-syllabus-migration, one release): the former hardcoded
 * skills-reference text, now computed from the `syllabus` dataset over tiers K, G1–G6.
 * Each bullet is a skill's description, in dataset order. `skillReferenceIds[tier][i]` is that
 * skill's id (e.g. "G3-OP-1"). Prefer reading `syllabus` directly; this goes away next release.
 */
import { syllabus, type LevelId } from "./syllabus/index.js";

export type SkillsFrameworkTier = LevelId;

export interface MathematicsSkillsReference {
  en: Partial<Record<SkillsFrameworkTier, string[]>>;
  fr: Partial<Record<SkillsFrameworkTier, string[]>>;
}

function byTier(pick: (skill: (typeof syllabus.skills)[number]) => string): Partial<Record<SkillsFrameworkTier, string[]>> {
  const out: Partial<Record<SkillsFrameworkTier, string[]>> = {};
  for (const skill of syllabus.skills) (out[skill.level] ??= []).push(pick(skill));
  return out;
}

/** Skill id for each bullet, index-aligned with `skillsReference`. */
export const skillReferenceIds: Record<SkillsFrameworkTier, string[]> = {
  K: [], G1: [], G2: [], G3: [], G4: [], G5: [], G6: [],
  ...byTier((skill) => skill.id),
};

export const skillsReference: MathematicsSkillsReference = {
  en: byTier((skill) => skill.description.en),
  fr: byTier((skill) => skill.description.fr),
};
