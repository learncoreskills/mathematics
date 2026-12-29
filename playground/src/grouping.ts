import type { DiscoveredActivity } from "../../src/discoverCore.js";

/** The slice of `catalogue/subject.json` and `catalogue/<level>.json` the playground reads. */
export interface CatalogueSubject {
  topics?: { code: string; order?: number; title?: { en?: string; fr?: string } }[];
}
export interface CatalogueLevel {
  skills?: { topic: string; activities?: { activity: string }[] }[];
}

export interface ActivityGroup {
  /** Topic code, or "unlisted". */
  key: string;
  title: string;
  activities: DiscoveredActivity[];
}

export const UNLISTED_KEY = "unlisted";

/**
 * Groups discovered activities by the catalogue topic of the first skill that lists them. Activities no
 * entry references (or all of them while the catalogue does not exist yet) go to "Unlisted".
 */
export function groupByTopic(
  activities: DiscoveredActivity[],
  subject: CatalogueSubject | undefined,
  levels: CatalogueLevel[],
  lang: "en" | "fr" = "en",
): ActivityGroup[] {
  const topicOf = new Map<string, string>();
  for (const level of levels) {
    for (const skill of level.skills ?? []) {
      for (const entry of skill.activities ?? []) if (!topicOf.has(entry.activity)) topicOf.set(entry.activity, skill.topic);
    }
  }
  const topics = [...(subject?.topics ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const groups: ActivityGroup[] = topics.map((t) => ({
    key: t.code,
    title: t.title?.[lang] ?? t.title?.en ?? t.code,
    activities: [],
  }));
  const unlisted: ActivityGroup = { key: UNLISTED_KEY, title: "Unlisted", activities: [] };
  for (const activity of activities) {
    const code = topicOf.get(activity.id);
    const group = code === undefined ? undefined : groups.find((g) => g.key === code);
    (group ?? unlisted).activities.push(activity);
  }
  return [...groups.filter((g) => g.activities.length > 0), ...(unlisted.activities.length > 0 ? [unlisted] : [])];
}
