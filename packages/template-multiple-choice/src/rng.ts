/**
 * Deterministic seeded PRNG (mulberry32). Same seed always produces the same sequence of
 * [0, 1) floats. Local to this package — not shared across plugins (see spec 004's research #3,
 * reused per 031's research decision 2).
 */
export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return function next(): number {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic inclusive integer in [min, max], drawn from the given rng stream. */
export function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Deterministic Fisher-Yates shuffle, driven entirely by the given rng. Does not mutate input. */
export function shuffle<T>(rng: () => number, items: readonly T[]): T[] {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = randInt(rng, 0, i);
    const temp = result[i]!;
    result[i] = result[j]!;
    result[j] = temp;
  }
  return result;
}
