import { validateManifest, type Activity } from "@learncoreskills/activity-kit";
import { INTERFACE_VERSION, type ActivityManifest } from "@learncoreskills/subject-contract";

/**
 * Pure part of activity discovery (spec 072, data-model.md "Validation states"), shared by the
 * Vite glob in `discover.ts` and the Node script `scripts/discoverActivities.ts`.
 */
export interface DiscoveredActivity {
  /** The activity folder name (its id); the folder path is in `path`. */
  folder: string;
  /** The activity folder path, e.g. `islands/number-sense/activities/count-on-hop-chart`. */
  path?: string;
  /** The manifest id when readable, else the folder name. */
  id: string;
  status: "valid" | "invalid";
  /** One message per problem; empty when valid. */
  problems: string[];
  manifest?: ActivityManifest;
  /** Present only when the code module was loaded (browser/Vitest path); a standalone game has none. */
  activity?: Activity;
}

/** A standalone game (spec 094): a page of its own instead of questions. */
export const isGame = (found: DiscoveredActivity): boolean => found.manifest?.format === "game";

/** Folders starting with `_` (the starter template) are not activities. */
export const isSkippedFolder = (folder: string): boolean => folder.startsWith("_");

/**
 * The activity folder a file belongs to (spec 096): `islands/<island>/activities/<id>/x` gives
 * `islands/<island>/activities/<id>`, whatever comes before `islands`.
 */
export function activityDirOf(path: string): string | undefined {
  return /(?:^|\/)(islands\/[^/]+\/activities\/[^/]+)\/./.exec(path.replaceAll("\\", "/"))?.[1];
}

/** The activity id (its folder name) of a file inside an activity. */
export function folderOfPath(path: string): string | undefined {
  return activityDirOf(path)?.split("/").pop();
}

/**
 * Manifest problems, with an unsupported `interfaceVersion` reported as
 * `activity <id> targets interface vN, kit supports vM` (spec 072, FR-015).
 */
function manifestProblems(folder: string, manifest: unknown): string[] {
  const raw = validateManifest(manifest);
  const declared = (manifest as { interfaceVersion?: unknown } | null)?.interfaceVersion;
  const incompatible = Number.isInteger(declared) && (declared as number) >= 1 && declared !== INTERFACE_VERSION;
  const rest = raw
    .filter((p) => !(incompatible && p.startsWith("interfaceVersion ") && p.includes("not supported")))
    .map((p) => `manifest: ${p}`);
  if (!incompatible) return rest;
  const id = typeof (manifest as { id?: unknown }).id === "string" ? (manifest as { id: string }).id : folder;
  return [`activity ${id} targets interface v${String(declared)}, kit supports v${INTERFACE_VERSION}`, ...rest];
}

/**
 * Classifies one activity folder. `moduleLoaded` says whether the folder has an `index.ts` default
 * export (the Node path passes `undefined` to skip that check).
 */
export function classifyActivity(
  folder: string,
  manifest: unknown,
  mod: { default?: unknown } | null | undefined,
  checkModule = true,
): DiscoveredActivity {
  const problems: string[] = [];
  if (manifest === undefined) problems.push("missing activity.json");
  else problems.push(...manifestProblems(folder, manifest));
  const id =
    typeof manifest === "object" && manifest !== null && typeof (manifest as { id?: unknown }).id === "string"
      ? (manifest as { id: string }).id
      : folder;
  if (manifest !== undefined && id !== folder) problems.push(`manifest.id "${id}" does not equal folder "${folder}"`);
  const game = (manifest as { format?: unknown } | null | undefined)?.format === "game";
  if (checkModule && !game && (mod === undefined || mod === null || mod.default === undefined)) {
    problems.push("index.ts has no default export");
  }
  const found: DiscoveredActivity = { folder, id, status: problems.length === 0 ? "valid" : "invalid", problems };
  if (problems.length === 0 || (manifest !== undefined && validateManifest(manifest).length === 0)) {
    found.manifest = manifest as ActivityManifest;
  }
  if (mod?.default !== undefined) found.activity = mod.default as Activity;
  return found;
}

/**
 * Classifies every activity folder that has a manifest or a module, sorted by folder path. Two folders
 * with the same activity id (on two islands, say) are both invalid.
 */
export function classifyAll(
  manifests: Record<string, unknown>,
  modules: Record<string, { default?: unknown }> | undefined,
): DiscoveredActivity[] {
  const dirs = new Map<string, { manifest?: unknown; mod?: { default?: unknown } }>();
  for (const [path, manifest] of Object.entries(manifests)) {
    const dir = activityDirOf(path);
    if (dir !== undefined && !isSkippedFolder(dir.split("/").pop()!)) dirs.set(dir, { ...dirs.get(dir), manifest });
  }
  for (const [path, mod] of Object.entries(modules ?? {})) {
    const dir = activityDirOf(path);
    if (dir !== undefined && !isSkippedFolder(dir.split("/").pop()!)) dirs.set(dir, { ...dirs.get(dir), mod });
  }
  const found = [...dirs.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dir, { manifest, mod }]) => ({
      dir,
      activity: classifyActivity(dir.split("/").pop()!, manifest, mod, modules !== undefined),
    }));
  return withDuplicateIdProblems(found);
}

/** Adds a problem to each activity whose id is also used by another folder, and returns them with `path`. */
export function withDuplicateIdProblems(
  entries: { dir: string; activity: DiscoveredActivity }[],
): DiscoveredActivity[] {
  const byFolder = new Map<string, typeof entries>();
  for (const entry of entries) byFolder.set(entry.activity.folder, [...(byFolder.get(entry.activity.folder) ?? []), entry]);
  for (const group of byFolder.values()) {
    if (group.length < 2) continue;
    for (const entry of group) {
      const others = group.filter((g) => g !== entry).map((g) => g.dir);
      entry.activity.problems.push(`duplicate activity id "${entry.activity.folder}" also at ${others.join(", ")}`);
      entry.activity.status = "invalid";
    }
  }
  return entries.map(({ dir, activity }) => ({ ...activity, path: dir }));
}
