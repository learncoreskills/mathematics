/**
 * The subject's structure as data (spec 072): `catalogue/subject.json` (levels, topics) and one
 * `catalogue/<level>.json` per level (skills and the activities attached to each). `syllabus` is
 * derived from it in the same shape `src/syllabus/index.ts` exposes, so the app is unchanged.
 */
import subjectJson from "../catalogue/subject.json" with { type: "json" };
import catK from "../catalogue/K.json" with { type: "json" };
import catG1 from "../catalogue/G1.json" with { type: "json" };
import catG2 from "../catalogue/G2.json" with { type: "json" };
import catG3 from "../catalogue/G3.json" with { type: "json" };
import catG4 from "../catalogue/G4.json" with { type: "json" };
import catG5 from "../catalogue/G5.json" with { type: "json" };
import catG6 from "../catalogue/G6.json" with { type: "json" };
import { ACTIVITY_IDS } from "./syllabus/activityIds.js";
import type { SkillEnrichment } from "./syllabus/enrichment.js";
import type {
  ActivityDecision, Lang, LevelId, Localized, Syllabus, SyllabusActivityLink, SyllabusSkill, SkillLabel, TopicCode,
} from "./syllabus/types.js";

export interface CatalogueLevel {
  id: LevelId;
  ageBand: string;
  gating: boolean;
  order: number;
  intro: Localized;
}
export interface CatalogueTopic {
  code: TopicCode;
  order: number;
  group: "Numbers" | "Other";
  title: Localized;
  intro: Localized;
}
export interface CatalogueSubject {
  subjectId: string;
  catalogueVersion: number;
  levels: CatalogueLevel[];
  topics: CatalogueTopic[];
}
export interface CatalogueEntry {
  activity: string;
  role: "primary" | "reuse";
  order: number;
  status?: "built" | "planned";
  decision?: ActivityDecision;
  regrade?: string;
  idea?: Localized;
  tier?: number;
  settings?: Record<string, unknown>;
  overrides?: { questionCount?: number; timeLimitMs?: number };
}
export interface CatalogueSkill {
  id: string;
  topic: TopicCode;
  order: number;
  competencyId?: string;
  referenceRows: string[];
  label?: SkillLabel;
  title: Localized;
  description: Localized;
  prerequisites: string[];
  enrichment?: Partial<Record<Lang, SkillEnrichment>>;
  activities: CatalogueEntry[];
}
export interface CatalogueLevelFile {
  level: LevelId;
  skills: CatalogueSkill[];
}
export interface CatalogueData {
  subject: CatalogueSubject;
  levels: CatalogueLevelFile[];
}

function entryToLink(entry: CatalogueEntry): SyllabusActivityLink {
  const link: SyllabusActivityLink = { slug: entry.activity, role: entry.role, status: entry.status ?? "built" };
  if (link.status === "built") {
    // the same fallback as resolve.ts, so a new activity needs no entry in ACTIVITY_IDS
    link.exerciseKey = ACTIVITY_IDS[entry.activity] ?? entry.activity;
  } else {
    link.idea = entry.idea ?? { en: "", fr: "" };
  }
  if (entry.decision) link.decision = entry.decision;
  if (entry.regrade) link.regrade = entry.regrade;
  return link;
}

function toSkill(level: LevelId, skill: CatalogueSkill): SyllabusSkill {
  const out: SyllabusSkill = {
    id: skill.id,
    level,
    topic: skill.topic,
    order: skill.order,
    title: skill.title,
    description: skill.description,
    referenceRows: skill.referenceRows,
    prerequisites: skill.prerequisites,
    activities: [...skill.activities].sort((a, b) => a.order - b.order).map(entryToLink),
  };
  if (skill.label) out.label = skill.label;
  if (skill.enrichment && Object.keys(skill.enrichment).length > 0) out.enrichment = skill.enrichment;
  return out;
}

/** The `Syllabus` the app reads, built from catalogue data: levels, topics, then skills by level, topic (file order) and skill order. */
export function deriveSyllabus(data: CatalogueData): Syllabus {
  const levels = [...data.subject.levels].sort((a, b) => a.order - b.order);
  const topics = [...data.subject.topics].sort((a, b) => a.order - b.order);
  const skills: SyllabusSkill[] = [];
  for (const level of levels) {
    const file = data.levels.find((f) => f.level === level.id);
    const list = file?.skills ?? [];
    // Topics keep the order they first appear in the level file (it differs per level); skills inside a topic follow `order`.
    const rank = new Map<string, number>();
    for (const skill of list) if (!rank.has(skill.topic)) rank.set(skill.topic, rank.size);
    const sorted = [...list].sort((a, b) => rank.get(a.topic)! - rank.get(b.topic)! || a.order - b.order);
    skills.push(...sorted.map((skill) => toSkill(level.id, skill)));
  }
  return {
    version: 1,
    levels: levels.map((l) => ({ id: l.id, ageBand: l.ageBand, gating: l.gating, intro: l.intro })),
    topics: topics.map((t) => ({ code: t.code, group: t.group, name: t.title, description: t.intro })),
    skills,
  };
}

export const catalogueData: CatalogueData = {
  subject: subjectJson as unknown as CatalogueSubject,
  levels: [catK, catG1, catG2, catG3, catG4, catG5, catG6] as unknown as CatalogueLevelFile[],
};

export const catalogueSyllabus: Syllabus = deriveSyllabus(catalogueData);
