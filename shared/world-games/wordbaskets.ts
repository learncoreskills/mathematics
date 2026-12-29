import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, type Ask, type Level } from "./common.js";

// Word Baskets (K-POS-1): toys sit in, on, under and next to furniture; the child names where each one is by
// putting its tag in a position-word basket. Tier 1: three toys, three different words (one basket stays empty).
// Tier 2: four toys, one word used twice (one basket stays empty). Tier 3: five toys, all four words, and a wagon
// with one toy in it and another under it. The word left out on tiers 1 and 2 changes from round to round.
// No furniture is a basket: "basket" means only the word baskets.

export type BasketRel = "in" | "on" | "under" | "next";
export type BasketThing = "box" | "wagon" | "table" | "chair" | "bed";

export const BASKET_RELS: BasketRel[] = ["in", "on", "under", "next"];
export const BASKET_SUPPORTS: Record<BasketThing, BasketRel[]> = {
  box: ["in", "next"],
  wagon: ["in", "under", "next"],
  table: ["on", "under", "next"],
  chair: ["on", "under", "next"],
  bed: ["on", "under", "next"],
};
const EMOJI = { duck: "🦆", ball: "⚽", robot: "🤖", car: "🚗", teddy: "🧸", drum: "🥁" } as const;
type Toy = keyof typeof EMOJI;
const SPOT: Record<BasketRel, string> = { on: "top", under: "low", next: "side", in: "middle" };

interface Spot {
  thing: BasketThing;
  rel: BasketRel;
}

/** Puts one toy per word in `rels` on the given furniture (one toy per place, every piece used); else undefined. */
function arrange(rng: Rng, things: BasketThing[], rels: BasketRel[], fixed: Spot[]): Spot[] | undefined {
  const spots = [...fixed];
  const left = [...rels];
  for (const f of fixed) left.splice(left.indexOf(f.rel), 1);
  for (const rel of left) {
    // "Under the wagon" is kept for the top tier, where it is set up beforehand.
    const free = things.filter((t) => BASKET_SUPPORTS[t].includes(rel) && !(t === "wagon" && rel === "under") && !spots.some((s) => s.thing === t && s.rel === rel));
    if (free.length === 0) return undefined;
    // An empty piece of furniture is filled first.
    const empty = free.filter((t) => !spots.some((s) => s.thing === t));
    spots.push({ thing: pick(rng, empty.length > 0 ? empty : free), rel });
  }
  return things.every((t) => spots.some((s) => s.thing === t)) ? spots : undefined;
}

function room(rng: Rng, tier: number): Spot[] {
  // The first draws of neighbouring small seeds are close together, so the left-out word comes from finer digits.
  const out = BASKET_RELS[(Math.floor(rng() * 4096) + tier) % BASKET_RELS.length]!;
  const used = tier >= 3 ? BASKET_RELS : BASKET_RELS.filter((r) => r !== out);
  const rels: BasketRel[] = tier === 1 ? [...used] : [...used, pick(rng, used)];
  const twoIn = rels.filter((r) => r === "in").length === 2;
  for (;;) {
    const surfaces = shuffle(rng, ["table", "chair", "bed"] as BasketThing[]);
    let things: BasketThing[];
    if (tier === 1) things = ["box", surfaces[0]!];
    else if (tier === 2) things = twoIn ? ["box", "wagon", surfaces[0]!] : ["box", surfaces[0]!, surfaces[1]!];
    else things = ["wagon", surfaces[0]!, twoIn ? "box" : pick(rng, ["box", surfaces[1]!] as BasketThing[])];
    const fixed: Spot[] = tier >= 3 ? [{ thing: "wagon", rel: "in" }, { thing: "wagon", rel: "under" }] : [];
    const spots = arrange(rng, things, rels, fixed);
    if (spots) return spots;
  }
}

/** The answer string for one choice of basket per toy, in the order of the tags. */
const answerOf = (toys: Toy[], rels: BasketRel[]): string => toys.map((t, i) => `${t}=${rels[i]!}`).join(",");

const pairTag = (a: BasketRel, b: BasketRel): string => `mix-${[a, b].sort((x, y) => BASKET_RELS.indexOf(x) - BASKET_RELS.indexOf(y)).join("-")}`;

export function wordBaskets(rng: Rng, l: Level): Ask {
  const spots = room(rng, l.tier);
  const toys = shuffle(rng, Object.keys(EMOJI) as Toy[]).slice(0, spots.length);
  const placed = shuffle(rng, spots).map((s, i) => ({ ...s, toy: toys[i]! }));
  const tags = shuffle(rng, toys);
  const truth = tags.map((t) => placed.find((p) => p.toy === t)!.rel);
  const correctId = answerOf(tags, truth);

  // The named slips: one tag in another basket, two tags swapped, or every tag in one basket.
  const misconception: Record<string, string> = {};
  truth.forEach((rel, i) => {
    for (const other of BASKET_RELS) if (other !== rel) misconception[answerOf(tags, truth.map((r, k) => (k === i ? other : r)))] = pairTag(rel, other);
    for (let j = i + 1; j < truth.length; j++) {
      if (truth[j] === rel) continue;
      misconception[answerOf(tags, truth.map((r, k) => (k === i ? truth[j]! : k === j ? rel : r)))] = pairTag(rel, truth[j]!);
    }
  });
  for (const rel of BASKET_RELS) misconception[answerOf(tags, truth.map(() => rel))] = "one-basket";

  const name = (t: Toy): string => `§wb.toy.${t}`;
  const things = [...new Set(spots.map((s) => s.thing))];
  return {
    game: "wordbaskets",
    payload: {
      stations: shuffle(rng, things).map((id) => ({ id, name: `§wb.thing.${id}` })),
      toys: placed.map((p) => ({ id: p.toy, emoji: EMOJI[p.toy], name: name(p.toy), seen: `${name(p.toy)}, §wb.thing.${p.thing}, §wb.spot.${SPOT[p.rel]}`, at: p.thing, rel: p.rel })),
      tags,
      bins: shuffle(rng, BASKET_RELS).map((id) => ({ id, label: `§wb.word.${id}` })),
      words: { room: "§wb.room", tray: "§wb.tray", baskets: "§wb.baskets", tag: "§wb.tag", hear: "§wb.hear", lang: "§wb.lang" },
    },
    correctId,
    options: [correctId, ...Object.keys(misconception)].map((id) => ({ id, label: id.split(",").map((p) => `§wb.toy.${p.split("=")[0]!}: §wb.word.${p.split("=")[1]!}`).join("; ") })),
    prompt: "wordBaskets",
    vars: {},
    title: "pos.wordbaskets",
    misconception,
  };
}
