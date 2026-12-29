import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { classifyActivity, withDuplicateIdProblems, type DiscoveredActivity } from "../src/discoverCore.ts";
import { activityFolders } from "./activityDirs.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** Node equivalent of `src/discover.ts`: reads manifests from disk (no code is loaded). */
export function discoverActivityFolders(root = ROOT): DiscoveredActivity[] {
  const entries = activityFolders(root).map((path) => {
    const dir = join(root, path);
    const folder = path.split("/").pop()!;
    const file = join(dir, "activity.json");
    let manifest: unknown;
    if (existsSync(file)) {
      try {
        manifest = JSON.parse(readFileSync(file, "utf-8"));
      } catch (error) {
        const bad = { ...classifyActivity(folder, undefined, undefined, false), problems: [`activity.json: ${(error as Error).message}`], status: "invalid" as const };
        return { dir: path, activity: bad };
      }
    }
    const found = classifyActivity(folder, manifest, undefined, false);
    const code = (manifest as { format?: unknown } | undefined)?.format === "game" ? "game.html" : "index.ts";
    if (!existsSync(join(dir, code))) {
      found.problems.push(`missing ${code}`);
      found.status = "invalid";
    }
    return { dir: path, activity: found };
  });
  return withDuplicateIdProblems(entries).sort((a, b) => (a.path ?? "").localeCompare(b.path ?? ""));
}

export function main(argv: string[] = process.argv.slice(2), root = ROOT): number {
  const found = discoverActivityFolders(root);
  const only = argv[0];
  const shown = only === undefined ? found : found.filter((a) => a.folder === only);
  if (only !== undefined && shown.length === 0) {
    console.error(`activity "${only}" not found`);
    return 1;
  }
  for (const a of shown) console.log(`${a.status === "valid" ? "ok     " : "INVALID"} ${a.folder}${a.problems.length ? `: ${a.problems.join("; ")}` : ""}`);
  return shown.some((a) => a.status === "invalid") ? 1 : 0;
}

/* v8 ignore next */
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main());
