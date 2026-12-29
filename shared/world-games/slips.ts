// Size sense for slip lines (T3 package 2). A wrong result that no real slip could give is spotted by size alone, so it
// teaches nothing: `591 + 93 = 584` is below the addend 591. Use this on size-visible lines (the "find the slip" error
// lines), never on keypad options: `forgot-carry` may legitimately land below an addend (`595 + 17 = 502`).

/** The `candidates` a child could still believe: a sum is never below an addend, a difference never above the minuend or below 0. */
export function keepPlausible(op: "+" | "−", a: number, b: number, candidates: readonly number[]): number[] {
  return candidates.filter((c) => (op === "+" ? c >= Math.max(a, b) : c >= 0 && c <= a));
}
