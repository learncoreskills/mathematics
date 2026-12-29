/**
 * 079 F7 `numeral-compare`: the right answer. `pick` = the id of the bigger/smaller card; `judge` = how
 * the FIRST card compares with the second (`bigger` / `smaller` / `same`); `twin` = `same` or `different`.
 */
export function numeralCompareAnswer(scene: {
  mode: "pick" | "judge" | "twin";
  ask: "bigger" | "smaller";
  cards: readonly { id: string; value: number }[];
}): string {
  const [a, b] = scene.cards as readonly [{ id: string; value: number }, { id: string; value: number }];
  if (scene.mode === "pick") {
    const winner = scene.ask === "bigger" ? (a.value >= b.value ? a : b) : a.value >= b.value ? b : a;
    return winner.id;
  }
  if (scene.mode === "twin") return a.value === b.value ? "same" : "different";
  return a.value === b.value ? "same" : a.value > b.value ? "bigger" : "smaller";
}
