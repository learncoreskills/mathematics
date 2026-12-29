/**
 * World-game contract check (T3, package 1): every activity manifest's `competencyIds` must exist in the
 * subject's competency pool (`allCompetencies`: `src/competencies.json` plus the ids declared in
 * `src/curriculum.ts`). A wrong id otherwise ships silently, because `defineWorldGame` only casts the manifest.
 * Run: `node --experimental-strip-types scripts/checkWorldCompetencies.ts`.
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { activityDirs } from "./activityDirs.ts";
import { loadCompetencyIds } from "./checkCatalogue.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** The part of an `activity.json` this check reads. */
export interface WorldManifest {
  id: string;
  competencyIds?: unknown;
}

/** Pure: one problem per unknown competency id, naming the activity and the id. */
export function findUnknownCompetencies(manifests: readonly WorldManifest[], knownIds: ReadonlySet<string>): string[] {
  const problems: string[] = [];
  for (const manifest of manifests) {
    if (!Array.isArray(manifest.competencyIds)) continue;
    for (const id of manifest.competencyIds) {
      if (!knownIds.has(String(id))) problems.push(`${manifest.id}: unknown competencyId "${String(id)}" (not in the competency pool)`);
    }
  }
  return problems;
}

/** Every activity manifest of the subject. */
export function loadManifests(root = ROOT): WorldManifest[] {
  return [...activityDirs(root).values()].map((dir) => JSON.parse(readFileSync(join(root, dir, "activity.json"), "utf8")) as WorldManifest);
}

/* v8 ignore start -- CLI entry point */
export async function main(): Promise<number> {
  const problems = findUnknownCompetencies(loadManifests(), await loadCompetencyIds(ROOT));
  for (const p of problems) console.error(`  ${p}`);
  console.log(problems.length === 0 ? "world competencies: OK" : `world competencies: FAIL (${problems.length})`);
  return problems.length === 0 ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main();
/* v8 ignore stop */
