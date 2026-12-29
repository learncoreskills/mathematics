import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Pen Counters (Sorting Square, Chartlands K): the survey animals are already sorted into pens. The child counts each pen,
// hangs a number tile on it, then slides the pens into a line by size.
// Tier 1: 3 pens of 1-5 animals in neat rows of five, fewest first. Tier 2: 3 pens of 3-9 animals standing anywhere,
// fewest first. Tier 3: 4 pens of 4-10 animals with close numbers, MOST first, and the pen with the fewest animals has the
// biggest animals, so looks cannot replace counting.
//
// A right answer is the line as `pen=number` pairs. The game names a wrong one by its slip: `count-<pen>` (first pen with
// a wrong tile), `reverse` (right numbers, line backwards) or `order` (right numbers, line mixed up).

export const PEN_ANIMALS = [
  { id: "hen", art: "🐔" },
  { id: "pig", art: "🐷" },
  { id: "cow", art: "🐮" },
  { id: "sheep", art: "🐑" },
  { id: "rabbit", art: "🐰" },
  { id: "duck", art: "🦆" },
];

export interface Pen {
  id: string;
  art: string;
  /** One animal's spoken name (strings token). */
  one: string;
  /** The pen's name, the animals in the plural (strings token). */
  many: string;
  /** Which places of the pen's grid hold an animal. */
  cells: number[];
  /** Drawn size of one animal in px. */
  size: number;
}

function distinct(rng: Rng, lo: number, hi: number, n: number): number[] {
  return shuffle(rng, Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)).slice(0, n);
}

export function pens(rng: Rng, l: Level): Ask {
  const n = byTier(l.tier, 3, 3, 4);
  const dir: "up" | "down" = l.tier >= 3 ? "down" : "up";
  const lo = byTier(l.tier, 1, 3, pick(rng, [4, 5]));
  const counts = distinct(rng, lo, byTier(l.tier, 5, 9, lo + 5), n);
  const kinds = shuffle(rng, PEN_ANIMALS).slice(0, n);
  const cols = l.tier <= 1 ? 5 : 4;
  const places = l.tier <= 1 ? 10 : 12;
  const bySize = [...counts].sort((a, b) => a - b);
  const sizes = [40, 32, 27, 22];

  const list: (Pen & { count: number })[] = kinds.map((k, i) => {
    const count = counts[i]!;
    const all = Array.from({ length: places }, (_, c) => c);
    const cells = l.tier <= 1 ? all.slice(0, count) : shuffle(rng, all).slice(0, count).sort((a, b) => a - b);
    const size = l.tier >= 3 ? sizes[bySize.indexOf(count)]! : 32;
    return { id: k.id, art: k.art, one: `§pn.one.${k.id}`, many: `§pn.many.${k.id}`, cells, size, count };
  });

  const line = [...list].sort((a, b) => (dir === "up" ? a.count - b.count : b.count - a.count));
  const backwards = [...line].reverse();
  const same = (x: typeof line, y: typeof line): boolean => x.every((p, i) => p.id === y[i]!.id);
  // The pens start in a mixed-up line: neither the answer nor the answer backwards.
  let start = shuffle(rng, line);
  for (let k = 0; k < 40 && (same(start, line) || same(start, backwards)); k++) start = shuffle(rng, line);
  if (same(start, line) || same(start, backwards)) start = [line[1]!, line[0]!, ...line.slice(2)];

  const label = (ps: typeof line, off?: string): string => ps.map((p) => `${p.art} ${p.id === off ? p.count + (p.count < 10 ? 1 : -1) : p.count}`).join(" → ");
  const correctId = line.map((p) => `${p.id}=${p.count}`).join(",");
  const mixed = pick(rng, [[line[1]!, line[0]!, ...line.slice(2)], [line[0]!, line[2]!, line[1]!, ...line.slice(3)]]);
  const wrong = [
    ...list.map((p) => ({ id: `count-${p.id}`, label: label(line, p.id), tag: `miscount-${p.id}` })),
    { id: "reverse", label: label(backwards), tag: `reverse-${dir}` },
    { id: "order", label: label(mixed), tag: `order-${dir}` },
  ];
  // ri keeps the options from always listing the right one first.
  const options = wrong.map(({ id, label: text }) => ({ id, label: text }));
  options.splice(ri(rng, 0, options.length), 0, { id: correctId, label: label(line) });

  return {
    game: "pens",
    payload: {
      // The number itself stays out of the scene: the pen shows its animals only.
      pens: start.map((p): Pen => ({ id: p.id, art: p.art, one: p.one, many: p.many, cells: p.cells, size: p.size })),
      tiles: Array.from({ length: l.tier <= 1 ? 5 : 10 }, (_, i) => i + 1),
      dir,
      cols,
      words: {
        line: `§pn.line.${dir}`,
        first: `§pn.first.${dir}`,
        last: `§pn.last.${dir}`,
        shelf: "§pn.shelf",
        tile: "§pn.tile",
        sign: "§pn.sign",
        left: "§pn.left",
        right: "§pn.right",
        counted: "§pn.counted",
      },
    },
    correctId,
    options,
    prompt: dir === "up" ? "pensUp" : "pensDown",
    vars: {},
    title: "dat.pens",
    misconception: Object.fromEntries(wrong.map((w) => [w.id, w.tag])),
  };
}
