import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Shape Hunt in Town: a street full of things and a shape card. The child taps every thing that has the card's shape.
// Tier 1: six flat things, upright. Tier 2: nine things, turned, with long rectangles beside squares and ovals beside circles.
// Tier 3: nine things, solids (sphere, cube, cylinder, cone, cuboid) with paper-thin flat things of the same outline.

export type FlatShape = "circle" | "square" | "triangle" | "rectangle";
export type SolidShape = "sphere" | "cube" | "cylinder" | "cone" | "cuboid";
export type HuntShape = FlatShape | SolidShape | "oval";

export const FLAT_SHAPES: readonly FlatShape[] = ["circle", "square", "triangle", "rectangle"];
export const SOLID_SHAPES: readonly SolidShape[] = ["sphere", "cube", "cylinder", "cone", "cuboid"];

/** The outline of each flat thing and the size of each box, in a 100 x 100 drawing. The screen draws from these numbers. */
export const CIRCLES = { wheel: 37, clock: 37, plate: 37, lifebuoy: 37, button: 35, roundsign: 37 } as const;
export const OVALS = { mirror: [25, 40], tray: [40, 25] } as const;
export const RECTS = {
  window: [58, 58],
  note: [58, 58],
  tile: [58, 58],
  frame: [58, 58],
  cracker: [58, 58],
  door: [34, 70],
  flag: [70, 38],
  ticket: [74, 36],
  shopsign: [76, 34],
  rug: [42, 76],
} as const;
export const TRIANGLES = {
  roof: [[8, 72], [92, 72], [50, 28]],
  tent: [[18, 82], [82, 82], [50, 16]],
  trisign: [[50, 15], [88, 81], [12, 81]],
  sail: [[30, 12], [30, 78], [82, 78]],
  pennant: [[14, 26], [90, 50], [14, 74]],
  sandwich: [[20, 20], [20, 80], [80, 80]],
} as const;
/** Width, height and depth of the box-shaped solids. */
export const BOXES = {
  dice: [46, 46, 46],
  block: [46, 46, 46],
  icecube: [46, 46, 46],
  present: [46, 46, 46],
  brick: [66, 28, 28],
  cereal: [36, 68, 18],
  book: [54, 70, 14],
  shoebox: [68, 32, 36],
} as const;

export type FlatArtName = keyof typeof CIRCLES | keyof typeof OVALS | keyof typeof RECTS | keyof typeof TRIANGLES;
export type SolidArtName =
  | "ball" | "orange" | "marble" | "snowball"
  | "dice" | "block" | "icecube" | "present"
  | "can" | "drum" | "log" | "candle"
  | "partyhat" | "trafficcone" | "icecream" | "turret"
  | "brick" | "cereal" | "book" | "shoebox";

export const ARTS: Record<HuntShape, readonly (FlatArtName | SolidArtName)[]> = {
  circle: ["wheel", "clock", "plate", "lifebuoy", "button", "roundsign"],
  square: ["window", "note", "tile", "frame", "cracker"],
  triangle: ["roof", "tent", "trisign", "sail", "pennant", "sandwich"],
  rectangle: ["door", "flag", "ticket", "shopsign", "rug"],
  oval: ["mirror", "tray"],
  sphere: ["ball", "orange", "marble", "snowball"],
  cube: ["dice", "block", "icecube", "present"],
  cylinder: ["can", "drum", "log", "candle"],
  cone: ["partyhat", "trafficcone", "icecream", "turret"],
  cuboid: ["brick", "cereal", "book", "shoebox"],
};

/** Loose things that may lie turned; doors, windows and roofs stay upright. */
const TURNABLE = new Set<string>(["wheel", "plate", "button", "note", "tile", "frame", "cracker", "ticket", "rug", "pennant", "sandwich", "tray", "mirror"]);

/** The paper-thin thing with the same outline as each solid. */
export const FLAT_TWIN: Record<SolidShape, FlatArtName> = { sphere: "button", cube: "note", cylinder: "ticket", cone: "pennant", cuboid: "ticket" };

export interface HuntItem {
  id: string;
  art: FlatArtName | SolidArtName;
  shape: HuntShape;
  /** The everyday name of the thing. */
  name: string;
  angle: number;
  colour: number;
}

export type HuntWord = "card" | "done" | "stage" | "miss";

const shapeOf = (art: string): HuntShape => (Object.keys(ARTS) as HuntShape[]).find((s) => (ARTS[s] as readonly string[]).includes(art))!;

/** `right`, or the slip: a flat thing taken for a solid, another shape tapped, or some left behind. */
export function judgeHunt(items: readonly Pick<HuntItem, "id" | "shape">[], target: FlatShape | SolidShape, tapped: readonly string[]): string {
  const wrong = items.filter((i) => tapped.includes(i.id) && i.shape !== target);
  if (wrong.length > 0) {
    const solidHunt = (SOLID_SHAPES as readonly string[]).includes(target);
    if (solidHunt && wrong.some((i) => (FLAT_SHAPES as readonly string[]).includes(i.shape))) return "flat_for_solid";
    return `not_${target}`;
  }
  return items.some((i) => i.shape === target && !tapped.includes(i.id)) ? "missed" : "right";
}

const take = <T>(rng: Rng, list: readonly T[], n: number): T[] => shuffle(rng, list.slice()).slice(0, n);

function flatRound(rng: Rng, tier: number, target: FlatShape): (FlatArtName | SolidArtName)[] {
  const total = tier === 1 ? 6 : 9;
  // Always more than one to find, and never a fixed number, so the whole street has to be checked.
  const wanted = tier === 1 ? ri(rng, 2, 3) : ri(rng, 2, 4);
  const chosen = take(rng, ARTS[target], wanted);
  // A square is also a rectangle, so a rectangle hunt shows no squares.
  const others = FLAT_SHAPES.filter((s) => s !== target && !(target === "rectangle" && s === "square"));
  // Tier 2 near misses: long rectangles when hunting squares, ovals when hunting circles.
  if (tier === 2 && target === "square") chosen.push(...take(rng, ARTS.rectangle, 2));
  if (tier === 2 && target === "circle") chosen.push(pick(rng, ARTS.oval));
  const rest = others.flatMap((s) => ARTS[s]).filter((a) => !chosen.includes(a));
  return chosen.concat(take(rng, rest, total - chosen.length));
}

function solidRound(rng: Rng, target: SolidShape): (FlatArtName | SolidArtName)[] {
  const chosen: (FlatArtName | SolidArtName)[] = take(rng, ARTS[target], ri(rng, 2, 4));
  const twin = FLAT_TWIN[target];
  const second = pick(rng, Object.values(FLAT_TWIN).filter((a) => a !== twin));
  chosen.push(twin, second);
  // A cube is also a cuboid, so a cuboid hunt shows no cubes. A cube hunt always shows long boxes.
  const others = SOLID_SHAPES.filter((s) => s !== target && !(target === "cuboid" && s === "cube"));
  if (target === "cube") chosen.push(...take(rng, ARTS.cuboid, 2));
  const rest = others.flatMap((s) => ARTS[s]).filter((a) => !chosen.includes(a));
  return chosen.concat(take(rng, rest, 9 - chosen.length));
}

export function streetHunt(rng: Rng, l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), 3);
  const target: FlatShape | SolidShape = tier === 3 ? pick(rng, SOLID_SHAPES) : pick(rng, FLAT_SHAPES);
  const arts = tier === 3 ? solidRound(rng, target as SolidShape) : flatRound(rng, tier, target as FlatShape);
  const items: HuntItem[] = shuffle(rng, arts).map((art, i) => ({
    id: `i${i + 1}`,
    art,
    shape: shapeOf(art),
    name: `§sh.n.${art}`,
    angle: tier === 2 && TURNABLE.has(art) ? pick(rng, [-45, -30, -20, 20, 30, 45]) : 0,
    colour: ri(rng, 0, 4),
  }));
  const slips = ["missed", `not_${target}`, ...(tier === 3 ? ["flat_for_solid"] : [])];
  const words: Record<HuntWord, string> = { card: `§sh.${target}`, done: "§sh.done", stage: "§sh.stage", miss: "§sh.miss" };

  return {
    game: "streethunt",
    payload: { items, target, words },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§sh.v.${id}` })),
    prompt: `streethunt.${target}`,
    vars: {},
    title: "geo.streethunt",
    misconception: Object.fromEntries(slips.map((s) => [s, s])),
  };
}
