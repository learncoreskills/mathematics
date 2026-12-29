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
 *   a sibling of — not nested inside — subjects/mathematics/, so it never collides with this
 *   subject's own manifest.json/bundle published at subjects/mathematics/*).
 */
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { buildSubjectsIndex } from "./buildSubjectsIndex.ts";

const rootDir = fileURLToPath(new URL("..", import.meta.url));
const outDir = resolve(rootDir, "dist-subjects-index");
const outPath = resolve(outDir, "index.json");
const merged = await buildSubjectsIndex(process.env.EXISTING_INDEX_PATH ?? "", resolve(rootDir, "dist/manifest.json"));
await mkdir(outDir, { recursive: true });
await writeFile(outPath, `${JSON.stringify(merged, null, 2)}\n`);
console.log(`Wrote ${outPath} (${merged.subjects.length} subject(s))`);
