import { describe, expect, it } from "vitest";

import { catalogueSyllabus } from "../src/catalogue.js";
import mathSubjectEntry, { type MathSubjectModule } from "../src/index.js";
import { levelById, skillById, skillsForLevel, skillsForTopic, syllabus, topicByCode, topicsForLevel } from "../src/syllabus/index.js";

describe("syllabus dataset", () => {
  it("has the documented shape and is exposed by the module entry", async () => {
    expect(syllabus.skills.length).toBeGreaterThan(0);
    for (const skill of syllabus.skills) expect(skill.id && skill.level && skill.topic, skill.id).toBeTruthy();
    expect(((await mathSubjectEntry()) as MathSubjectModule).syllabus).toBe(catalogueSyllabus);
  });

  it("has non-empty en and fr text everywhere", () => {
    for (const level of syllabus.levels) expect(level.intro.fr.trim() && level.intro.en.trim()).toBeTruthy();
    for (const topic of syllabus.topics) expect(topic.name.fr && topic.description.fr).toBeTruthy();
    for (const skill of syllabus.skills) {
      expect(skill.title.en && skill.title.fr && skill.description.en && skill.description.fr, skill.id).toBeTruthy();
      expect(skill.title.fr.length, skill.id).toBeLessThanOrEqual(60);
    }
  });

  it("built links carry an exercise key; planned links carry en and fr ideas", async () => {
    const keys = new Set(((await mathSubjectEntry()) as MathSubjectModule).exercises.map((e) => e.key));
    for (const skill of syllabus.skills) {
      for (const link of skill.activities) {
        if (link.status === "built") {
          expect(keys.has(link.exerciseKey ?? ""), `${skill.id} ${link.slug}`).toBe(true);
          expect(link.idea).toBeUndefined();
        } else {
          expect(link.exerciseKey).toBeUndefined();
          expect(link.idea?.en && link.idea?.fr, `${skill.id} ${link.slug}`).toBeTruthy();
        }
      }
    }
  });

  it("answers the accessors", () => {
    expect(skillById("K-NS-1")?.level).toBe("K");
    expect(skillById("nope")).toBeUndefined();
    expect(skillsForLevel("G3").every((s) => s.level === "G3")).toBe(true);
    expect(skillsForTopic("K", "NS").length).toBeGreaterThan(0);
    expect(levelById("G6")?.gating).toBe(false);
    expect(topicByCode("FR")?.name.fr).toBeTruthy();
    const topics = topicsForLevel("K").map((t) => t.code);
    expect(new Set(topics)).toEqual(new Set(skillsForLevel("K").map((s) => s.topic)));
  });
});
