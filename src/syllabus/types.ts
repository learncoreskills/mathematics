import type { SkillEnrichment } from "./enrichment.js";

export type { Lang } from "./enrichment.js";
import type { Lang } from "./enrichment.js";
export type Localized = Record<Lang, string>;
export type LevelId = "K" | "G1" | "G2" | "G3" | "G4" | "G5" | "G6";
export type TopicCode =
  | "NS" | "PV" | "OP" | "FL" | "NT" | "FR" | "RP" | "ALG"
  | "MEA" | "TIM" | "MON" | "GEO" | "POS" | "DAT" | "PRB" | "PSR";
export type SkillLabel = "introduce-only" | "bridge" | "explore";
export type ActivityDecision = "KEEP" | "TWEAK" | "REDESIGN";

export interface SyllabusLevel {
  id: LevelId;
  ageBand: string;
  gating: boolean;
  intro: Localized;
}
export interface SyllabusTopic {
  code: TopicCode;
  group: "Numbers" | "Other";
  name: Localized;
  description: Localized;
}
export interface SyllabusActivityLink {
  slug: string;
  role: "primary" | "reuse";
  status: "built" | "planned";
  exerciseKey?: string;
  decision?: ActivityDecision;
  regrade?: string;
  idea?: Localized;
}
export interface SyllabusSkill {
  /** 058-adsense-compliance (FR-027): original parent-facing text, per language it exists in. */
  enrichment?: Partial<Record<Lang, SkillEnrichment>>;
  id: string;
  level: LevelId;
  topic: TopicCode;
  order: number;
  title: Localized;
  description: Localized;
  referenceRows: string[];
  label?: SkillLabel;
  prerequisites: string[];
  activities: SyllabusActivityLink[];
}
export interface Syllabus {
  version: 1;
  levels: SyllabusLevel[];
  topics: SyllabusTopic[];
  skills: SyllabusSkill[];
}
