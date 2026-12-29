/**
 * Where the plugins live (spec 096, W5): `islands/<island>/island.json` and
 * `islands/<island>/activities/<id>/activity.json`. Every script finds an activity through this file, so the place of
 * an activity is written nowhere else. A folder starting with `_` is a template.
 */
import { existsSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function folders(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith("_"))
    .map((d) => d.name);
}

/** Island folder names, e.g. `number-sense`. */
export const islandFolders = (root = ROOT): string[] => folders(join(root, "islands"));

/** Every activity folder, `/`-separated and relative to the subject, with or without a manifest. */
export const activityFolders = (root = ROOT): string[] =>
  islandFolders(root).flatMap((island) => folders(join(root, "islands", island, "activities")).map((id) => `islands/${island}/activities/${id}`));

/** Activity id (its folder name) to its folder, for every folder that has a manifest. */
export function activityDirs(root = ROOT): Map<string, string> {
  return new Map(
    activityFolders(root)
      .filter((dir) => existsSync(join(root, dir, "activity.json")))
      .map((dir) => [dir.slice(dir.lastIndexOf("/") + 1), dir]),
  );
}

/** A standalone game has its page in the folder; every other activity has an `index.ts`. */
export const isGameDir = (dir: string, root = ROOT): boolean => existsSync(join(root, dir, "game.html"));

/** The standalone games (spec 094), id to folder. */
export const gameDirs = (root = ROOT): Map<string, string> => new Map([...activityDirs(root)].filter(([, dir]) => isGameDir(dir, root)));

/** The activities that generate questions, id to folder. */
export const questionActivityDirs = (root = ROOT): Map<string, string> => new Map([...activityDirs(root)].filter(([, dir]) => !isGameDir(dir, root)));

let known: Map<string, string> | undefined;
/** The folder of one activity of this subject, e.g. `islands/time/activities/read-the-hour`. Throws when there is none. */
export function activityDir(id: string): string {
  // A new activity may have been added since the first look.
  const dir = known?.get(id) ?? (known = activityDirs()).get(id);
  if (dir === undefined) throw new Error(`no activity "${id}" under islands/*/activities/`);
  return dir;
}
