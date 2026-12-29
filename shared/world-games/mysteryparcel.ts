import { byTier, pick, ri, type Ask, type Level } from "./common.js";
import { shuffle, type Rng } from "@learncoreskills/activity-kit";

// Mystery Parcel (Metrovia harbour): a closed parcel was weighed against one known box. Every box that might be inside
// was weighed against that same box, on its own small balance, and the child finds what fits.
// Tier 1: the parcel's balance is shown; each of three boxes lies in the other pan from the parcel, so a tilted clue
// cannot be matched by shape.
// Tier 2: the parcel's balance is now said in one short sentence, and the boxes lie in either pan.
// Tier 3: as tier 2, but every box that fits must be found (one, two or three of four).

// Closed boxes told apart by their mark: nobody can guess their weight, so only the balances say it.
export const PARCEL_THINGS = {
  star: { emoji: "⭐" },
  moon: { emoji: "🌙" },
  heart: { emoji: "❤️" },
  sun: { emoji: "☀️" },
  flower: { emoji: "🌸" },
  anchor: { emoji: "⚓" },
  fish: { emoji: "🐟" },
  clover: { emoji: "🍀" },
} as const;

export type ParcelThingId = keyof typeof PARCEL_THINGS;
/** How one thing compares with the known box: heavier, lighter or balances. */
export type MassWord = "h" | "l" | "e";
export type ParcelTilt = "left" | "right" | "level";

export interface ParcelBalance {
  /** The pan of the parcel or of the box tried; the known box is in the other one. */
  side: 0 | 1;
  tilt: ParcelTilt;
}

export interface ParcelThing {
  id: ParcelThingId;
  emoji: string;
  name: string;
  /** The balance it was weighed on. */
  balance: ParcelBalance;
}

const RELATIONS: MassWord[] = ["h", "l", "e"];

/** The balance that shows the thing in pan `side` as heavier, lighter or balancing. */
function weigh(rel: MassWord, side: 0 | 1): ParcelBalance {
  if (rel === "e") return { side, tilt: "level" };
  const down = rel === "h" ? side : 1 - side;
  return { side, tilt: down === 0 ? "left" : "right" };
}

export function mysteryParcel(rng: Rng, l: Level): Ask {
  const tier = byTier(l.tier, 1, 2, 3);
  // Heavier, lighter and balances are equally likely. The tier shifts the draw, so one seed asks all three across tiers.
  const parcel = RELATIONS[(ri(rng, 0, 2) + tier) % 3]!;
  const ids = shuffle(rng, Object.keys(PARCEL_THINGS) as ParcelThingId[]);
  const count = tier === 3 ? 4 : 3;
  const anchor = ids[0]!;
  const chosen = ids.slice(1, count + 1);
  const others = shuffle(rng, RELATIONS.filter((r) => r !== parcel));
  const fitting = tier === 3 ? pick(rng, [1, 2, 2, 3]) : 1;
  // Both other relations are shown whenever there is room, so the clue has to be read.
  const rest = Array.from({ length: count - fitting }, (_, i) => others[i % others.length]!);
  const rels = shuffle(rng, [...Array.from({ length: fitting }, () => parcel), ...rest]);

  const parcelSide = ri(rng, 0, 1) as 0 | 1;
  const things: ParcelThing[] = chosen.map((id, i) => ({
    id,
    emoji: PARCEL_THINGS[id].emoji,
    name: `§mp.t.${id}`,
    balance: weigh(rels[i]!, tier === 1 ? (parcelSide === 0 ? 1 : 0) : (ri(rng, 0, 1) as 0 | 1)),
  }));

  const correct = chosen.filter((_, i) => rels[i] === parcel).join("+");
  // Tiers 1 and 2 pick one box; tier 3 ticks any group of them, listed in card order.
  const groups: ParcelThingId[][] =
    tier === 3
      ? Array.from({ length: 2 ** count - 1 }, (_, mask) => chosen.filter((_id, i) => ((mask + 1) >> i) & 1))
      : chosen.map((id) => [id]);
  const misconception: Record<string, string> = {};
  for (const group of groups) {
    const id = group.join("+");
    if (id === correct) continue;
    const bad = group.map((t) => rels[chosen.indexOf(t)]!).find((r) => r !== parcel);
    misconception[id] = bad === undefined ? "more" : parcel === "e" ? "level" : bad === "e" ? "same" : "opposite";
  }

  const words = ["scale", "left", "right", "down", "up", "same", "parcel", "clue", "choices", "inside", "empty", "ticked", "hear", "lang"];
  return {
    game: "mysteryparcel",
    payload: {
      anchor: { id: anchor, emoji: PARCEL_THINGS[anchor].emoji, name: `§mp.t.${anchor}` },
      ...(tier === 1 ? { clue: weigh(parcel, parcelSide) } : { says: `§mp.lead §mp.p.${parcel} §mp.t.${anchor}.` }),
      things,
      many: tier === 3,
      words: Object.fromEntries(words.map((k) => [k, `§mp.${k}`])),
    },
    correctId: correct,
    options: groups.map((group) => ({ id: group.join("+"), label: group.map((t) => `§mp.t.${t}`).join(" + ") })),
    prompt: `mysteryparcel.${tier === 3 ? "all" : "one"}`,
    vars: {},
    title: "mea.mysteryparcel",
    misconception,
  };
}
