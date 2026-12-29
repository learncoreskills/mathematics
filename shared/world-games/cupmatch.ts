import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Who Needs the Bigger Cup? (compare capacities, Metrovia K). Thirsty animals of different sizes each get one cup: the
// bigger the animal, the more its cup must hold. Cups are drawn true to size (w * h = what it holds), and a tap fills a
// cup and lines up one drop per splash it took.
// Tier 1: two animals; the two cups are equally wide or equally tall. Tier 2: two animals; in one round the taller cup
// holds more, in the other the wider one does, so neither height nor width alone wins. Tier 3: three animals and three
// cups where ordering by height or by width is wrong in every round.

export type CupColour = "red" | "blue" | "green" | "yellow" | "purple";
export type CupAnimal = "mouse" | "frog" | "dog" | "goat" | "elephant" | "hippo";

export interface Cup {
  id: CupColour;
  name: string;
  /** Drawn size in board units. */
  w: number;
  h: number;
  /** Splashes it takes to fill: what it holds. */
  splashes: number;
}

export interface Drinker {
  id: CupAnimal;
  name: string;
  /** 1 small, 2 middle, 3 big. */
  size: 1 | 2 | 3;
}

export interface CupRound {
  animals: Drinker[];
  cups: Cup[];
}

/** Board units of area in one splash. */
export const SPLASH = 430;
const COLOURS: CupColour[] = ["red", "blue", "green", "yellow", "purple"];
const BY_SIZE: Record<1 | 2 | 3, CupAnimal[]> = { 1: ["mouse", "frog"], 2: ["dog", "goat"], 3: ["elephant", "hippo"] };
type Shape = { w: number; h: number; splashes: number };
type Kind = "sameWide" | "sameTall" | "tallWins" | "wideWins" | "three";

const shape = (splashes: number, h: number): Shape => ({ splashes, h, w: Math.round((splashes * SPLASH) / h) });
const anyShape = (rng: Rng, splashes: number): Shape => {
  const area = splashes * SPLASH;
  return shape(splashes, ri(rng, Math.max(24, Math.ceil(area / 84)), Math.min(104, Math.floor(area / 22))));
};

/** The ids of the cups from the least to the most of `by`; undefined when two are (nearly) level. */
const ranks = (shapes: Shape[], by: (s: Shape) => number): string | undefined => {
  const sorted = shapes.map((s, i) => [by(s), i] as const).sort((a, b) => a[0] - b[0]);
  if (sorted.some((s, i) => i > 0 && s[0] - sorted[i - 1]![0] < 6)) return undefined;
  return sorted.map((s) => s[1]).join("");
};

function shapesFor(rng: Rng, kind: Kind): Shape[] {
  for (;;) {
    if (kind === "sameWide" || kind === "sameTall") {
      const low = ri(rng, 4, 7);
      const counts = [low, ri(rng, low + 3, 10)];
      return counts.map((n) =>
        kind === "sameWide" ? { splashes: n, w: 44, h: Math.round((n * SPLASH) / 44) } : { splashes: n, h: 64, w: Math.round((n * SPLASH) / 64) },
      );
    }
    if (kind === "three") {
      const counts = [ri(rng, 2, 10), ri(rng, 2, 10), ri(rng, 2, 10)].sort((a, b) => a - b);
      if (counts[1]! - counts[0]! < 2 || counts[2]! - counts[1]! < 2) continue;
      const shapes = counts.map((n) => anyShape(rng, n));
      const tall = ranks(shapes, (s) => s.h);
      const wide = ranks(shapes, (s) => s.w);
      if (tall === undefined || wide === undefined || tall === "012" || wide === "012") continue;
      return shapes;
    }
    const low = ri(rng, 3, 7);
    const small = anyShape(rng, low);
    const big = anyShape(rng, ri(rng, low + 2, 9));
    const fits = kind === "tallWins" ? big.h - small.h >= 18 && small.w - big.w >= 10 : small.h - big.h >= 18 && big.w - small.w >= 10;
    if (fits) return [small, big];
  }
}

function roundFor(rng: Rng, kind: Kind, sizes: (1 | 2 | 3)[]): CupRound {
  const colours = shuffle(rng, COLOURS);
  const cups = shapesFor(rng, kind).map((s, i): Cup => ({ id: colours[i]!, name: `§cup.${colours[i]!}`, ...s }));
  const animals = sizes.map((size): Drinker => {
    const id = pick(rng, BY_SIZE[size]);
    return { id, name: `§cup.${id}`, size };
  });
  return { animals: shuffle(rng, animals), cups: shuffle(rng, cups) };
}

/** For each animal in shown order, the index of its cup: the bigger the animal, the more it holds. */
export function cupTruth(round: CupRound): number[] {
  const order = round.cups.map((c, i) => [c.splashes, i] as const).sort((a, b) => a[0] - b[0]);
  const sizes = round.animals.map((a) => a.size).sort((a, b) => a - b);
  return round.animals.map((a) => order[sizes.indexOf(a.size)]![1]);
}

/** True when bigger animals got cups that are larger in `by`, with no two level. */
const follows = (round: CupRound, got: number[], by: (c: Cup) => number): boolean =>
  round.animals.every((a, i) =>
    round.animals.every((b, j) => a.size >= b.size || by(round.cups[got[i]!]!) < by(round.cups[got[j]!]!)),
  );

function slip(round: CupRound, got: number[]): string {
  if (follows(round, got, (c) => c.h)) return "tall";
  if (follows(round, got, (c) => c.w)) return "wide";
  if (follows(round, got, (c) => -c.splashes)) return "backwards";
  return "mixed";
}

const orders = (n: number): number[][] =>
  n === 2
    ? [
        [0, 1],
        [1, 0],
      ]
    : [0, 1, 2].flatMap((a) => [0, 1, 2].flatMap((b) => (a === b ? [] : [[a, b, 3 - a - b]])));

export function cupMatch(rng: Rng, l: Level): Ask {
  const two = (): (1 | 2 | 3)[] => [...pick<(1 | 2 | 3)[]>(rng, [[1, 2], [1, 3], [2, 3]])];
  const kinds = shuffle<Kind>(
    rng,
    byTier<Kind[]>(l.tier, ["sameWide", "sameTall"], ["tallWins", "wideWins"], ["three", "three"]),
  );
  const rounds = kinds.map((k) => roundFor(rng, k, k === "three" ? [1, 2, 3] : two()));
  const truth = rounds.map(cupTruth);
  const idOf = (got: number[][]): string => got.flatMap((g, r) => g.map((c) => rounds[r]!.cups[c]!.id)).join(",");
  const labelOf = (got: number[][]): string =>
    got.flatMap((g, r) => g.map((c, i) => `${rounds[r]!.animals[i]!.name}: ${rounds[r]!.cups[c]!.name}`)).join(" + ");
  const correctId = idOf(truth);
  const options = [{ id: correctId, label: labelOf(truth) }];
  const misconception: Record<string, string> = {};
  const all = rounds.reduce<number[][][]>((heads, r) => heads.flatMap((h) => orders(r.cups.length).map((o) => [...h, o])), [[]]);
  for (const got of all) {
    const id = idOf(got);
    if (id === correctId) continue;
    options.push({ id, label: labelOf(got) });
    const at = got.findIndex((g, r) => g.join() !== truth[r]!.join());
    misconception[id] = slip(rounds[at]!, got[at]!);
  }
  const word = (k: string): string => `§cup.${k}`;
  return {
    game: "cupmatch",
    payload: {
      rounds,
      words: {
        fill: word("fill"),
        full: word("full"),
        splashes: word("splashes"),
        pickFirst: word("pickFirst"),
        picked: word("picked"),
        gets: word("gets"),
        next: word("next"),
        animals: word("animals"),
        cups: word("cups"),
      },
    },
    correctId,
    options,
    prompt: "cupmatch",
    vars: {},
    title: "mea.cupmatch",
    misconception,
  };
}
