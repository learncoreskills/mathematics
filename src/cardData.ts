import type { ActivityManifest } from "@learncoreskills/subject-contract";

/** The words shown before an activity is opened. */
export interface CardText {
  label: string;
  description?: string;
}

/** Everything known about an activity without running its code: its `activity.json` and the first lines of its strings. */
export interface CardData {
  manifest: ActivityManifest;
  en: CardText;
  fr: CardText;
}

/** The part of a strings file a card needs; the id stands in for a missing title. */
export function cardText(id: string, strings: Record<string, string> | undefined): CardText {
  const { label = id, description } = strings ?? {};
  return description === undefined ? { label } : { label, description };
}
