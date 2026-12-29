import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, beforeAll, describe, expect, it } from "vitest";

const rootDir = fileURLToPath(new URL("..", import.meta.url));
const scriptPath = resolve(rootDir, "scripts/build-subjects-index.ts");
const outputIndexPath = resolve(rootDir, "dist-subjects-index/index.json");

interface SubjectManifestSummary {
  subjectId: string;
  displayName: string;
  competencyIds: string[];
}

interface SubjectsIndex {
  subjects: SubjectManifestSummary[];
  generatedAt: string;
}

let tmpDir: string;

/**
 * Unit tests for T037 (029-independent-deployment): the top-level `distrib/subjects/index.json`
 * generation must MERGE with whatever index is already published, not overwrite it — so a
 * mathematics-only redeploy never clobbers a future second subject's entry (FR-002).
 */
describe("build-subjects-index.ts", () => {
  beforeAll(() => {
    // dist/manifest.json is a prerequisite this script reads; the manifest test (T029) already
    // exercises the real build, so a plain build here (without re-asserting manifest shape) is
    // enough setup for these merge-behavior tests.
    execFileSync("npm", ["run", "build"], { cwd: rootDir, stdio: "inherit", shell: process.platform === "win32" });
  }, 600_000); // a whole build, next to the rest of the suite

  afterEach(() => {
    if (tmpDir) rmSync(tmpDir, { recursive: true, force: true });
    delete process.env.EXISTING_INDEX_PATH;
  });

  function runScript(): SubjectsIndex {
    execFileSync("node", ["--experimental-strip-types", scriptPath], {
      cwd: rootDir,
      stdio: "inherit",
      env: process.env,
    });
    return JSON.parse(readFileSync(outputIndexPath, "utf-8")) as SubjectsIndex;
  }

  it("starts from an empty subjects list when no existing index is given (first-ever publish)", () => {
    delete process.env.EXISTING_INDEX_PATH;
    const index = runScript();

    expect(index.subjects).toHaveLength(1);
    expect(index.subjects[0]?.subjectId).toBe("math");
    expect(index.subjects[0]?.displayName).toBe("Mathematics");
    expect(index.subjects[0]?.competencyIds.length).toBeGreaterThan(0);
    expect(() => new Date(index.generatedAt).toISOString()).not.toThrow();
  });

  it("starts from an empty subjects list when the existing index path does not exist", () => {
    tmpDir = mkdtempSync(join(tmpdir(), "subjects-index-test-"));
    process.env.EXISTING_INDEX_PATH = join(tmpDir, "does-not-exist.json");

    const index = runScript();

    expect(index.subjects).toHaveLength(1);
    expect(index.subjects[0]?.subjectId).toBe("math");
  });

  it("preserves another subject's existing entry untouched (no clobbering)", () => {
    tmpDir = mkdtempSync(join(tmpdir(), "subjects-index-test-"));
    const existingPath = join(tmpDir, "index.json");
    const existing: SubjectsIndex = {
      subjects: [
        {
          subjectId: "spelling",
          displayName: "Spelling",
          competencyIds: ["spelling.fake.competency"],
        },
      ],
      generatedAt: "2020-01-01T00:00:00.000Z",
    };
    writeFileSync(existingPath, JSON.stringify(existing));
    process.env.EXISTING_INDEX_PATH = existingPath;

    const index = runScript();

    expect(index.subjects).toHaveLength(2);
    const spelling = index.subjects.find((s) => s.subjectId === "spelling");
    expect(spelling).toEqual(existing.subjects[0]);
    const math = index.subjects.find((s) => s.subjectId === "math");
    expect(math?.subjectId).toBe("math");
  });

  it("replaces mathematics' own prior entry on redeploy rather than duplicating it", () => {
    tmpDir = mkdtempSync(join(tmpdir(), "subjects-index-test-"));
    const existingPath = join(tmpDir, "index.json");
    const existing: SubjectsIndex = {
      subjects: [
        { subjectId: "math", displayName: "Mathematics (stale)", competencyIds: ["stale.id"] },
      ],
      generatedAt: "2020-01-01T00:00:00.000Z",
    };
    writeFileSync(existingPath, JSON.stringify(existing));
    process.env.EXISTING_INDEX_PATH = existingPath;

    const index = runScript();

    const mathEntries = index.subjects.filter((s) => s.subjectId === "math");
    expect(mathEntries).toHaveLength(1);
    expect(mathEntries[0]?.displayName).toBe("Mathematics");
    expect(mathEntries[0]?.competencyIds).not.toEqual(["stale.id"]);
  });

  it("writes to dist-subjects-index/index.json", () => {
    delete process.env.EXISTING_INDEX_PATH;
    runScript();
    expect(existsSync(outputIndexPath)).toBe(true);
  });
});
