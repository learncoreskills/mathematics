import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level, type Opt } from "./common.js";

// Tide Treasures (name 2D and 3D shapes, Corner Cove): flat shapes and solids float in. For each one the child first
// says Flat or Solid, then picks its name from that group. Tier 1: one flat and one solid, upright, four names a
// group. Tier 2: three shapes, turned, all six names a group. Tier 3: four shapes with a flat and solid look-alike
// pair (circle and sphere, square and cube...) and a pentagon or hexagon.

export const FLAT_NAMES = ["circle", "triangle", "square", "rectangle", "pentagon", "hexagon"] as const;
export const SOLID_NAMES = ["sphere", "cube", "cuboid", "cylinder", "cone", "pyramid"] as const;
export type ShapeGroup = "flat" | "solid";

/** A flat shape and a solid a child can mix up. */
export const LOOK_ALIKES: [string, string][] = [
  ["circle", "sphere"],
  ["circle", "cylinder"],
  ["square", "cube"],
  ["square", "pyramid"],
  ["rectangle", "cuboid"],
  ["rectangle", "cylinder"],
  ["triangle", "cone"],
  ["triangle", "pyramid"],
];

export interface CartShape {
  group: ShapeGroup;
  shape: string;
  /** Degrees the picture is turned. */
  turn: number;
  /** A number from 0 to 2 that changes the proportions of a triangle or rectangle. */
  form: number;
  /** Which of the four paints is used; flat shapes and solids share them. */
  paint: number;
}

const COMMON_FLAT = FLAT_NAMES.slice(0, 4);
const COMMON_SOLID = ["sphere", "cube", "cylinder", "cone"];

/** The names a tier offers in each group. */
export const namesFor = (tier: number): Record<ShapeGroup, readonly string[]> =>
  tier <= 1 ? { flat: COMMON_FLAT, solid: COMMON_SOLID } : { flat: FLAT_NAMES, solid: SOLID_NAMES };

function choose(rng: Rng, tier: number): [ShapeGroup, string][] {
  const names = namesFor(tier);
  if (tier <= 1) return [["flat", pick(rng, names.flat)], ["solid", pick(rng, names.solid)]];
  if (tier === 2) {
    const flats = shuffle(rng, [...names.flat]);
    const solids = shuffle(rng, [...names.solid]);
    const third: [ShapeGroup, string] = rng() < 0.5 ? ["flat", flats[1]!] : ["solid", solids[1]!];
    return [["flat", flats[0]!], ["solid", solids[0]!], third];
  }
  const [flat, solid] = pick(rng, LOOK_ALIKES);
  return [
    ["flat", flat],
    ["solid", solid],
    ["flat", pick(rng, ["pentagon", "hexagon"])],
    ["solid", pick(rng, SOLID_NAMES.filter((s) => s !== solid))],
  ];
}

const answerOf = (parts: string[]): string => parts.join(",");
const tokenOf = (part: string): string => {
  const [group, name] = part.split(".") as [ShapeGroup, string];
  if (name === "pyramid") return "§cart.pyramid";
  return group === "flat" ? `§ge.n.${name}` : `§ge.sol.${name}`;
};

/** Why `said` is not the name of `is` (both written `group.name`). */
function slip(is: string, said: string): string {
  const [group, name] = is.split(".");
  const [saidGroup, saidName] = said.split(".");
  if (group !== saidGroup) return group === "flat" ? "is-flat" : "is-solid";
  if (group === "solid") return "solid-name";
  if (name === "circle" || saidName === "circle") return "round";
  const fourSides = ["square", "rectangle"];
  return fourSides.includes(name!) && fourSides.includes(saidName!) ? "four-sides" : "count-sides";
}

export function shapeCart(rng: Rng, l: Level): Ask {
  const names = namesFor(l.tier);
  const chosen = shuffle(rng, choose(rng, l.tier));
  const firstPaint = ri(rng, 0, 3);
  const shapes: CartShape[] = chosen.map(([group, shape], i) => ({
    group,
    shape,
    turn: l.tier <= 1 ? 0 : group === "flat" ? ri(rng, 1, 23) * 15 : pick(rng, [-90, -35, 35, 90, 180]),
    form: l.tier <= 1 ? 0 : ri(rng, 0, 2),
    paint: (firstPaint + i) % 4,
  }));
  const right = shapes.map((s) => `${s.group}.${s.shape}`);
  const all = (["flat", "solid"] as const).flatMap((g) => names[g].map((n) => `${g}.${n}`));
  const label = (parts: string[]): string => parts.map(tokenOf).join(" + ");
  const correctId = answerOf(right);
  const options: Opt[] = [{ id: correctId, label: label(right) }];
  const misconception: Record<string, string> = {};
  // Every answer with one shape named wrongly.
  right.forEach((is, at) => {
    for (const said of all) {
      if (said === is) continue;
      const parts = right.map((p, i) => (i === at ? said : p));
      const id = answerOf(parts);
      options.push({ id, label: label(parts) });
      misconception[id] = slip(is, said);
    }
  });
  const offer = (g: ShapeGroup): { id: string; word: string }[] => names[g].map((n) => ({ id: n, word: tokenOf(`${g}.${n}`) }));
  return {
    game: "shapecart",
    payload: {
      shapes,
      names: { flat: offer("flat"), solid: offer("solid") },
      words: {
        flat: "§cart.flat",
        solid: "§cart.solid",
        kinds: "§cart.kinds",
        names: "§cart.names",
        shape: "§cart.shape",
        row: "§cart.row",
      },
    },
    correctId,
    options,
    prompt: "shapecart",
    vars: { n: byTier(l.tier, 2, 3, 4) },
    title: "geo.shapecart",
    misconception,
  };
}
