import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level, type Opt } from "./common.js";

// Shop Tag Fix-Up (link solids to everyday objects, Corner Cove): things on a shop shelf carry solid-name tags and some
// are wrong. The child finds them and puts the right name on. Tier 1: 3 things, 4 solids, little drawings on the names.
// Tier 2: 4 things, cuboids join. Tier 3: 5 things, all 6 solids, names only, cans and cones may be tipped over.

export type ShopSolid = "cube" | "cuboid" | "sphere" | "cylinder" | "cone" | "pyramid";

export const SHOP_THINGS = {
  sphere: ["ball", "orange", "marble"],
  cube: ["die", "gift", "block"],
  cuboid: ["cereal", "brick", "book"],
  cylinder: ["can", "drum", "candle"],
  cone: ["hat", "roadcone"],
  pyramid: ["tent", "stone"],
} as const;

export type ShopThing = (typeof SHOP_THINGS)[ShopSolid][number];

export const SHOP_TIERS: Record<number, { solids: ShopSolid[]; things: number; wrong: [number, number]; pictures: boolean }> = {
  1: { solids: ["sphere", "cube", "cylinder", "cone"], things: 3, wrong: [1, 2], pictures: true },
  2: { solids: ["sphere", "cube", "cylinder", "cone", "cuboid"], things: 4, wrong: [1, 3], pictures: true },
  3: { solids: ["sphere", "cube", "cylinder", "cone", "cuboid", "pyramid"], things: 5, wrong: [2, 3], pictures: false },
};

export interface ShopItem {
  thing: ShopThing;
  solid: ShopSolid;
  /** The name on the tag when the shop is found. */
  tag: ShopSolid;
  /** How far the drawing is tipped over, in degrees. */
  turn: number;
  name: string;
}

export type ShopVerdict = "right" | "missed" | "spoiled" | "still" | "squarer";

export const SHOP_VERDICTS: ShopVerdict[] = ["right", "missed", "spoiled", "still", "squarer"];

/** What is left to fix when the tags read `names` (same order as the items). */
export function judgeShelf(items: readonly Pick<ShopItem, "solid" | "tag">[], names: readonly ShopSolid[]): ShopVerdict {
  const bad = items.map((item, i) => ({ ...item, now: names[i] })).filter((item) => item.now !== item.solid);
  if (bad.length === 0) return "right";
  if (bad.some((item) => item.solid === "cube" && item.now === "cuboid")) return "squarer";
  if (bad.some((item) => item.tag === item.solid)) return "spoiled";
  if (bad.some((item) => item.now !== item.tag)) return "still";
  return "missed";
}

export function labelFix(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const rules = SHOP_TIERS[tier]!;
  const solids = shuffle(rng, rules.solids).slice(0, rules.things);
  const wrong = ri(rng, rules.wrong[0], rules.wrong[1]);
  const mixed = shuffle(rng, solids.map((_, i) => i)).slice(0, wrong);
  const items: ShopItem[] = solids.map((solid, i) => {
    const thing = pick<ShopThing>(rng, [...SHOP_THINGS[solid]]);
    // A cube is also a cuboid, so "cuboid" on a cube is never one of the mistakes to find.
    const others = rules.solids.filter((s) => s !== solid && !(solid === "cube" && s === "cuboid"));
    const tag = mixed.includes(i) ? pick(rng, others) : solid;
    const turn = tier < 3 ? 0 : solid === "cylinder" ? pick(rng, [0, 90]) : solid === "cone" ? pick(rng, [0, 90, 180]) : 0;
    return { thing, solid, tag, turn, name: `§lf.thing.${thing}` };
  });

  const misconception: Record<string, string> = {};
  const options: Opt[] = SHOP_VERDICTS.map((id) => {
    if (id !== "right") misconception[id] = id;
    return { id, label: `§lf.said.${id}` };
  });

  return {
    game: "labelfix",
    payload: {
      items,
      pictures: rules.pictures,
      solids: rules.solids,
      names: Object.fromEntries(rules.solids.map((s) => [s, `§lf.solid.${s}`])),
      words: { shelf: "§lf.shelf", choose: "§lf.choose", open: "§lf.open", changed: "§lf.changed" },
    },
    correctId: "right",
    options,
    prompt: "labelfix",
    vars: {},
    title: "geo.labelfix",
    misconception,
  };
}
