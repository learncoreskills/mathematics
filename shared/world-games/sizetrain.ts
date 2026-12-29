import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Wrong Carriage (order 3-5 objects and find the middle one, Metrovia K). A train should go in order from the engine,
// by length, weight or capacity, but one wagon was moved. The child finds it and puts it back where it belongs.
// Tier 1: 3 wagons, smallest amount next to the engine, far apart. Tier 2: 4 wagons, either direction, closer.
// Tier 3: 5 wagons, either direction, closest, and a flag to put on the middle wagon.
// Answer: the wagon ids from the engine, `,`-joined; tier 3 adds `|<flagged id>` once the order is right.

export type TrainAttr = "length" | "weight" | "capacity";

export interface TrainCar {
  id: string;
  name: string;
  /** The picture carried; a length wagon has none, its own drawn length is the thing to compare. */
  emoji: string;
  /** Rank from small to big (weight, capacity), or the drawn length in half units. */
  v: number;
}

const COLOURS = ["red", "blue", "green", "yellow", "purple"];

/** Everyday things listed from light to heavy and from holds little to holds lots; neighbours differ clearly. */
export const TRAIN_LADDERS: Record<"weight" | "capacity", readonly (readonly [string, string])[]> = {
  weight: [["bee", "🐝"], ["mouse", "🐭"], ["hen", "🐔"], ["sheep", "🐑"], ["cow", "🐄"], ["elephant", "🐘"]],
  capacity: [["spoon", "🥄"], ["cup", "☕"], ["teapot", "🫖"], ["bucket", "🪣"], ["bathtub", "🛁"]],
};

/** Three rungs that are far apart, for the first tier. */
const FAR: Record<"weight" | "capacity", number[][]> = {
  weight: [[0, 2, 4], [0, 2, 5], [0, 3, 5], [1, 3, 5]],
  capacity: [[0, 2, 4], [0, 1, 3], [0, 3, 4], [1, 3, 4]],
};

/** `n` wagons, smallest first. */
function risingCars(rng: Rng, attr: TrainAttr, tier: number): TrainCar[] {
  const n = tier + 2;
  if (attr === "length") {
    const step = [6, 4, 3][tier - 1]!;
    const base = tier === 3 ? ri(rng, 7, 8) : ri(rng, 5, 7);
    return shuffle(rng, COLOURS)
      .slice(0, n)
      .map((id, i) => ({ id, name: `§train.car.${id}`, emoji: "", v: base + i * step }));
  }
  const ladder = TRAIN_LADDERS[attr];
  const rungs = tier === 1 ? pick(rng, FAR[attr]) : shuffle(rng, ladder.map((_, i) => i)).slice(0, n).sort((a, b) => a - b);
  return rungs.map((r) => ({ id: ladder[r]![0], name: `§train.${ladder[r]![0]}`, emoji: ladder[r]![1], v: r + 1 }));
}

function permutations<T>(items: T[]): T[][] {
  if (items.length <= 1) return [items];
  return items.flatMap((head, i) => permutations([...items.slice(0, i), ...items.slice(i + 1)]).map((rest) => [head, ...rest]));
}

/** The list with the thing at `from` taken out and put in again at `to`. */
export function moved<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  const [one] = next.splice(from, 1);
  next.splice(to, 0, one!);
  return next;
}

export function sizeTrain(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const attr = pick<TrainAttr>(rng, ["length", "weight", "capacity"]);
  const dir = tier > 1 && ri(rng, 0, 1) === 0 ? "desc" : "asc";
  const flag = tier === 3;

  const rising = risingCars(rng, attr, tier);
  const target = dir === "asc" ? rising : [...rising].reverse();
  const n = target.length;
  // One wagon of the finished train is moved somewhere else.
  const from = ri(rng, 0, n - 1);
  let to = ri(rng, 0, n - 2);
  if (to >= from) to += 1;
  const cars = moved(target, from, to);

  const ids = target.map((c) => c.id);
  const order = ids.join(",");
  const backwards = [...ids].reverse().join(",");
  const middle = ids[(n - 1) / 2];
  const correctId = flag ? `${order}|${middle!}` : order;

  const nameOf = new Map(target.map((c) => [c.id, c.name]));
  const label = (list: string): string => list.split(",").map((id) => nameOf.get(id)!).join(" → ");
  const options = [{ id: correctId, label: flag ? `${label(order)} 🚩 ${nameOf.get(middle!)!}` : label(order) }];
  const misconception: Record<string, string> = {};
  for (const list of permutations(ids)) {
    const id = list.join(",");
    if (id === order) continue;
    options.push({ id, label: label(id) });
    misconception[id] = id === backwards ? "reversed" : "still-out";
  }
  if (flag) {
    ids.forEach((id, i) => {
      if (id === middle) return;
      const wrong = `${order}|${id}`;
      options.push({ id: wrong, label: `${label(order)} 🚩 ${nameOf.get(id)!}` });
      misconception[wrong] = i === 0 || i === n - 1 ? "flag-end" : "flag-beside";
    });
  }

  return {
    game: "sizetrain",
    payload: {
      attr,
      dir,
      flag,
      cars,
      words: {
        train: "§train.train",
        engine: "§train.engine",
        rule: `§train.rule.${attr}.${dir}`,
        tip: "§train.tip",
        place: "§train.place",
        length: "§train.length",
        flag: "§train.flag",
        flagged: "§train.flagged",
      },
    },
    correctId,
    options,
    prompt: `sizetrain.${attr}.${dir}${flag ? ".flag" : ""}`,
    vars: {},
    title: "mea.sizetrain",
    misconception,
  };
}
