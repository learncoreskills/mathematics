/**
 * The subject without its activities' code (spec 096, W5 step 7): what the site downloads first. Each island's bundle is
 * fetched when one of its activities is opened. One file with no import of its own, so that the app's build can read it.
 */
import type { Activity } from "@learncoreskills/activity-kit";
import type { SubjectEntry } from "@learncoreskills/subject-contract";
import { bundles, cards } from "virtual:activity-cards";

import { onDemand } from "./onDemand.js";
import { createSubject } from "./subject.js";

async function load(island: string, attempt: number): Promise<readonly Activity[]> {
  const url = new URL(bundles[island]!, import.meta.url);
  if (attempt > 0) url.searchParams.set("retry", String(attempt));
  return ((await import(/* @vite-ignore */ url.href)) as { default: Activity[] }).default;
}

const { cards: activityCards, prepare } = onDemand(cards, load);
const subject = createSubject(activityCards, prepare);
const mathSubjectEntry: SubjectEntry = () => subject;

export default mathSubjectEntry;
