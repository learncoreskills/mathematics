import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Kit Check (enough for everyone?, Puzzleton): a team of detectives needs one thing each. The child judges the two
// amounts and sets a dial: so many short, just enough, or so many extra. Nothing is handed out.
// Both amounts are always pictures the child can count and pair. Tier 1: groups of 2-5, one off at most. Tier 2: 4-7,
// up to two off. Tier 3: 7-10, scattered unevenly, still only one or two off.
// The answer is `same`, `short:N` (N children get none) or `extra:N` (N things left over).

export type KitThing = "hat" | "glass" | "book" | "torch";
const EMOJI: Record<KitThing, string> = { hat: "🎩", glass: "🔍", book: "📒", torch: "🔦" };
const FACES = ["🧒", "👧", "👦", "🧒🏽", "👧🏾", "👦🏻", "👧🏼", "👦🏿"];

export interface KitSide {
  /** Which amount this card shows. */
  who: "children" | "things";
  count: number;
  /** Cells of a 4 by 3 grid holding one picture each. */
  cells: { at: number; emoji: string }[];
  /** The picture beside the card's name. */
  emoji: string;
  label: string;
}

export function kitCheck(rng: Rng, l: Level): Ask {
  const tier = l.tier <= 1 ? 1 : l.tier === 2 ? 2 : 3;
  // Nearby seeds start alike, and each tier reads its own stretch of the stream.
  for (let skip = 0; skip < 7 + (tier - 1) * 89; skip++) rng();
  const kind = pick(rng, ["same", "short", "extra"] as const);
  const most = tier === 1 ? 1 : 2;
  const off = kind === "same" ? 0 : ri(rng, 1, most);
  // The smaller amount is drawn first, so neither amount gives the verdict away by being big or small.
  const [lo, hi] = tier === 1 ? [2, 5] : tier === 2 ? [4, 7] : [7, 10];
  const small = ri(rng, lo, hi - off);
  const children = kind === "short" ? small + off : small;
  const things = kind === "extra" ? small + off : small;
  const thing = pick(rng, ["hat", "glass", "book", "torch"] as const);

  const side = (who: KitSide["who"], count: number): KitSide => {
    const faces = shuffle(rng, FACES);
    const cells = shuffle(rng, Array.from({ length: 12 }, (_, i) => i))
      .slice(0, count)
      .sort((a, b) => a - b)
      .map((at, i) => ({ at, emoji: who === "children" ? faces[i % faces.length]! : EMOJI[thing] }));
    return {
      who,
      count,
      emoji: who === "children" ? "🧒" : EMOJI[thing],
      label: who === "children" ? "§kit.children" : `§kit.${thing}`,
      cells,
    };
  };
  const sides = [side("children", children), side("things", things)];
  // Which card comes first changes, so a place on screen never means "children".
  if (rng() < 0.5) sides.reverse();

  const steps = Array.from({ length: most }, (_, i) => i + 1);
  // Each position carries its picture, one column per unit: a child with empty hands for each one who gets none,
  // a tick for just enough, a spare thing for each one left over.
  const units = (n: number, unit: string[]): string[][] => Array.from({ length: n }, () => unit);
  const dial = [
    ...[...steps].reverse().map((n) => ({ id: `short:${String(n)}`, label: `§kit.short.${String(n)}`, art: units(n, ["🧒", "👐"]) })),
    { id: "same", label: "§kit.same", art: [["✅"]] },
    ...steps.map((n) => ({ id: `extra:${String(n)}`, label: `§kit.extra.${String(n)}`, art: units(n, [EMOJI[thing]]) })),
  ];
  const correctId = kind === "same" ? "same" : `${kind}:${String(off)}`;
  const misconception: Record<string, string> = {};
  for (const { id } of dial) {
    if (id === correctId) continue;
    const said = id.split(":")[0]!;
    misconception[id] = said === kind ? "number" : kind === "same" ? "wasSame" : kind === "short" ? "wasShort" : "wasExtra";
  }

  return {
    game: "kitcheck",
    payload: {
      sides,
      dial,
      messy: tier === 3,
      words: { dial: "§kit.dial", send: "§kit.send", pairs: "§kit.pairs", lang: "§kit.lang" },
    },
    correctId,
    options: dial,
    prompt: `kitCheck.${thing}`,
    vars: {},
    title: "psr.kitCheck",
    misconception,
  };
}
