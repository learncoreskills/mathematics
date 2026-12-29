import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { folderOfPath, isSkippedFolder } from "../src/discoverCore.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export interface ChangedSet {
  /** Activity folder names with at least one changed file (sorted, `_` folders excluded). */
  activities: string[];
  /** True when the catalogue data or its loader changed. */
  catalogue: boolean;
}

/** Maps changed paths (relative to the subject root, any slash style) to activities + catalogue flag. */
export function classifyChanged(paths: readonly string[]): ChangedSet {
  const activities = new Set<string>();
  let catalogue = false;
  for (const raw of paths) {
    const path = raw.replaceAll("\\", "/");
    const folder = folderOfPath(path);
    if (folder !== undefined && !isSkippedFolder(folder)) activities.add(folder);
    if (path.startsWith("catalogue/") || path === "src/catalogue.ts") catalogue = true;
  }
  return { activities: [...activities].sort(), catalogue };
}

/* v8 ignore start -- CLI entry point */
/** Files changed against `base` (committed, staged, unstaged and untracked), relative to the subject root. */
export function gitChangedPaths(base = "HEAD", cwd = ROOT): string[] {
  const git = (args: string[]) => execFileSync("git", args, { cwd, encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] }).split(/\r?\n/).filter(Boolean);
  return [...new Set([...git(["diff", "--name-only", "--relative", base, "--", "."]), ...git(["ls-files", "-o", "--exclude-standard"])])];
}

export function main(argv: string[] = process.argv.slice(2)): number {
  const result = classifyChanged(gitChangedPaths(argv[0] ?? "HEAD"));
  console.log(JSON.stringify(result));
  return 0;
}

/* v8 ignore stop */

/* v8 ignore next */
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main());
