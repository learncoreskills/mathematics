import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, type Ask, type Level, type Opt } from "./common.js";

// Move Match (movement words, Wayfinder Reach): a seal swims next to a rock and the child names that one swim with
// TWO words: the way it went (up, down, forwards, backwards: read from the seal's nose) and what it did to the rock
// (towards, away). The same screen movement is "forwards" for one seal and "backwards" for another, and "towards" or
// "away" depending on the rock, so neither word can be read off the screen direction alone.
// Tier 1: the two kinds of word sit on their own shelves; a pale seal and a dotted trail show the swim. Tier 2: all six
// cards on one shelf, a shorter swim and no trail. Tier 3: the seal swims twice along the same line and the child names
// the first or the second swim.

export const WAYS = ["up", "down", "forwards", "backwards"] as const;
export const ROCKS = ["towards", "away"] as const;
/** Canonical order: an answer is the two chosen words in this order, joined by a comma. */
export const SEAL_WORDS = [...WAYS, ...ROCKS] as const;
export type SealWord = (typeof SEAL_WORDS)[number];

export type Side = "left" | "right" | "top" | "bottom";
export type Facing = "left" | "right";
/** One swim: positions 0..6 along the line that runs through the rock (0 = left or top), and where the nose points. */
export interface SealLeg {
  from: number;
  to: number;
  facing: Facing;
}

/** The position of the rock on the line. */
export const rockAt = (side: Side): number => (side === "left" || side === "top" ? 0 : 6);

/** The two true words of one swim. */
export function sealWords(side: Side, leg: SealLeg): [SealWord, SealWord] {
  const grows = leg.to > leg.from;
  const flat = side === "left" || side === "right";
  const way: SealWord = flat ? ((leg.facing === "right") === grows ? "forwards" : "backwards") : grows ? "down" : "up";
  const rock: SealWord = Math.abs(leg.to - rockAt(side)) < Math.abs(leg.from - rockAt(side)) ? "towards" : "away";
  return [way, rock];
}

const label = (w: SealWord): string => `§seal.w.${w}`;

/** Every pair of cards a child can send. */
const PAIRS: [SealWord, SealWord][] = SEAL_WORDS.flatMap((a, i) => SEAL_WORDS.slice(i + 1).map((b): [SealWord, SealWord] => [a, b]));

const isWay = (w: SealWord): boolean => (WAYS as readonly string[]).includes(w);

function slip(pair: [SealWord, SealWord], right: [SealWord, SealWord]): string {
  const ways = pair.filter(isWay).length;
  if (ways === 2) return "need-rock";
  if (ways === 0) return "need-way";
  if (pair[0] === right[0]) return "wrong-rock";
  if (pair[1] === right[1]) return "wrong-way";
  return "both-wrong";
}

/** A swim from `from`, going `step` places towards the far end (positive) or the near end (negative). */
const swim = (rng: Rng, from: number, step: number): SealLeg => ({ from, to: from + step, facing: rng() < 0.5 ? "left" : "right" });

export function sealSwim(rng: Rng, l: Level): Ask {
  // The first draws of neighbouring small seeds come out alike, so two are thrown away before the case is chosen.
  rng();
  rng();
  // Tier 2 swaps the axis and the rock's end, so a seed never repeats its tier 1 swim there.
  const swap = l.tier === 2;
  const flat = (rng() < 0.5) !== swap;
  const near = (rng() < 0.5) !== swap;
  const side: Side = flat ? (near ? "left" : "right") : near ? "top" : "bottom";
  const sign = (): number => (rng() < 0.5 ? 1 : -1);
  let legs: SealLeg[];
  if (l.tier >= 3) {
    // Start in the middle. Short swims, so the second can go either way whatever the first did (0..6 holds both).
    const first = swim(rng, 3, 1.5 * sign());
    // The two swims never have the same two words, so "first" and "second" must be told apart.
    const taken = sealWords(side, first).join(",");
    const others: SealLeg[] = [1.5, -1.5]
      .flatMap((step) => (["left", "right"] as const).map((facing) => ({ from: first.to, to: first.to + step, facing })))
      .filter((leg) => sealWords(side, leg).join(",") !== taken);
    legs = [first, pick(rng, others)];
  } else {
    // Tier 2 swims are shorter (and drawn without a trail): 2 places instead of 3.
    const far = l.tier === 2 ? 2 : 3;
    const step = far * sign();
    const low = far === 3 ? 1 : 2;
    legs = [swim(rng, step > 0 ? low : 6 - low, step)];
  }
  let ask = 0;
  if (legs.length === 2) ask = rng() < 0.5 ? 0 : 1;
  const answer = sealWords(side, legs[ask]!);
  const correctId = answer.join(",");
  const options: Opt[] = shuffle(rng, PAIRS).map((p) => ({ id: p.join(","), label: `${label(p[0])} + ${label(p[1])}` }));
  const misconception = Object.fromEntries(PAIRS.filter((p) => p.join(",") !== correctId).map((p) => [p.join(","), slip(p, answer)]));
  const card = (w: SealWord): { id: SealWord; name: string } => ({ id: w, name: label(w) });
  const shelves =
    l.tier <= 1
      ? [
          { name: "§seal.shelf.way", cards: shuffle(rng, WAYS).map(card) },
          { name: "§seal.shelf.rock", cards: shuffle(rng, ROCKS).map(card) },
        ]
      : [{ name: "§seal.shelf.all", cards: shuffle(rng, SEAL_WORDS).map(card) }];
  return {
    game: "sealswim",
    payload: {
      side,
      legs,
      ask,
      trail: l.tier !== 2,
      shelves,
      words: { sea: "§seal.sea", again: "§seal.again", rock: "§seal.rock", nose: "§seal.nose", first: "§seal.first", then: "§seal.then" },
    },
    correctId,
    options,
    prompt: legs.length === 1 ? "sealOne" : ask === 0 ? "sealFirst" : "sealSecond",
    vars: {},
    misconception,
  };
}
