import { ACTIVITY_IDS } from "./activityIds.js";

/**
 * Retired activity slug -> the slug that replaces it, so progress stored under the old slug carries over
 * (066-pv-g3-activities: the rounding slug is split into a tens and a hundreds half; the old slug maps to the tens one).
 * Hand-written: `activityIds.ts` is generated and must not hold these.
 */
export const SLUG_ALIASES: Readonly<Record<string, string>> = {
  "syllabus-g3-rounds-to-nearest-10-and-100": "syllabus-g3-rounds-to-nearest-10",
};

/** The current slug for `slug`: follows aliases (a chain is followed to its end) and returns other slugs unchanged. */
export function resolveSlugAlias(slug: string): string {
  const seen = new Set<string>();
  let current = slug;
  while (SLUG_ALIASES[current] !== undefined && !seen.has(current)) {
    seen.add(current);
    current = SLUG_ALIASES[current]!;
  }
  return current;
}

/** Exercise key of a syllabus slug, old or new. */
export function exerciseKeyForSlug(slug: string): string | undefined {
  return ACTIVITY_IDS[resolveSlugAlias(slug)];
}
