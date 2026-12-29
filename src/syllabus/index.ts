/**
 * The detailed syllabus (057, 072): its types and lookups. The data is the catalogue
 * (catalogue/*.json), derived into this shape by src/catalogue.ts.
 */
import { catalogueSyllabus } from "../catalogue.js";
import type { LevelId, Syllabus, SyllabusLevel, SyllabusSkill, SyllabusTopic, TopicCode } from "./types.js";

export * from "./enrichment.js";
export type * from "./types.js";

export const syllabus: Syllabus = catalogueSyllabus;

const skillIndex = new Map(syllabus.skills.map((skill) => [skill.id, skill]));

/** The skill with this id (e.g. "G3-OP-1"), or undefined. */
export function skillById(id: string): SyllabusSkill | undefined {
  return skillIndex.get(id);
}

/** Skills of one level, in dataset order (topic, then order). */
export function skillsForLevel(level: LevelId): SyllabusSkill[] {
  return syllabus.skills.filter((skill) => skill.level === level);
}

/** Skills of one level and topic, in teaching order. */
export function skillsForTopic(level: LevelId, topic: TopicCode): SyllabusSkill[] {
  return syllabus.skills.filter((skill) => skill.level === level && skill.topic === topic);
}

/** Topics that have at least one skill in the level, in topic order (empty topics are not rendered). */
export function topicsForLevel(level: LevelId): SyllabusTopic[] {
  const present = new Set(skillsForLevel(level).map((skill) => skill.topic));
  return syllabus.topics.filter((topic) => present.has(topic.code));
}

export function levelById(id: LevelId): SyllabusLevel | undefined {
  return syllabus.levels.find((level) => level.id === id);
}

export function topicByCode(code: TopicCode): SyllabusTopic | undefined {
  return syllabus.topics.find((topic) => topic.code === code);
}
export * from "./slugAliases.js";
export { ALIAS_MAP } from "./aliasMap.js";
