/**
 * Publish-time SubjectsIndex generator (029-independent-deployment T037). Regenerates/merges
 * `distrib/subjects/index.json` (contracts/subject-contract.md §1, data-model.md SubjectsIndex) —
 * the summary list app/apps/web/src/domain/session/subjectsIndex.ts's fetchSubjectsIndex() reads
 * at shell startup — so this subject's own deploy only ever replaces its own entry, never
 * clobbers a future second subject's (FR-002's "any number of independently deployed subjects").
 *
 * Run as: node --experimental-strip-types scripts/buildSubjectsIndex.ts <path-to-current-distrib-subjects-index.json-or-empty> <path-to-this-subject-manifest.json> <output-path>
 * Reads: this subject's own dist/manifest.json, and (if present) the currently published
 *   distrib/subjects/index.json.
 * Writes: the merged SubjectsIndex JSON to the given output path.
 */
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import type { SubjectManifest } from "@learncoreskills/subject-contract";

/** What the site needs to list a subject before loading it: its name, its address and its sea. */
export type SubjectManifestSummary = Pick<SubjectManifest, "subjectId" | "displayName" | "competencyIds" | "folder" | "sea">;

export interface SubjectsIndex {
  subjects: SubjectManifestSummary[];
  generatedAt: string;
}

async function readJsonIfExists<T>(path: string): Promise<T | null> {
  try {
    const raw = await readFile(path, "utf-8");
    return JSON.parse(raw) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return null;
    }
    throw error;
  }
}

export async function buildSubjectsIndex(
  currentIndexPath: string,
  thisManifestPath: string,
): Promise<SubjectsIndex> {
  const current = await readJsonIfExists<SubjectsIndex>(currentIndexPath);
  const manifest = await readJsonIfExists<SubjectManifest>(thisManifestPath);
  if (manifest === null) {
    throw new Error(`manifest not found at ${thisManifestPath}`);
  }

  const thisEntry: SubjectManifestSummary = {
    subjectId: manifest.subjectId,
    displayName: manifest.displayName,
    competencyIds: manifest.competencyIds,
    ...(manifest.folder !== undefined && { folder: manifest.folder }),
    ...(manifest.sea !== undefined && { sea: manifest.sea }),
  };

  const otherSubjects = (current?.subjects ?? []).filter(
    (s) => s.subjectId !== thisEntry.subjectId,
  );

  return {
    subjects: [...otherSubjects, thisEntry],
    generatedAt: new Date().toISOString(),
  };
}

async function main(): Promise<void> {
  const [currentIndexPath, thisManifestPath, outputPath] = process.argv.slice(2);
  if (currentIndexPath === undefined || thisManifestPath === undefined || outputPath === undefined) {
    throw new Error(
      "usage: buildSubjectsIndex.ts <current-index.json> <this-manifest.json> <output.json>",
    );
  }
  const index = await buildSubjectsIndex(currentIndexPath, thisManifestPath);
  await writeFile(outputPath, JSON.stringify(index, null, 2) + "\n", "utf-8");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main();
}
