/// <reference types="vite/client" />
import { classifyAll, isGame, type DiscoveredActivity } from "./discoverCore.js";

export type { DiscoveredActivity } from "./discoverCore.js";

/**
 * Glob discovery (spec 072): every `islands/<island>/activities/<id>/activity.json` is an activity, no registry. A folder
 * starting with `_` is skipped. Invalid activities are listed with their problems so conformance and
 * the catalogue check can report them by name.
 */
const manifests = import.meta.glob("../islands/*/activities/*/activity.json", {
  eager: true,
  import: "default",
});
const modules = import.meta.glob("../islands/*/activities/*/index.ts", { eager: true }) as Record<
  string,
  { default?: unknown }
>;

export const discoveredActivities: DiscoveredActivity[] = classifyAll(manifests, modules);

/** Only the activities that passed validation and generate questions (not the standalone games). */
export const validActivities = (): DiscoveredActivity[] => discoveredActivities.filter((a) => a.status === "valid" && !isGame(a));

export const findActivity = (id: string): DiscoveredActivity | undefined =>
  discoveredActivities.find((a) => a.id === id || a.folder === id);
