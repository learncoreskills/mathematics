// Guess the Gate: what the child's tests say about the rule cards. Shared by the scene (when to wake the cards) and the
// activity's test. No imports, so the scene stays free of generator code.

interface Seen {
  colour?: string;
  shape?: string;
  size?: string;
  kind?: string;
  passes: boolean;
}

interface Rule {
  trait: "colour" | "shape" | "size" | "kind";
  value: string;
}

/** The cards that still agree with every thing seen at the gate: it went through exactly when the card names it. */
export function cardsLeft<C extends Rule>(cards: readonly C[], seen: readonly Seen[]): C[] {
  return cards.filter((c) => seen.every((t) => (t[c.trait] === c.value) === t.passes));
}
