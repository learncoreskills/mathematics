import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick,type Ask, type Level } from "./common.js";

// Harbour word wagons (size words): each wagon carries two things, and the child puts each of the wagon's word tags
// on the thing it describes. A word is only ever compared inside its own wagon.
// Tier 1: 3 wagons whose two things differ in ONE way, one word each.
// Tier 2: 3 wagons whose two things differ in TWO ways, mostly crosswise (the big one is the light one), one word each:
//         the child must pick the right attribute, not just "the bigger thing".
// Tier 3: the same kind of wagons with two words each, one per attribute; both may belong on the same thing.

export type WagonAttr = "size" | "length" | "weight" | "capacity";
export type Word = "big" | "small" | "long" | "short" | "heavy" | "light" | "full" | "empty";

/** The two words of an attribute: [more, less]. */
export const WORDS: Record<WagonAttr, readonly [Word, Word]> = {
  size: ["big", "small"],
  length: ["long", "short"],
  weight: ["heavy", "light"],
  capacity: ["full", "empty"],
};

export const attrOf = (word: Word): WagonAttr => (Object.keys(WORDS) as WagonAttr[]).find((a) => WORDS[a].includes(word))!;

export type PictureKind = "crate" | "balloon" | "rock" | "ribbon" | "log" | "bucket";

/** A drawn thing. `size` scales the whole drawing, `length` is its drawn length, `water` fills a bucket. */
export interface Thing {
  kind: PictureKind;
  size: number;
  length: number;
  water: boolean;
}

export const BIG = 1;
export const SMALL = 0.55;
export const LONG = 92;
export const SHORT = 42;

const thing = (kind: PictureKind, extra: Partial<Thing> = {}): Thing => ({ kind, size: BIG, length: LONG, water: false, ...extra });

/** Whether `word` describes `a` when it is compared with `b`, the other thing on the wagon. */
export function describes(word: Word, a: Thing, b: Thing): boolean {
  const heavy = (t: Thing): number => (t.kind === "rock" || t.kind === "log" ? 1 : 0);
  switch (word) {
    case "big": return a.size > b.size;
    case "small": return a.size < b.size;
    case "long": return a.length > b.length;
    case "short": return a.length < b.length;
    case "heavy": return heavy(a) > heavy(b);
    case "light": return heavy(a) < heavy(b);
    case "full": return a.water && !b.water;
    case "empty": return !a.water && b.water;
  }
}

export interface Wagon {
  attrs: WagonAttr[];
  things: [Thing, Thing];
  words: Word[];
}

const oneWay: Record<WagonAttr, () => [Thing, Thing]> = {
  size: () => [thing("crate"), thing("crate", { size: SMALL })],
  length: () => [thing("ribbon"), thing("ribbon", { length: SHORT })],
  weight: () => [thing("rock"), thing("balloon")],
  capacity: () => [thing("bucket", { water: true }), thing("bucket")],
};

type Pair = "size-weight" | "size-capacity" | "length-weight";

/** Two things differing in two ways. `cross`: the thing with "more" of the first has "less" of the second. */
function twoWays(pair: Pair, cross: boolean): { attrs: WagonAttr[]; things: [Thing, Thing] } {
  switch (pair) {
    case "size-weight":
      return { attrs: ["size", "weight"], things: [thing(cross ? "balloon" : "rock"), thing(cross ? "rock" : "balloon", { size: SMALL })] };
    case "size-capacity":
      return { attrs: ["size", "capacity"], things: [thing("bucket", { water: !cross }), thing("bucket", { size: SMALL, water: cross })] };
    case "length-weight":
      return { attrs: ["length", "weight"], things: [thing(cross ? "ribbon" : "log"), thing(cross ? "log" : "ribbon", { length: SHORT })] };
  }
}

export function wagonsFor(rng: Rng, tier: number): Wagon[] {
  const word = (attr: WagonAttr): Word => pick(rng, WORDS[attr]);
  const flip = (things: [Thing, Thing]): [Thing, Thing] => (pick(rng, [true, false]) ? things : [things[1], things[0]]);
  if (tier <= 1) {
    return shuffle(rng, Object.keys(WORDS) as WagonAttr[])
      .slice(0, 3)
      .map((attr) => ({ attrs: [attr], things: flip(oneWay[attr]()), words: [word(attr)] }));
  }
  // At most one wagon per round is not crosswise, so "the big one" is never a safe habit.
  const aligned = pick(rng, [-1, 0, 1, 2]);
  return shuffle(rng, ["size-weight", "size-capacity", "length-weight"] as Pair[]).map((pair, i) => {
    const w = twoWays(pair, i !== aligned);
    const words = tier === 2 ? [word(pick(rng, w.attrs))] : shuffle(rng, w.attrs.map(word));
    return { attrs: w.attrs, things: flip(w.things), words };
  });
}

/** Every run of `n` sides (0 = left thing, 1 = right thing). */
const runs = (n: number): number[][] => (n === 0 ? [[]] : runs(n - 1).flatMap((head) => [[...head, 0], [...head, 1]]));

/** What the screen reader says about a thing, in words that are not the tags themselves. */
function facts(t: Thing, attrs: WagonAttr[]): string[] {
  const out: string[] = [];
  if (attrs.includes("size")) out.push(t.size === BIG ? "§ww.f.roomy" : "§ww.f.tiny");
  if (attrs.includes("length")) out.push(t.length === LONG ? "§ww.f.far" : "§ww.f.near");
  if (attrs.includes("capacity")) out.push(t.water ? "§ww.f.water" : "§ww.f.dry");
  return out;
}

export function wordWagons(rng: Rng, l: Level): Ask {
  const wagons = wagonsFor(rng, l.tier);
  const words = wagons.flatMap((w) => w.words);
  const right = wagons.flatMap((w) => w.words.map((word) => (describes(word, w.things[0], w.things[1]) ? 0 : 1)));
  const correctId = right.join("-");
  const label = (run: number[]): string => run.map((side, i) => `§ww.w.${words[i]!} §ww.side.${side}`).join(", ");
  const options = [{ id: correctId, label: label(right) }];
  const misconception: Record<string, string> = {};
  for (const run of runs(words.length)) {
    const id = run.join("-");
    if (id === correctId) continue;
    options.push({ id, label: label(run) });
    // The slip is named after the attribute of the first word put on the wrong thing.
    misconception[id] = `ww-${attrOf(words[run.findIndex((side, i) => side !== right[i])]!)}`;
  }
  return {
    game: "wordwagons",
    payload: {
      wagons: wagons.map((w) => ({
        things: w.things.map((t) => ({ ...t, name: `§ww.thing.${t.kind}`, facts: facts(t, w.attrs) })),
        tags: w.words.map((word) => ({ word, text: `§ww.w.${word}` })),
      })),
      words: { wagon: "§ww.wagon", tags: "§ww.tags", lang: "§ww.lang", left: "§ww.side.0", right: "§ww.side.1" },
    },
    correctId,
    options,
    prompt: "wordwagons",
    vars: {},
    title: "mea.wordwagons",
    misconception,
  };
}
