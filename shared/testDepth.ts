// How deep the sweeping tests go. `npm test` (every day): English only, one seed.
// `npm run test:full` (nightly, CI, before a push): every language and every seed.
export const FULL = (import.meta as { env?: { MODE?: string } }).env?.MODE === "full";

export const LANGS: readonly ("en" | "fr")[] = FULL ? ["en", "fr"] : ["en"];

/** Upper bound of a `for (let seed = 1; seed <= ...)` sweep: `full` seeds in the full run, one otherwise. */
export const seedsUpTo = (full: number): number => (FULL ? full : 1);
