// Pure answer rules of the Fractopia boards (the bank stores the same answer as the correct option id).
import type { FractionWallScene } from "./types.js";

export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

export const sameFraction = (a: { n: number; d: number }, b: { n: number; d: number }): boolean => a.n * b.d === b.n * a.d;

/** `compare`: "a" or "b" (the first when they are equal, which a generator never emits). */
export function compareAnswer(scene: Pick<FractionWallScene, "compare" | "ask">): string {
  const [a, b] = scene.compare ?? [];
  if (a === undefined || b === undefined) return "a";
  const aBigger = a.n * b.d >= b.n * a.d;
  return (scene.ask ?? "bigger") === "bigger" ? (aBigger ? "a" : "b") : aBigger ? "b" : "a";
}

/** `match`: how many bricks of `answerRow` equal `source` (undefined when no whole number of bricks does). */
export function matchAnswer(scene: Pick<FractionWallScene, "source" | "answerRow">): number | undefined {
  const { source, answerRow } = scene;
  if (source === undefined || answerRow === undefined) return undefined;
  const m = (source.n * answerRow) / source.d;
  return Number.isInteger(m) ? m : undefined;
}

/** The slice boundaries (0..1, including both ends) of a whole: unequal `cuts`, or `parts` equal slices. */
export function sliceBoundaries(parts: number, cuts?: number[]): number[] {
  return cuts !== undefined ? [0, ...cuts, 1] : Array.from({ length: parts + 1 }, (_, i) => i / parts);
}
