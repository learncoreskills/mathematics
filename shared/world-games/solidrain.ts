import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Geomeria Shower (link solids to everyday objects, Corner Cove): everyday things hang in the sky in three places. The
// child slides a basket under the one shaped like the solid on the sign, then lets the shower fall.
// Tier 1: the sign has a drawing and every shower has one match. Tier 2: the sign is a name only, things lie tilted and
// some showers have no match (the basket waits on the grass). Tier 3: the sign changes between two solids.

export const RAIN_SOLIDS = ["cube", "cuboid", "sphere", "cylinder", "cone"] as const;
export type RainSolid = (typeof RAIN_SOLIDS)[number];

export const RAIN_ARTS = {
  cube: ["dice", "present", "block", "crate"],
  cuboid: ["brick", "cereal", "book", "shoebox"],
  sphere: ["ball", "orange", "marble", "snowball"],
  cylinder: ["can", "drum", "log", "candle"],
  cone: ["partyhat", "marker", "carrot", "turret"],
} as const satisfies Record<RainSolid, readonly string[]>;
export type RainArt = (typeof RAIN_ARTS)[RainSolid][number];

/** The solid most easily mistaken for each one: it falls in the same shower. */
const NEAR: Record<RainSolid, readonly RainSolid[]> = {
  cube: ["cuboid"],
  cuboid: ["cylinder"],
  sphere: ["cylinder", "cone"],
  cylinder: ["cone", "cuboid"],
  cone: ["cylinder", "sphere"],
};

export interface RainItem {
  id: string;
  art: RainArt;
  solid: RainSolid;
  name: string;
  tilt: number;
}

export interface Shower {
  target: RainSolid;
  sign: string;
  items: RainItem[];
}

/** Where the basket waited when the shower fell: a place 0..2, or -1 for the grass. */
export const GRASS = -1;

/** `right`, or the slip of the first shower that went wrong. */
export function judgeRain(showers: readonly Pick<Shower, "target" | "items">[], baskets: readonly number[]): string {
  for (const [w, shower] of showers.entries()) {
    const match = shower.items.findIndex((i) => i.solid === shower.target);
    const at = baskets[w] ?? GRASS;
    if (at === match) continue;
    if (at === GRASS) return "missed";
    return match < 0 ? "empty" : `not_${shower.target}`;
  }
  return "right";
}

/** A cube is also a cuboid, so a cube never falls while the sign says cuboid. */
const fits = (solid: RainSolid, target: RainSolid): boolean => solid === target || (target === "cuboid" && solid === "cube");

export function solidRain(rng: Rng, l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), 3);
  const count = tier === 1 ? 3 : 4;

  let targets: RainSolid[];
  if (tier === 3) {
    const a = pick(rng, RAIN_SOLIDS);
    const b = pick(rng, RAIN_SOLIDS.filter((s) => s !== a && !fits(s, a) && !fits(a, s)));
    targets = [a, b, a, b];
  } else {
    const t = pick(rng, tier === 1 ? RAIN_SOLIDS.filter((s) => s !== "cuboid") : RAIN_SOLIDS);
    targets = Array.from({ length: count }, () => t);
  }

  // Which showers have nothing to catch, and where the match hangs in the others (never the same place every time).
  const order = shuffle(rng, targets.map((_, i) => i));
  const empties = new Set(order.slice(0, tier === 1 ? 0 : tier === 2 ? ri(rng, 1, 2) : 1));
  const places = targets.map(() => ri(rng, 0, 2));
  const matched = places.map((_, i) => i).filter((i) => !empties.has(i));
  if (matched.every((i) => places[i] === places[matched[0]!])) {
    const last = matched.at(-1)!;
    places[last] = (places[last]! + ri(rng, 1, 2)) % 3;
  }

  const used = new Set<RainArt>();
  const showers: Shower[] = targets.map((target, w) => {
    const allowed = RAIN_SOLIDS.filter((s) => !fits(s, target));
    // The other sign's solid falls too, then a look-alike, then anything else: all different.
    const other = tier === 3 ? [targets[(w + 1) % 2]!] : [];
    const near = pick(rng, NEAR[target]);
    const wrong = [...new Set([...other, near, ...shuffle(rng, allowed.slice())])].filter((s) => allowed.includes(s));
    const solids = shuffle(rng, wrong.slice(0, empties.has(w) ? 3 : 2));
    if (!empties.has(w)) solids.splice(places[w]!, 0, target);
    const items: RainItem[] = solids.map((solid, i) => {
      const art = pick(rng, (RAIN_ARTS[solid] as readonly RainArt[]).filter((a) => !used.has(a)));
      used.add(art);
      return { id: `w${w}i${i}`, art, solid, name: `§rain.n.${art}`, tilt: tier === 1 ? 0 : pick(rng, [0, -25, 25, 90]) };
    });
    return { target, sign: `§rain.sign.${target}`, items };
  });

  const slips = [...(tier === 1 ? [] : ["missed", "empty"]), ...[...new Set(targets)].map((t) => `not_${t}`)];

  return {
    game: "solidrain",
    payload: {
      showers,
      picture: tier === 1,
      grass: tier !== 1,
      words: {
        sign: "§rain.sign",
        shower: "§rain.shower",
        place: "§rain.place",
        grassName: "§rain.grass",
        drop: "§rain.drop",
        basket: "§rain.basket",
        sky: "§rain.sky",
        caught: "§rain.caught",
        nothing: "§rain.nothing",
      },
    },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§rain.v.${id}` })),
    prompt: tier === 3 ? "solidrain.swap" : tier === 2 ? "solidrain.some" : "solidrain.one",
    vars: tier === 3 ? {} : { $s: `rain.a.${targets[0]!}` },
    title: "geo.solidrain",
    misconception: Object.fromEntries(slips.map((s) => [s, s])),
  };
}
