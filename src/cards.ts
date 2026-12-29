import type { Activity } from "@learncoreskills/activity-kit";

import { cardText, type CardData } from "./cardData.js";
import { activityDirOf, type DiscoveredActivity } from "./discoverCore.js";

export interface ActivityCard extends CardData {
  /** The activity's code. Throws while it is not loaded, and always for a standalone game. */
  code: () => Activity;
}

/** Cards of discovered activities whose code is already here; `strings` holds each language's files by path. */
export function cardsOf(found: readonly DiscoveredActivity[], strings: { en: Record<string, unknown>; fr: Record<string, unknown> }): ActivityCard[] {
  const byDir = (files: Record<string, unknown>) => new Map(Object.entries(files).map(([path, value]) => [activityDirOf(path), value as Record<string, string>]));
  const en = byDir(strings.en);
  const fr = byDir(strings.fr);
  return found.flatMap(({ id, path, status, manifest, activity }) =>
    status !== "valid" || manifest === undefined
      ? []
      : [
          {
            manifest,
            en: cardText(id, en.get(path)),
            fr: cardText(id, fr.get(path)),
            code: () => {
              if (activity === undefined) throw new Error(`${id} is a standalone game: it asks no questions`);
              return activity;
            },
          },
        ],
  );
}
