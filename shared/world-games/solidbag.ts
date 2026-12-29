import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, type Ask, type Level, type Opt } from "./common.js";

// Feel the Mystery Bag (name 3D solids, Corner Cove): a solid hides in a dark bag and the hand feels five spots on it
// (flat faces, curved parts, points). Tier 1: name it, with little drawings on the names, and the clues stay. Tier 2:
// names only, and only the spot under the hand is felt. Tier 3: a name is given and the child finds it among 3 bags.

export const SOLIDS = ["cube", "cuboid", "sphere", "cylinder", "cone", "pyramid"] as const;
export type Solid = (typeof SOLIDS)[number];

export const FEELS = ["square", "rect", "circle", "triangle", "curve", "point"] as const;
export type Feel = (typeof FEELS)[number];

/** What the hand meets on each solid. Always five spots, so the number of spots tells nothing. */
export const SOLID_FEELS: Record<Solid, Feel[]> = {
  cube: ["square", "square", "square", "point", "point"],
  cuboid: ["rect", "rect", "rect", "point", "point"],
  sphere: ["curve", "curve", "curve", "curve", "curve"],
  cylinder: ["circle", "circle", "curve", "curve", "curve"],
  cone: ["circle", "point", "curve", "curve", "curve"],
  pyramid: ["square", "triangle", "triangle", "point", "point"],
};

/** The solids that share a clue with each one: the other bags of tier 3 come from here. */
export const NEAR: Record<Solid, Solid[]> = {
  cube: ["cuboid", "pyramid"],
  cuboid: ["cube", "pyramid"],
  sphere: ["cylinder", "cone"],
  cylinder: ["cone", "sphere"],
  cone: ["cylinder", "pyramid", "sphere"],
  pyramid: ["cube", "cone", "cuboid"],
};

export interface Bag {
  solid: Solid;
  feels: Feel[];
}

export function solidBag(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const target = pick(rng, [...SOLIDS]);
  const hidden: Solid[] = tier === 3 ? shuffle(rng, [target, ...shuffle(rng, NEAR[target]).slice(0, 2)]) : [target];
  const bags: Bag[] = hidden.map((solid) => ({ solid, feels: shuffle(rng, SOLID_FEELS[solid]) }));

  const misconception: Record<string, string> = {};
  const options: Opt[] = SOLIDS.map((id) => {
    if (id !== target) misconception[id] = id;
    return { id, label: `§bag.name.${id}` };
  });

  return {
    game: "solidbag",
    payload: {
      bags,
      pictures: tier === 1,
      keep: tier !== 2,
      names: Object.fromEntries(SOLIDS.map((s) => [s, `§bag.name.${s}`])),
      feelNames: Object.fromEntries(FEELS.map((f) => [f, `§bag.feel.${f}`])),
      words: {
        inside: "§bag.inside",
        spot: "§bag.spot",
        bag: "§bag.bag",
        bags: "§bag.bags",
        choose: "§bag.choose",
        take: "§bag.take",
      },
    },
    correctId: target,
    options,
    prompt: tier === 3 ? `solidbag.find.${target}` : "solidbag.name",
    vars: {},
    title: "geo.solidbag",
    misconception,
  };
}
