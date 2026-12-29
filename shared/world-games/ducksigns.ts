import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Duck photos (Counting Creek): each photo shows ducks in a line beside a flag, some wearing hats. The child puts every
// photo on a sign: "only the 3rd duck has a hat" (a place), "3 ducks have hats" (an amount) or neither. Tier 1: five
// ducks, flag on the left, the same number on both signs (another number for 1st and last). Tier 2: six ducks, the
// flag on either side. Tier 3: eight ducks, a flag side per photo, and two different numbers that also appear swapped
// round. Every tier asks for 1st to 5th and last.

export type Sign = "place" | "amount" | "none";

export interface DuckPhoto {
  flag: "left" | "right";
  /** Screen positions of the ducks in hats, counted from the left, from 1. */
  hats: number[];
}

/** The two signs of a round: the place counted from the flag and the number of hats. */
export interface SignRule {
  count: number;
  place: number;
  many: number;
}

const spotsOf = (photo: DuckPhoto, count: number): number[] => photo.hats.map((h) => (photo.flag === "left" ? h : count + 1 - h)).sort((a, b) => a - b);

export function signFor(photo: DuckPhoto, rule: SignRule): Sign {
  const spots = spotsOf(photo, rule.count);
  if (spots.length === 1 && spots[0] === rule.place) return "place";
  return spots.length === rule.many ? "amount" : "none";
}

function slipFor(photo: DuckPhoto, rule: SignRule, chosen: Sign): string | undefined {
  const truth = signFor(photo, rule);
  if (chosen === truth) return undefined;
  if (truth !== "none") return chosen !== "none" ? "swap" : truth === "place" ? "missed-place" : "missed-amount";
  const spots = spotsOf(photo, rule.count);
  if (chosen === "place") {
    if (spots.length > 1) return spots.length === rule.place ? "swap" : "many-hats";
    if (spots[0] === rule.count + 1 - rule.place) return "wrong-end";
    return spots[0] === rule.many ? "crossed" : "wrong-spot";
  }
  if (spots.length === 1) return spots[0] === rule.many ? "swap" : "one-hat";
  return spots.length === rule.place ? "crossed" : "wrong-count";
}

/** `right`, or the name of the first slip, for the sign chosen under each photo. */
export function judgeSigns(photos: readonly DuckPhoto[], rule: SignRule, chosen: readonly Sign[]): string {
  for (const [i, photo] of photos.entries()) {
    const slip = slipFor(photo, rule, chosen[i]!);
    if (slip !== undefined) return slip;
  }
  return "right";
}

/** The accessible name of a photo: which way the flag is and where the hats are on the screen. */
export function photoName(at: number, photo: DuckPhoto, count: number, words: Record<"photo" | "ducks" | "flagLeft" | "flagRight" | "hats", string>): string {
  const flag = photo.flag === "left" ? words.flagLeft : words.flagRight;
  return `${words.photo} ${String(at + 1)}. ${String(count)} ${words.ducks}. ${flag}. ${words.hats} ${photo.hats.join(", ")}`;
}

const line = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);

/** A photo whose hats sit at these places counted from the flag. */
function photoOf(flag: "left" | "right", count: number, spots: number[]): DuckPhoto {
  return { flag, hats: spots.map((s) => (flag === "left" ? s : count + 1 - s)).sort((a, b) => a - b) };
}

/** `size` places in hats; `keep` is always one of them, so the named duck alone proves nothing. */
function some(rng: Rng, count: number, size: number, keep?: number): number[] {
  const rest = shuffle(rng, line(count).filter((s) => s !== keep));
  return keep === undefined ? rest.slice(0, size) : [keep, ...rest.slice(0, size - 1)];
}

/** Places a sign can name; 0 stands for last. */
const PLACES = [1, 2, 3, 4, 5, 0] as const;

function roll(rng: Rng, tier: number, named: number): { rule: SignRule; last: boolean; photos: DuckPhoto[] } {
  // Even lines from tier 2 on, so no place is the middle one, which reads the same from both ends.
  const count = byTier(tier, 5, 6, 8);
  const last = named === 0;
  const place = last ? count : named;
  const neighbours = line(count).filter((s) => Math.abs(s - place) === 1);
  let many: number;
  let sets: number[][];
  if (tier <= 1) {
    // "1st" and "last" cannot share their number with the amount sign: one hat would fit both.
    many = !last && place >= 2 ? place : ri(rng, 2, 4);
    const other = pick(rng, [many - 1, many + 1].filter((k) => k >= 2 && k <= count));
    sets = [[place], some(rng, count, many), [pick(rng, neighbours)], some(rng, count, other, place)];
  } else if (tier === 2) {
    many = !last && place >= 2 ? place : ri(rng, 2, 4);
    const mirror = count + 1 - place;
    const other = pick(rng, [many - 1, many + 1].filter((k) => k >= 2 && k <= count));
    sets = [[place], some(rng, count, many), [mirror], [pick(rng, neighbours.filter((s) => s !== mirror))], some(rng, count, other, place)];
  } else {
    many = pick(rng, [2, 3, 4, 5].filter((k) => k !== place));
    const mirror = count + 1 - place;
    const near = [2, 3, 4, 5, 6].filter((k) => k !== many && k !== place && Math.abs(k - many) <= 2);
    // The sign's two numbers the other way round: one hat on the `many`th duck, and `place` hats.
    const swapped = place >= 2 && place <= 5 ? place : pick(rng, near);
    sets = [[place], some(rng, count, many), [mirror], [many], some(rng, count, swapped, place), some(rng, count, pick(rng, near), place)];
  }
  const sides = ["left", "right"] as const;
  const one = pick(rng, sides);
  let flags: DuckPhoto["flag"][] = sets.map(() => (tier <= 1 ? "left" : one));
  if (tier >= 3) {
    // Counting from the wrong end must change an answer: mostly a right-flag photo that fits the place sign,
    // otherwise a right-flag mirror photo that would seem to fit it.
    const placed = ri(rng, 0, 3) === 0 ? "left" : "right";
    const mirrored = placed === "left" ? "right" : pick(rng, sides);
    const others = shuffle(rng, ["left", "left", "right", "right"] as const);
    // `sets` order: place, amount, mirror, then three more.
    flags = [placed, others[0]!, mirrored, ...others.slice(1)];
  }
  const photos = shuffle(rng, sets.map((spots, i) => photoOf(flags[i]!, count, spots)));
  return { rule: { count, place, many }, last, photos };
}

/** Every slip a round can produce, found by judging every way to fill the signs. */
function slipsOf(photos: readonly DuckPhoto[], rule: SignRule): string[] {
  let ways: Sign[][] = [[]];
  for (let i = 0; i < photos.length; i++) ways = ways.flatMap((w) => (["place", "amount", "none"] as const).map((s) => [...w, s]));
  const found = new Set(ways.map((w) => judgeSigns(photos, rule, w)));
  found.delete("right");
  return [...found].sort();
}

export function duckSigns(rng: Rng, l: Level): Ask {
  // Each tier takes the place from its own draw, so one seed does not ask the same place at every tier.
  for (let skip = 1; skip < l.tier; skip++) rng();
  const named = pick(rng, PLACES);
  let round = roll(rng, l.tier, named);
  while (new Set(round.photos.map((p) => `${p.flag}${p.hats.join("")}`)).size < round.photos.length) round = roll(rng, l.tier, named);
  const { rule, last, photos } = round;
  const ord = last ? "last" : String(rule.place);
  const slips = slipsOf(photos, rule);
  return {
    game: "ducksigns",
    payload: {
      ...rule,
      last,
      photos,
      signs: { place: `§ds.only.${ord}`, amount: `§ds.many.${String(rule.many)}`, none: "§ds.none" },
      words: {
        photo: "§ds.photo",
        ducks: "§ds.ducks",
        flagLeft: "§ds.flagLeft",
        flagRight: "§ds.flagRight",
        hats: "§ds.hats",
        photos: "§ds.photos",
        signs: "§ds.signs",
        hear: "§ds.hear",
        lang: "§ds.lang",
      },
    },
    correctId: "right",
    options: [{ id: "right", label: "✔" }, ...slips.map((id, i) => ({ id, label: `✖ ${String(i + 1)}` }))],
    prompt: l.tier >= 3 ? "ducksignsEach" : "ducksigns",
    vars: { $ord: `ds.ord.${ord}`, n: rule.many },
    title: "ns.ducksigns",
    misconception: Object.fromEntries(slips.map((id) => [id, id])),
  };
}
