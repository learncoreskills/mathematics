import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, type Ask, type Level } from "./common.js";

// Sort and Count (Sorting Square, Chartlands K): a survey cart of mixed things. The child sorts them into crates, counts
// each crate and hangs a number tile on it, then (tiers 2-3) taps the crate with the most or the fewest.
// Tier 1: 2 crates, one picture per kind, 1-5 each. Tier 2: 3 crates, different pictures of one kind, 2-6 each, "most".
// Tier 3: 3 crates of things that GO TOGETHER (cup and teapot, soap and bath), 3-7 each, "fewest".
//
// A right answer is `crate=count` pairs (in crate order), plus `top=crate` from tier 2. The game names a wrong one by its
// slip: `mixed` (a thing in the wrong crate), `count-<crate>` (first crate with a wrong tile) or `top` (wrong crate tapped).

interface Family {
  id: string;
  /** The picture on the crate. */
  art: string;
  /** The things that belong in it: picture and name key. */
  things: [art: string, name: string][];
}

export const SINGLE: Family[] = [
  { id: "teddy", art: "🧸", things: [["🧸", "teddy"]] },
  { id: "duck", art: "🦆", things: [["🦆", "duck"]] },
  { id: "kite", art: "🪁", things: [["🪁", "kite"]] },
  { id: "ball", art: "⚽", things: [["⚽", "ball"]] },
  { id: "car", art: "🚗", things: [["🚗", "car"]] },
];
export const KINDS: Family[] = [
  { id: "balls", art: "⚽", things: [["⚽", "ball"], ["🏀", "ball"], ["🎾", "ball"], ["🏐", "ball"]] },
  { id: "cars", art: "🚗", things: [["🚗", "car"], ["🚕", "car"], ["🚌", "bus"], ["🚓", "car"]] },
  { id: "books", art: "📚", things: [["📕", "book"], ["📗", "book"], ["📘", "book"], ["📙", "book"]] },
  { id: "hats", art: "🎩", things: [["🎩", "hat"], ["🧢", "cap"], ["👒", "hat"], ["🎓", "hat"]] },
];
export const TOGETHER: Family[] = [
  { id: "tea", art: "🫖", things: [["☕", "cup"], ["🥄", "spoon"], ["🍪", "biscuit"], ["🍰", "cake"], ["🫖", "teapot"]] },
  { id: "bath", art: "🛁", things: [["🧼", "soap"], ["🧽", "sponge"], ["🦆", "bathduck"], ["🚿", "shower"], ["🛁", "tub"]] },
  { id: "paint", art: "🎨", things: [["🖌️", "brush"], ["🖍️", "crayon"], ["🖼️", "picture"], ["🎨", "paints"]] },
  { id: "cold", art: "⛄", things: [["🛷", "sled"], ["🧣", "scarf"], ["🧥", "coat"], ["👢", "boot"]] },
];

export interface CartThing {
  id: string;
  art: string;
  name: string;
  crate: string;
}

export function tidycart(rng: Rng, l: Level): Ask {
  const together = l.tier >= 3;
  const families = shuffle(rng, byTier(l.tier, SINGLE, KINDS, TOGETHER)).slice(0, byTier(l.tier, 2, 3, 3));
  const lo = byTier(l.tier, 1, 2, 3);
  const counts = shuffle(rng, Array.from({ length: 5 }, (_, i) => lo + i)).slice(0, families.length);

  const things: CartThing[] = families.flatMap((f, i) => {
    const pictures = shuffle(rng, f.things);
    return Array.from({ length: counts[i]! }, (_, k) => {
      const [art, name] = pictures[k % pictures.length]!;
      return { id: `${f.id}${k}`, art, name: `§tc.item.${name}`, crate: f.id };
    });
  });
  // The cart is never already sorted: a sorted cart has only as many runs of one crate as there are crates.
  const runs = (list: CartThing[]): number => list.filter((t, i) => i === 0 || list[i - 1]!.crate !== t.crate).length;
  let cart = shuffle(rng, things);
  for (let k = 0; k < 40 && runs(cart) <= families.length; k++) cart = shuffle(rng, things);
  if (runs(cart) <= families.length) cart = [cart[cart.length - 1]!, ...cart.slice(0, -1)];

  const ask: "most" | "fewest" | undefined = l.tier <= 1 ? undefined : together ? "fewest" : "most";
  const best = ask === "fewest" ? Math.min(...counts) : Math.max(...counts);
  const top = ask === undefined ? undefined : families[counts.indexOf(best)]!;

  const correctId = [...families.map((f, i) => `${f.id}=${counts[i]!}`), ...(top ? [`top=${top.id}`] : [])].join(",");
  const label = (off?: string, chosen = top): string =>
    [...families.map((f, i) => `${f.art} ${f.id === off ? counts[i]! + 1 : counts[i]!}`), ...(chosen ? [`⭐ ${chosen.art}`] : [])].join(" · ");
  const wrong = [
    { id: "mixed", label: "§tc.mixed", tag: together ? "mixed-together" : "mixed-kind" },
    ...families.map((f) => ({ id: `count-${f.id}`, label: label(f.id), tag: `miscount-${f.id}` })),
    ...(top ? [{ id: "top", label: label(undefined, families.find((f) => f.id !== top.id)), tag: `extreme-${ask!}` }] : []),
  ];
  const options = shuffle(rng, [{ id: correctId, label: label() }, ...wrong.map(({ id, label: text }) => ({ id, label: text }))]);

  return {
    game: "tidycart",
    payload: {
      crates: families.map((f) => ({ id: f.id, art: f.art, name: `§tc.crate.${f.id}` })),
      things: cart,
      tiles: Array.from({ length: l.tier <= 1 ? 5 : 10 }, (_, i) => i + 1),
      ...(ask && { ask }),
      words: {
        cart: "§tc.cart",
        put: "§tc.put",
        count: "§tc.count",
        again: "§tc.again",
        shelf: "§tc.shelf",
        tile: "§tc.tile",
        sign: "§tc.sign",
        counted: "§tc.counted",
        empty: "§tc.empty",
        question: ask ? `§tc.which.${ask}` : "",
      },
    },
    correctId,
    options,
    prompt: ask === undefined ? "tcSort" : ask === "most" ? "tcMost" : "tcTogether",
    vars: {},
    title: "dat.tidycart",
    misconception: Object.fromEntries(wrong.map((w) => [w.id, w.tag])),
  };
}
