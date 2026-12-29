import type { Activity } from "@learncoreskills/activity-kit";

import { activityDirOf, classifyAll, isGame, type DiscoveredActivity } from "../../src/discoverCore.js";

// The playground reads every activity.json up front (cheap) but loads an activity's code only when it is
// shown. Eagerly importing all ~1,600 activity modules made the playground slow to open.
const manifests = import.meta.glob("../../islands/*/activities/*/activity.json", {
  eager: true,
  import: "default",
});
const loaders = import.meta.glob("../../islands/*/activities/*/index.ts") as Record<
  string,
  () => Promise<{ default?: unknown }>
>;

/** Every activity that has a manifest, in folder order. Validity comes from the manifest alone here. Standalone games have
 *  their own playground (`engine/play/serve.mjs`). */
export const playgroundActivities: DiscoveredActivity[] = classifyAll(manifests, undefined).filter((a) => !isGame(a));

const loaderByDir = new Map(Object.entries(loaders).map(([path, load]) => [activityDirOf(path), load] as const));

/** Loads one activity's code on demand. */
export async function loadActivity(entry: DiscoveredActivity): Promise<Activity | undefined> {
  const load = entry.path === undefined ? undefined : loaderByDir.get(entry.path);
  if (!load) return undefined;
  const mod = await load();
  return mod.default as Activity | undefined;
}
