import type { Activity } from "@learncoreskills/activity-kit";

import type { CardData } from "./cardData.js";
import type { ActivityCard } from "./cards.js";

/** Card of an activity whose code is in its island's bundle. */
export interface IslandCard extends CardData {
  island: string;
}

export interface OnDemand {
  cards: ActivityCard[];
  /** See `SubjectModule.prepare`; `ids` are activity ids. */
  prepare: (ids: readonly string[]) => Promise<void> | undefined;
}

/**
 * Loads an island's activities the first time one of them is needed (spec 096, W5 step 7). A failed download can be
 * tried again: `load` gets the number of the attempt, because a browser may remember a failed address.
 */
export function onDemand(data: readonly IslandCard[], load: (island: string, attempt: number) => Promise<readonly Activity[]>): OnDemand {
  const loaded = new Map<string, Activity>();
  const ready = new Set<string>();
  const loading = new Map<string, Promise<void>>();
  const attempts = new Map<string, number>();
  const byId = new Map(data.map((card) => [card.manifest.id, card]));

  function loadIsland(island: string): Promise<void> {
    const running = loading.get(island);
    if (running !== undefined) return running;
    const attempt = attempts.get(island) ?? 0;
    attempts.set(island, attempt + 1);
    const promise = load(island, attempt)
      .then((activities) => {
        for (const activity of activities) loaded.set(activity.id, activity);
        ready.add(island);
      })
      .finally(() => loading.delete(island));
    loading.set(island, promise);
    return promise;
  }

  return {
    cards: data.map((card) => ({
      manifest: card.manifest,
      en: card.en,
      fr: card.fr,
      code: () => {
        const activity = loaded.get(card.manifest.id);
        if (activity === undefined) throw new Error(`${card.manifest.id} is not loaded yet: call prepare first`);
        return activity;
      },
    })),
    prepare: (ids) => {
      const islands = new Set<string>();
      for (const id of ids) {
        const card = byId.get(id);
        if (card !== undefined && card.manifest.format !== "game" && !ready.has(card.island)) islands.add(card.island);
      }
      return islands.size === 0 ? undefined : Promise.all([...islands].map(loadIsland)).then(() => undefined);
    },
  };
}
