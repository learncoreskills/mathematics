import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Depot Train (repeating patterns, G1-ALG-5). A music or workshop train starts at the engine with a repeating pattern.
// The child (1) marks the car where the pattern's first part ends (describes it) and (2) fills the empty spots with
// single or joined pairs of cars from a depot that holds only a few of each (extends it).
// Answer: `<cars in the part>:<colours added>`. Tier 1: two colours, part of 2 or 3 cars, 4 spots. Tier 2: AABB or ABC,
// the row always stops mid-part, 5 spots. Tier 3: 4-car parts with three colours and a doubled car, 6 spots.

export interface DepotCar {
  colour: string;
  load: string;
  name: string;
}
export interface DepotBlock {
  /** The colour letters of the coupled cars, in order. */
  id: string;
  name: string;
  count: number;
  cars: DepotCar[];
}

const SETS = {
  band: { r: "🥁", b: "🔔", y: "🎺", g: "🎸" },
  shop: { r: "⚙️", b: "🔩", y: "🧲", g: "🔋" },
} as const;
type SetKey = keyof typeof SETS;
type Colour = keyof (typeof SETS)["band"];
const COLOURS: Colour[] = ["r", "b", "y", "g"];

const NAMES: Record<SetKey, Record<Colour, [string, string]>> = {
  band: {
    r: ["red drum car", "wagon rouge au tambour"],
    b: ["blue bell car", "wagon bleu à la cloche"],
    y: ["yellow horn car", "wagon jaune à la trompette"],
    g: ["green guitar car", "wagon vert à la guitare"],
  },
  shop: {
    r: ["red gear car", "wagon rouge à l'engrenage"],
    b: ["blue bolt car", "wagon bleu au boulon"],
    y: ["yellow magnet car", "wagon jaune à l'aimant"],
    g: ["green battery car", "wagon vert à la pile"],
  },
};

/** Every car name in one language, as strings entries `dp.<set>.<colour>`. */
export function depotNames(lang: "en" | "fr"): Record<string, string> {
  const out: Record<string, string> = {};
  for (const set of Object.keys(NAMES) as SetKey[])
    for (const c of COLOURS) out[`dp.${set}.${c}`] = NAMES[set][c][lang === "en" ? 0 : 1];
  return out;
}

/** The repeating parts of each tier; none is itself a repeat of something shorter, and no tier repeats an earlier one. */
export const DEPOT_UNITS = [
  ["AB", "AAB", "ABB"],
  ["AABB", "ABC"],
  ["ABBC", "AABC", "ABCC"],
];

/** Sizes (1 or 2 cars) of depot pieces that add up to `total`: at least one joined pair, at most two single cars. */
function cut(rng: Rng, total: number): number[] {
  for (let tries = 0; tries < 200; tries++) {
    const out: number[] = [];
    let left = total;
    while (left > 0) {
      const n = ri(rng, 1, Math.min(2, left));
      out.push(n);
      left -= n;
    }
    if (out.includes(2) && out.filter((n) => n === 1).length <= 2) return out;
  }
  const out: number[] = Array.from({ length: Math.floor(total / 2) }, () => 2);
  if (total % 2 > 0) out.push(1);
  return out;
}

/** Every joined pair of the colours. */
const pairsOf = (colours: string[]): string[] => colours.flatMap((a) => colours.map((b) => a + b));

/** `length` colours of the endless repeat of `unit`, starting at position `from`. */
const repeat = (unit: string, from: number, length: number): string =>
  Array.from({ length }, (_, i) => unit[(from + i) % unit.length]!).join("");

export function depotTrain(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const set = pick(rng, Object.keys(SETS) as SetKey[]);
  const template = pick(rng, DEPOT_UNITS[tier - 1]!);
  const paint = shuffle(rng, COLOURS);
  const unit = Array.from(template, (ch) => paint["ABC".indexOf(ch)]!).join("");
  const k = unit.length;
  // At least two whole parts are shown; from tier 2 the row always stops in the middle of a part.
  const shownLength = 2 * k + ri(rng, tier === 1 ? 0 : 1, k - 1);
  const slots = byTier(tier, 4, 5, 6);
  const shownRow = repeat(unit, 0, shownLength);
  const added = repeat(unit, shownLength, slots);
  const used = [...new Set(unit)];

  const stock = new Map<string, number>();
  let at = 0;
  for (const n of cut(rng, slots)) {
    const id = added.slice(at, at + n);
    stock.set(id, (stock.get(id) ?? 0) + 1);
    at += n;
  }
  // A right pair and a wrong pair both come in two copies or more, so the count never points to the answer.
  const right = shuffle(rng, [...stock.keys()].filter((id) => id.length === 2)).sort((a, b) => stock.get(b)! - stock.get(a)!)[0]!;
  const copies = Math.max(2, stock.get(right)!);
  stock.set(right, copies);
  const never = pairsOf(used).filter((id) => !added.includes(id));
  // When every pair of the pattern's colours fits somewhere, the wrong pair borrows one other colour.
  const other = paint.find((c) => !used.includes(c))!;
  const wrong = pick(rng, never.length > 0 ? never : used.flatMap((c) => [c + other, other + c]));
  stock.set(wrong, copies);
  // More pieces that look like the right ones, so using up the depot is not the way to finish.
  const extras = shuffle(rng, pairsOf(used).filter((id) => !stock.has(id)));
  for (const id of extras.slice(0, byTier(tier, 1, 2, 2))) stock.set(id, 1);

  const car = (c: string): DepotCar => ({ colour: c, load: SETS[set][c as Colour], name: `§dp.${set}.${c}` });
  const blocks: DepotBlock[] = shuffle(rng, [...stock]).map(([id, count]) => {
    const cars = Array.from(id, car);
    return { id, name: cars.map((x) => x.name).join(" + "), count, cars };
  });

  const correctId = `${k}:${added}`;
  const label = (part: number, row: string): string => `${part}: ${Array.from(row, (c) => `§dp.${set}.${c}`).join(" + ")}`;
  const options = [{ id: correctId, label: label(k, added) }];
  const misconception: Record<string, string> = {};
  const slip = (part: number, row: string, tag: string): void => {
    const id = `${part}:${row}`;
    if (id === correctId || misconception[id] !== undefined) return;
    misconception[id] = tag;
    options.push({ id, label: label(part, row) });
  };
  // Right part marked, wrong cars added.
  slip(k, repeat(unit, 0, slots), "restart");
  slip(k, repeat([...unit].reverse().join(""), 0, slots), "backwards");
  const single = [...unit].filter((c, i) => c !== unit[(i + k - 1) % k]).join("");
  slip(k, repeat(single, 0, slots), "doubles");
  slip(k, shownRow.at(-1)!.repeat(slots), "last-car");
  for (let i = 0; i < slots; i++)
    for (const c of used) slip(k, added.slice(0, i) + c + added.slice(i + 1), "one-car");
  // Right cars added, wrong part marked.
  for (let part = 1; part <= shownLength; part++) {
    if (part === k) continue;
    slip(part, added, part < k ? "part-short" : part % k === 0 ? "part-double" : "part-long");
  }

  return {
    game: "depottrain",
    payload: {
      shown: Array.from(shownRow, car),
      stock: blocks,
      slots,
      words: {
        track: "§dp.track",
        engine: "§dp.engine",
        car: "§dp.car",
        spot: "§dp.spot",
        depot: "§dp.depot",
        left: "§dp.left",
      },
    },
    correctId,
    options,
    prompt: "depotTrain",
    vars: {},
    title: "alg.depot",
    misconception,
  };
}
