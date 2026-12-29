import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Parcel Parade (order 3-5 objects and find the middle one, Metrovia K). The child tests two things at a time and lines
// them all up: closed parcels on a balance (weight), rolled ribbons unrolled from one start line (length), closed jugs
// each poured into the same glass (capacity). Nothing about the answer shows until a thing is tested.
// Tier 1: 3 things of one drawn size, smallest amount first, far apart. Tier 2: 4 things, either direction, drawn sizes
// that mislead. Tier 3: 5 things, either direction, one step apart. At 3 and 5 the task is sometimes only the middle one.

export type ParadeAttr = "weight" | "length" | "capacity";
export type ParadeColour = "red" | "blue" | "green" | "yellow" | "purple";

export interface ParadeThing {
  id: ParadeColour;
  name: string;
  /** The hidden weight, length or capacity (1 to 9). */
  v: number;
  /** Drawn size of the closed thing (1 to 3); it says nothing about `v`. */
  size: 1 | 2 | 3;
}

const COLOURS: ParadeColour[] = ["red", "blue", "green", "yellow", "purple"];

/** Sizes for things listed smallest value first: never growing or shrinking with the value, so size is no shortcut. */
function sizesFor(rng: Rng, n: number): ParadeThing["size"][] {
  const drawn = [1, 3, 2, ri(rng, 1, 3), ri(rng, 1, 3)].slice(0, n) as ParadeThing["size"][];
  const oneWay = (s: number[]): boolean => s.every((x, i) => i === 0 || x >= s[i - 1]!) || s.every((x, i) => i === 0 || x <= s[i - 1]!);
  // All of 1, 2 and 3 are in the list, so some order of it goes neither way.
  let sizes = shuffle(rng, drawn);
  while (oneWay(sizes)) sizes = shuffle(rng, drawn);
  return sizes;
}

export function parcelParade(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const n = tier + 2;
  const attr = pick<ParadeAttr>(rng, ["weight", "weight", "length", "capacity"]);
  const task = n % 2 === 1 && ri(rng, 0, 2) === 0 ? "middle" : "line";
  const dir = task === "line" && tier > 1 && ri(rng, 0, 1) === 0 ? "desc" : "asc";

  const step = 4 - tier;
  const base = ri(rng, 1, tier === 3 ? 5 : 3);
  const sizes = tier === 1 ? [2, 2, 2] as ParadeThing["size"][] : sizesFor(rng, n);
  const colours = shuffle(rng, COLOURS).slice(0, n);
  /** Smallest value first. */
  const rising: ParadeThing[] = colours.map((id, i) => ({ id, name: `§parade.${attr}.${id}`, v: base + i * step, size: sizes[i]! }));

  const answer = (dir === "asc" ? rising : [...rising].reverse()).map((t) => t.id as string);
  const backwards = [...answer].reverse().join(",");
  // The quay never shows the answer, forwards or backwards.
  let things = shuffle(rng, rising);
  while ([answer.join(","), backwards].includes(things.map((t) => t.id).join(","))) things = shuffle(rng, rising);

  const misconception: Record<string, string> = {};
  let options: { id: string; label: string }[];
  let correctId: string;

  if (task === "middle") {
    const middle = (n - 1) / 2;
    correctId = rising[middle]!.id;
    options = things.map((t) => ({ id: t.id as string, label: t.name }));
    rising.forEach((t, i) => {
      if (i !== middle) misconception[t.id] = i === 0 || i === n - 1 ? "picked-end" : "picked-beside";
    });
  } else {
    correctId = answer.join(",");
    misconception[backwards] = "reversed";
    for (let i = 0; i + 1 < n; i++) {
      const swapped = [...answer];
      [swapped[i], swapped[i + 1]] = [swapped[i + 1]!, swapped[i]!];
      misconception[swapped.join(",")] = "swapped";
    }
    const label = (id: string): string => id.split(",").map((c) => `§parade.${attr}.${c}`).join(" → ");
    options = shuffle(rng, [correctId, ...Object.keys(misconception)]).map((id) => ({ id, label: label(id) }));
  }

  const state = (key: string): string => `§parade.${attr}.${key}`;
  return {
    game: "parcelparade",
    payload: {
      attr,
      task,
      dir,
      things,
      words: {
        quay: "§parade.quay",
        station: state("station"),
        test: "§parade.test",
        spot: "§parade.spot",
        star: "§parade.star",
        line: "§parade.line",
        more: state("more"),
        less: state("less"),
        first: state(dir === "asc" ? "least" : "most"),
        last: state(dir === "asc" ? "most" : "least"),
      },
    },
    correctId,
    options,
    prompt: `parade.${attr}.${task === "middle" ? "middle" : dir}`,
    vars: {},
    title: `mea.parade.${attr}`,
    misconception,
  };
}
