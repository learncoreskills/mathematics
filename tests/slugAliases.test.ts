import { beforeAll, describe, expect, it } from "vitest";

import mathSubjectEntry, { type MathSubjectModule } from "../src/index.js";
import { ACTIVITY_IDS } from "../src/syllabus/activityIds.js";
import { SLUG_ALIASES, exerciseKeyForSlug, resolveSlugAlias } from "../src/syllabus/slugAliases.js";

let mathExercises: MathSubjectModule["exercises"] = [];
beforeAll(async () => {
  mathExercises = ((await mathSubjectEntry()) as MathSubjectModule).exercises;
});

describe("slug aliases (066)", () => {
  it("maps the retired rounding slug to the tens slug", () => {
    expect(resolveSlugAlias("syllabus-g3-rounds-to-nearest-10-and-100")).toBe("syllabus-g3-rounds-to-nearest-10");
  });

  it("leaves other slugs unchanged", () => {
    expect(resolveSlugAlias("digit-slide")).toBe("digit-slide");
  });

  it("every alias target is a built slug backed by a registered exercise, and no alias points at itself or loops", () => {
    const keys = new Set(mathExercises.map((e) => e.key));
    for (const [old, target] of Object.entries(SLUG_ALIASES)) {
      expect(old).not.toBe(target);
      expect(SLUG_ALIASES[target], `${old} chains`).toBeUndefined();
      expect(ACTIVITY_IDS[target], target).toBeDefined();
      expect(keys.has(ACTIVITY_IDS[target]!), target).toBe(true);
    }
  });

  it("resolves an old slug to the exercise key of its replacement", () => {
    expect(exerciseKeyForSlug("syllabus-g3-rounds-to-nearest-10-and-100")).toBe("syllabus-g3-rounds-to-nearest-10");
  });

  it("the retired slug is no longer a registered exercise", () => {
    expect(mathExercises.some((e) => e.key === "syllabus-g3-rounds-to-nearest-10-and-100")).toBe(false);
  });
});
