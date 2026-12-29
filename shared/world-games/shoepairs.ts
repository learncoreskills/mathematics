import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";

// Shoe Shop Pairs (Sorting Square, Chartlands K): single things wait on the shop shelves. The child puts each one with
// its partner (in a shoe box; on the counter in tier 3), then says how many pairs there are.
// Tier 1: 2-4 pairs, every pair differs in kind AND colour. Tier 2: 3-5 pairs that share kinds and colours, plus 2-3
// shoes with no partner. Tier 3: 3-5 pairs of things that GO TOGETHER (shoe and lace), plus 2-3 left over.
//
// A right answer is every pair as "id+id" (sorted) and then "n=<pairs>". The game names a wrong one by its slip:
// `mix-kind`, `mix-colour`, `mix-things`, `missed` (a pair left on the shelf), `shoes` (counted things, not pairs), `count`.

export type ShoeKind = "boot" | "slipper" | "sneaker" | "sandal";
export type ShoeColour = "red" | "blue" | "yellow" | "green";
const KINDS: ShoeKind[] = ["boot", "slipper", "sneaker", "sandal"];
const COLOURS: ShoeColour[] = ["red", "blue", "yellow", "green"];

/**
 * Things in a shoe shop that go together (a drawing's key, or a picture). Each thing has one partner only: only one shoe
 * has empty lace holes, only one is black like the polish, only one lacks a wheel or a buckle, and coins go in the purse.
 */
export const GOES_WITH: [id: string, shoe: string, thing: string][] = [
  ["lace", "unlaced", "lace"],
  ["polish", "dress", "polish"],
  ["wheel", "skate", "wheel"],
  ["buckle", "strap", "buckle"],
  ["money", "👛", "🪙"],
];

/** Other things in a shoe shop that go with none of the above: they stay on the shelf. */
export const EXTRAS: [id: string, art: string][] = [
  ["chair", "🪑"],
  ["bell", "🛎️"],
  ["plant", "🪴"],
];

export interface ShopThing {
  id: string;
  name: string;
  /** Things with the same `mate` belong together; a thing whose `mate` no other has stays on the shelf. */
  mate: string;
  kind?: ShoeKind;
  colour?: ShoeColour;
  art?: string;
}

type Loose = Omit<ShopThing, "id">;

const shoe = (kind: ShoeKind, colour: ShoeColour): Loose => ({
  name: `§sp.shoe.${kind}.${colour}`,
  mate: `${kind}-${colour}`,
  kind,
  colour,
});

export function shoepairs(rng: Rng, l: Level): Ask {
  const together = l.tier >= 3;
  // Both numbers change from question to question, so the answer can only come from counting the boxes.
  const pairs = l.tier <= 1 ? ri(rng, 2, 4) : ri(rng, 3, 5);
  const singles = l.tier <= 1 ? 0 : ri(rng, 2, 3);
  const loose: Loose[] = [];

  if (together) {
    const links = shuffle(rng, GOES_WITH);
    const side = (link: (typeof GOES_WITH)[number], i: 0 | 1): Loose => ({
      name: `§sp.go.${link[0]}.${i}`,
      mate: link[0],
      art: link[i + 1]!,
    });
    for (const link of links.slice(0, pairs)) loose.push(side(link, 0), side(link, 1));
    // Never half of an unused link: a spare lace or tin of polish could fit another shoe.
    for (const [extra, art] of shuffle(rng, EXTRAS).slice(0, singles)) loose.push({ name: `§sp.extra.${extra}`, mate: extra, art });
  } else {
    const kinds = shuffle(rng, KINDS);
    const colours = shuffle(rng, COLOURS);
    let chosen: [ShoeKind, ShoeColour][];
    let others: [ShoeKind, ShoeColour][] = [];
    if (l.tier <= 1) {
      chosen = Array.from({ length: pairs }, (_, i) => [kinds[i]!, colours[i]!]);
    } else {
      // Two kinds in three colours: neither the kind nor the colour alone finds the partner.
      const cell = (k: number, c: number): [ShoeKind, ShoeColour] => [kinds[k]!, colours[c]!];
      // The first two differ in kind and colour, so both kinds are always on the shelf.
      const first = [cell(0, 0), cell(1, 1)];
      const rest = shuffle(rng, [cell(0, 1), cell(0, 2), cell(1, 0), cell(1, 2)]);
      chosen = [...first, ...rest.slice(0, pairs - 2)];
      // A lonely shoe shares its kind or its colour with a pair.
      others = shuffle(rng, [...rest.slice(pairs - 2), cell(2, 0), cell(2, 1), cell(2, 2)]).slice(0, singles);
    }
    for (const [k, c] of chosen) loose.push(shoe(k, c), shoe(k, c));
    for (const [k, c] of others) loose.push(shoe(k, c));
  }

  // Partners never start side by side.
  const touching = (list: Loose[]): boolean => list.some((t, i) => i > 0 && list[i - 1]!.mate === t.mate);
  let shelf = shuffle(rng, loose);
  for (let k = 0; k < 60 && touching(shelf); k++) shelf = shuffle(rng, loose);
  const things: ShopThing[] = shelf.map((t, i) => ({ id: `s${i}`, ...t }));

  const matched = things.flatMap((a, i) => things.slice(i + 1).filter((b) => b.mate === a.mate).map((b) => `${a.id}+${b.id}`));
  const correctId = [...matched, `n=${pairs}`].join(",");

  const wrong = [
    ...(together
      ? [{ id: "mix-things", label: "§sp.opt.mixThings" }]
      : [
          { id: "mix-kind", label: "§sp.opt.mixKind" },
          ...(l.tier >= 2 ? [{ id: "mix-colour", label: "§sp.opt.mixColour" }] : []),
        ]),
    { id: "missed", label: "§sp.opt.missed" },
    { id: "shoes", label: String(pairs * 2) },
    { id: "count", label: String(pairs + 1) },
  ];

  return {
    game: "shoepairs",
    payload: {
      things,
      numbers: Array.from({ length: 10 }, (_, i) => i + 1),
      words: {
        shelf: "§sp.shelf",
        // Tier 3 pairs (a purse, a wheel) go on the shop counter, not in shoe boxes.
        boxes: together ? "§sp.counter" : "§sp.boxes",
        open: together ? "§sp.apart" : "§sp.open",
        howMany: "§sp.howMany",
        number: "§sp.number",
        empty: "§sp.empty",
        made: "§sp.made",
      },
    },
    correctId,
    options: shuffle(rng, [{ id: correctId, label: String(pairs) }, ...wrong]),
    prompt: together ? "spTogether" : l.tier <= 1 ? "spSame" : "spLonely",
    vars: {},
    title: "dat.shoepairs",
    misconception: Object.fromEntries(wrong.map((w) => [w.id, w.id])),
  };
}
