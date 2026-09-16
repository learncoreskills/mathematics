import { describe, expect, it } from "vitest";

import mathSubjectEntry from "../src/index.js";
import { allCompetencies } from "../src/curriculum.js";

describe("mathSubjectEntry", () => {
  it("resolves to a SubjectModule whose subjectId is 'math'", async () => {
    const mod = await mathSubjectEntry();
    expect(mod.subjectId).toBe("math");
  });

  it("exposes competencies as a superset consistent with the manifest's competencyIds summary", async () => {
    const mod = await mathSubjectEntry();
    const competencyIds = mod.competencies.map((c) => c.id);
    for (const competency of allCompetencies) {
      expect(competencyIds).toContain(competency.id);
    }
  });

  it("register() is idempotent: calling it twice produces no error", async () => {
    const mod = await mathSubjectEntry();
    expect(() => mod.register()).not.toThrow();
    expect(() => mod.register()).not.toThrow();
  });

  it("plugins is non-empty and every plugin's competencyIds resolve against competencies", async () => {
    const mod = await mathSubjectEntry();
    expect(mod.plugins.length).toBeGreaterThan(0);
    const competencyIds = new Set(mod.competencies.map((c) => c.id));
    for (const plugin of mod.plugins) {
      for (const id of plugin.competencyIds) {
        expect(competencyIds.has(id)).toBe(true);
      }
    }
  });
});
