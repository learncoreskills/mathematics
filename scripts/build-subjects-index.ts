/**
 * Regenerates the top-level `distrib/subjects/index.json` (`SubjectsIndex`,
 * 029-independent-deployment T037) that the framework's `fetchSubjectsIndex()`
 * (app/apps/web/src/domain/session/subjectsIndex.ts) reads on shell startup.
 *
 * This is deliberately a MERGE, not an overwrite: `subjects/index.json` is a top-level path
 * shared by every subject's deploy job (FR-002's "any number of independently deployed
 * subjects"), so a mathematics-only redeploy must upsert only mathematics' own entry, leaving any
 * other subject's entry already present in the currently-published index untouched. The caller
 * (T036's deploy job) passes the currently-published index's path (if `distrib` has one already)
 * via EXISTING_INDEX_PATH; its absence (first-ever publish) is not an error — this script starts
 * from an empty subjects list in that case.
 *
 * Run as: node --experimental-strip-types scripts/build-subjects-index.ts
 * Reads: dist/manifest.json (this subject's own just-built SubjectManifest, from build-manifest.ts)
 * Reads (optional): EXISTING_INDEX_PATH env var — path to the currently-published subjects/index.json
 * Writes: dist-subjects-index/index.json (T036's deploy job publishes this as subjects/index.json,
 *   a sibling of — not nested inside — subjects/math/, so it never collides with this subject's
 *   own manifest.json/bundle published at subjects/math/*).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import type { SubjectManifest } from "@learncoreskills/subject-contract";

const rootDir = fileURLToPath(new URL("..", import.meta.url));

/** Summary fields only — matches SubjectManifestSummary
 *  (app/apps/web/src/domain/session/subjectsIndex.ts), contracts/subject-contract.md §1. */
interface SubjectManifestSummary {
  subjectId: string;
  displayName: string;
  competencyIds: string[];
}

interface SubjectsIndex {
  subjects: SubjectManifestSummary[];
  generatedAt: string;
}

function readExistingIndex(existingIndexPath: string | undefined): SubjectsIndex {
  if (!existingIndexPath || !existsSync(existingIndexPath)) {
    return { subjects: [], generatedAt: new Date().toISOString() };
  }
  const raw = readFileSync(existingIndexPath, "utf-8");
  return JSON.parse(raw) as SubjectsIndex;
}

function readOwnManifest(): SubjectManifest {
  const manifestPath = resolve(rootDir, "dist/manifest.json");
  return JSON.parse(readFileSync(manifestPath, "utf-8")) as SubjectManifest;
}

function upsertSubject(index: SubjectsIndex, manifest: SubjectManifest): SubjectsIndex {
  const summary: SubjectManifestSummary = {
    subjectId: manifest.subjectId,
    displayName: manifest.displayName,
    competencyIds: manifest.competencyIds,
  };
  // Replace this subject's own entry if present (redeploy/update), otherwise append — every
  // OTHER subject's entry (a different subjectId) passes through unchanged, per FR-002.
  const subjects = index.subjects.filter((s) => s.subjectId !== summary.subjectId);
  subjects.push(summary);
  return { subjects, generatedAt: new Date().toISOString() };
}

function main(): void {
  const existingIndexPath = process.env.EXISTING_INDEX_PATH;
  const existingIndex = readExistingIndex(existingIndexPath);
  const manifest = readOwnManifest();
  const merged = upsertSubject(existingIndex, manifest);

  const outDir = resolve(rootDir, "dist-subjects-index");
  mkdirSync(outDir, { recursive: true });
  const outPath = resolve(outDir, "index.json");
  writeFileSync(outPath, `${JSON.stringify(merged, null, 2)}\n`);
  console.log(`Wrote ${outPath} (${merged.subjects.length} subject(s))`);
}

main();
