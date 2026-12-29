import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { activityDirs } from "./activityDirs.ts";
import { classifyChanged, gitChangedPaths } from "./changedActivities.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** Reads `version` from an activity.json text; undefined when absent or unreadable. */
export function versionOf(json: string | undefined): string | undefined {
  if (json === undefined) return undefined;
  try {
    const v = (JSON.parse(json) as { version?: unknown }).version;
    return typeof v === "string" ? v : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Warnings for changed activities whose `activity.json` version is unchanged (spec 072, FR-019).
 * A brand-new activity (no base manifest) needs no bump.
 */
export function versionWarnings(
  activities: readonly string[],
  readBase: (id: string) => string | undefined,
  readNow: (id: string) => string | undefined,
): string[] {
  const out: string[] = [];
  for (const id of activities) {
    const before = versionOf(readBase(id));
    if (before === undefined) continue;
    if (before === versionOf(readNow(id))) {
      out.push(`activity ${id} changed but version ${before} in activity.json was not bumped`);
    }
  }
  return out;
}

/* v8 ignore start -- CLI entry point */
export function main(argv: string[] = process.argv.slice(2), root = ROOT): number {
  const base = argv[0] ?? "HEAD";
  const { activities } = classifyChanged(gitChangedPaths(base, root));
  const dirs = activityDirs(root);
  const readBase = (id: string) => {
    try {
      return execFileSync("git", ["show", `${base}:./${dirs.get(id)}/activity.json`], { cwd: root, encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] });
    } catch {
      return undefined;
    }
  };
  const readNow = (id: string) => {
    const dir = dirs.get(id);
    return dir === undefined ? undefined : readFileSync(join(root, dir, "activity.json"), "utf-8");
  };
  const warnings = versionWarnings(activities, readBase, readNow);
  for (const w of warnings) console.warn(`warning: ${w}`);
  return 0; // warnings never fail the build
}

/* v8 ignore stop */

/* v8 ignore next */
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main());
