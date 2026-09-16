import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { buildManifest } from "../scripts/build-manifest.js";
import { allCompetencies } from "../src/curriculum.js";

describe("buildManifest", () => {
  it("produces a manifest conforming to SubjectManifest", async () => {
    const manifest = await buildManifest();
    expect(manifest.subjectId).toBe("math");
    expect(manifest.contractVersion).toMatch(/^\d+\.\d+\.\d+$/);
    expect(manifest.displayName).toBe("Mathematics");
    expect(manifest.competencyIds.length).toBeGreaterThan(0);
    expect(new Set(manifest.competencyIds).size).toBe(manifest.competencyIds.length);
    expect(() => new Date(manifest.builtAt).toISOString()).not.toThrow();
  });

  it("competencyIds matches the union of every moved package's competencies", async () => {
    const manifest = await buildManifest();
    const expectedIds = allCompetencies.map((c) => c.id).sort();
    expect([...manifest.competencyIds].sort()).toEqual(expectedIds);
  });

  it("writes manifest.json to dist/", async () => {
    await buildManifest();
    const raw = await readFile(join(import.meta.dirname, "..", "dist", "manifest.json"), "utf-8");
    const parsed = JSON.parse(raw);
    expect(parsed.subjectId).toBe("math");
  });
});
