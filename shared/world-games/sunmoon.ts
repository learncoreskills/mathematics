import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, opts, pick, ri, type Ask, type Level } from "./common.js";

// Sun Moon Sort: the desert wind has blown some pictures into the wrong basket; the child puts every picture right.
// Tier 1: day or night. Tier 2: morning or evening (both have a low sun). Tier 3: morning, midday, evening, night.

export type SunPart = "morning" | "day" | "midday" | "evening" | "night";

export interface SunEvent {
  id: string;
  pic: string;
}

const ev = (id: string, pic: string): SunEvent => ({ id, pic });

const LUNCH = ev("lunch", "🥪");
const RECESS = ev("recess", "🛝");
const PICNIC = ev("picnic", "🧺");
const BIKE = ev("bike", "🚲");
const BUTTERFLY = ev("butterfly", "🦋");
const SLEEP = ev("sleep", "🛌");
const STARS = ev("stars", "🌟");
const OWL = ev("owl", "🦉");
const BATS = ev("bats", "🦇");
const SCOPE = ev("scope", "🔭");
const WAKE = ev("wake", "⏰");
const BREAKFAST = ev("breakfast", "🥣");
const ROOSTER = ev("rooster", "🐓");
const BUS = ev("bus", "🚌🏫");
const DRESS = ev("dress", "👕🎒");
const SUPPER = ev("supper", "🍝");
const DISHES = ev("dishes", "🧽🍽️");
const STORY = ev("story", "📖🧸");
const GOODNIGHT = ev("goodnight", "😘🛏️");
const LUNCHBOX = ev("lunchbox", "🍱");
const HOUSE = ev("house", "🏠💤");
const DREAM = ev("dream", "💭");

/** What each basket can hold, per tier. An event sits in one basket only within a tier, so every picture has one place. */
export const SUN_POOLS: Record<1 | 2 | 3, Partial<Record<SunPart, SunEvent[]>>> = {
  1: { day: [LUNCH, RECESS, PICNIC, BIKE, BUTTERFLY], night: [SLEEP, STARS, OWL, BATS, SCOPE] },
  2: { morning: [WAKE, BREAKFAST, ROOSTER, BUS, DRESS], evening: [SUPPER, DISHES, STORY, GOODNIGHT] },
  // With both an evening and a night basket, only clear cases: stars, owls, bats or bedtime routines could go in either.
  3: { morning: [WAKE, BREAKFAST, ROOSTER, BUS, DRESS], midday: [LUNCH, LUNCHBOX], evening: [SUPPER, DISHES], night: [SLEEP, HOUSE, DREAM] },
};

const FLIP: Record<SunPart, SunPart> = { day: "night", night: "day", morning: "evening", evening: "morning", midday: "night" };

export function sunMoon(rng: Rng, l: Level): Ask {
  const tier = byTier<1 | 2 | 3>(l.tier, 1, 2, 3);
  const pools = SUN_POOLS[tier];
  const parts = Object.keys(pools) as SunPart[];
  const count = byTier(tier, 5, 6, 6);
  // The right answer is balanced: the baskets' shares differ by at most one picture (2/3, 3/3, 2/2/1/1).
  const bigger = shuffle(rng, parts).slice(0, count % parts.length);
  const used = new Set<string>();
  const drawn = parts.flatMap((part) =>
    shuffle(rng, pools[part]!.filter((e) => !used.has(e.id)))
      .slice(0, Math.floor(count / parts.length) + (bigger.includes(part) ? 1 : 0))
      .map((event) => {
        used.add(event.id);
        return { ...event, part };
      }),
  );
  const cards = shuffle(rng, drawn);

  // Two or more pictures are in the wrong basket (more at higher tiers) and at least one is already right.
  const moved = ri(rng, byTier(tier, 2, 3, 4), byTier(tier, 3, 4, 5));
  // No basket starts empty-handed with two baskets, or holding nearly everything.
  const most = byTier(tier, 4, 4, 3);
  let start: SunPart[];
  do {
    const wrongAt = new Set(shuffle(rng, cards.map((_, i) => i)).slice(0, moved));
    start = cards.map((c, i) => (wrongAt.has(i) ? pick(rng, parts.filter((p) => p !== c.part)) : c.part));
  } while (parts.some((p) => start.filter((s) => s === p).length > most));

  const encode = (where: SunPart[]): string => cards.map((c, i) => `${c.id}=${where[i]!}`).join(",");
  const right = cards.map((c) => c.part);
  const correct = encode(right);

  const misconception: Record<string, string> = {};
  const slip = (where: SunPart[], tag: string): void => {
    const id = encode(where);
    if (id !== correct) misconception[id] = tag;
  };
  if (parts.length === 2) {
    // Two baskets: every wrong filling is tagged by the first picture out of place.
    for (let bits = 1; bits < 1 << cards.length; bits++) {
      const where = right.map((p, i) => (bits & (1 << i) ? FLIP[p] : p));
      slip(where, right[right.findIndex((p, i) => where[i] !== p)]!);
    }
  } else {
    right.forEach((part, i) => {
      for (const other of parts) if (other !== part) slip(right.map((p, j) => (j === i ? other : p)), part);
    });
  }
  // With four baskets night's opposite is midday, not the two-basket "day".
  slip(right.map((p) => (parts.length > 2 && p === "night" ? "midday" : FLIP[p])), "flip");
  slip(start, "still");

  return {
    game: "sunmoon",
    payload: {
      cards: cards.map((c, i) => ({ id: c.id, pic: c.pic, text: `§sm.ev.${c.id}`, at: start[i]! })),
      baskets: parts.map((p) => ({ id: p, name: `§sm.${p}` })),
      words: Object.fromEntries(["lang", "how", "then", "basket", "moved"].map((k) => [k, k === "lang" ? "§sm.lang" : `§sm.w.${k}`])),
    },
    correctId: correct,
    options: opts([correct, ...Object.keys(misconception)]),
    prompt: tier === 1 ? "sunMoonDay" : tier === 2 ? "sunMoonEnds" : "sunMoonAll",
    vars: {},
    misconception,
    title: "tim.sunmoon",
  };
}
