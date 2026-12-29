import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { buildSubjectsIndex } from "../scripts/buildSubjectsIndex.js";

describe("buildSubjectsIndex", () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "subjects-index-test-"));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("creates a fresh index when no current index exists", async () => {
    const manifestPath = join(dir, "manifest.json");
    await writeFile(
      manifestPath,
      JSON.stringify({ subjectId: "math", displayName: "Mathematics", competencyIds: ["a", "b"] }),
    );

    const index = await buildSubjectsIndex(join(dir, "missing-index.json"), manifestPath);

    expect(index.subjects).toEqual([
      { subjectId: "math", displayName: "Mathematics", competencyIds: ["a", "b"] },
    ]);
    expect(() => new Date(index.generatedAt).toISOString()).not.toThrow();
  });

  it("replaces only this subject's entry, preserving others", async () => {
    const currentIndexPath = join(dir, "index.json");
    await writeFile(
      currentIndexPath,
      JSON.stringify({
        subjects: [
          { subjectId: "math", displayName: "Old Math", competencyIds: ["stale"] },
          { subjectId: "reading", displayName: "Reading", competencyIds: ["r1"] },
        ],
        generatedAt: "2020-01-01T00:00:00.000Z",
      }),
    );
    const manifestPath = join(dir, "manifest.json");
    await writeFile(
      manifestPath,
      JSON.stringify({ subjectId: "math", displayName: "Mathematics", competencyIds: ["a", "b"] }),
    );

    const index = await buildSubjectsIndex(currentIndexPath, manifestPath);

    expect(index.subjects).toEqual(
      expect.arrayContaining([
        { subjectId: "math", displayName: "Mathematics", competencyIds: ["a", "b"] },
        { subjectId: "reading", displayName: "Reading", competencyIds: ["r1"] },
      ]),
    );
    expect(index.subjects).toHaveLength(2);
  });

  it("keeps the subject's address and its sea, so the main page can show it before loading it", async () => {
    const manifestPath = join(dir, "manifest.json");
    const sea = { id: "words", name: { en: "The Word Sea", fr: "La mer des mots" }, islands: [], creatures: [], groups: [] };
    await writeFile(manifestPath, JSON.stringify({ subjectId: "lit", displayName: "Words", competencyIds: [], folder: "words", sea, entryUrl: "/x.js" }));
    const index = await buildSubjectsIndex("", manifestPath);
    expect(index.subjects).toEqual([{ subjectId: "lit", displayName: "Words", competencyIds: [], folder: "words", sea }]);
  });

  it("throws when this subject's own manifest is missing", async () => {
    await expect(
      buildSubjectsIndex(join(dir, "missing-index.json"), join(dir, "missing-manifest.json")),
    ).rejects.toThrow(/manifest not found/);
  });
});
