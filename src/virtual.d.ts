/** Written by `scripts/islandBundles.ts` when the core bundle is built. */
declare module "virtual:activity-cards" {
  import type { IslandCard } from "./onDemand.js";

  export const cards: IslandCard[];
  /** Island folder to the address of its bundle, relative to the core bundle. */
  export const bundles: Record<string, string>;
}
