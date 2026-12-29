import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level, type Opt } from "./common.js";

// Spell the shape (name 2D shapes, Corner Cove): a shape is shown and the child taps tiles in order to spell its
// name. The tiles always hold what is needed to spell a look-alike name too, so the tiles alone never say which shape
// it is. Tier 1: upright shapes, name parts, one box per part. Tier 2: turned shapes, letters, one box per letter.
// Tier 3: lopsided or tilted shapes, more spare letters, no boxes (the child decides when the name is finished).

export const SPELL_SHAPES = ["circle", "triangle", "square", "rectangle", "pentagon", "hexagon"] as const;
export type SpellShapeId = (typeof SPELL_SHAPES)[number];
type Lang = "en" | "fr";

/** Each name cut into the parts a child can clap; joined, the parts are the name. */
export const NAME_PARTS: Record<Lang, Record<SpellShapeId, string[]>> = {
  en: {
    circle: ["cir", "cle"],
    triangle: ["tri", "an", "gle"],
    square: ["squ", "are"],
    rectangle: ["rec", "tan", "gle"],
    pentagon: ["pen", "ta", "gon"],
    hexagon: ["hex", "a", "gon"],
  },
  fr: {
    circle: ["cer", "cle"],
    triangle: ["tri", "an", "gle"],
    square: ["car", "ré"],
    rectangle: ["rec", "tan", "gle"],
    pentagon: ["pen", "ta", "gone"],
    hexagon: ["hex", "a", "gone"],
  },
};

export const spellName = (lang: Lang, shape: SpellShapeId): string => NAME_PARTS[lang][shape].join("");

/** The look-alike names of each shape; the first has as many parts as the shape's own name. */
const RIVALS: Record<SpellShapeId, SpellShapeId[]> = {
  circle: ["square", "hexagon"],
  square: ["circle", "rectangle"],
  triangle: ["rectangle", "pentagon"],
  rectangle: ["triangle", "square"],
  pentagon: ["hexagon", "square"],
  hexagon: ["pentagon", "square"],
};

/** The pieces of `wanted` that `have` does not already hold (a repeated letter counts each time). */
function missing(have: string[], wanted: string[]): string[] {
  const left = [...have];
  return wanted.filter((piece) => {
    const at = left.indexOf(piece);
    if (at < 0) return true;
    left.splice(at, 1);
    return false;
  });
}

/** The tiles of one language: the name's pieces plus those of its rivals, never laid out already in order. */
function rack(rng: Rng, lang: Lang, shape: SpellShapeId, tier: number): { tiles: string[]; boxes: number } {
  const cut = (s: SpellShapeId): string[] => (tier <= 1 ? NAME_PARTS[lang][s] : [...spellName(lang, s)]);
  const own = cut(shape);
  const tiles = [...own];
  for (const rival of RIVALS[shape].slice(0, byTier(tier, 1, 1, 2))) tiles.push(...missing(tiles, cut(rival)));
  let mixed = shuffle(rng, tiles);
  // The name must not be readable from the first tiles of the rack.
  if (mixed.slice(0, own.length).join("") === own.join("")) mixed = [...mixed.slice(1), mixed[0]!];
  return { tiles: mixed, boxes: byTier(tier, own.length, own.length, 0) };
}

type Point = [number, number];

const polar = (radius: number, degrees: number): Point => [radius * Math.cos((degrees * Math.PI) / 180), radius * Math.sin((degrees * Math.PI) / 180)];

/** The largest inside angle of a polygon, in degrees: near 180 a corner is too flat to be counted. */
export function widestAngle(points: Point[]): number {
  return Math.max(
    ...points.map(([x, y], i) => {
      const [px, py] = points[(i + points.length - 1) % points.length]!;
      const [nx, ny] = points[(i + 1) % points.length]!;
      const cos = ((px - x) * (nx - x) + (py - y) * (ny - y)) / (Math.hypot(px - x, py - y) * Math.hypot(nx - x, ny - y));
      return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
    }),
  );
}

const regular = (sides: number, radius: number, start: number): Point[] => Array.from({ length: sides }, (_, i) => polar(radius, start + (i * 360) / sides));

/** A lopsided polygon whose corners stay clear; falls back to a turned regular one. */
function lopsided(rng: Rng, sides: number): Point[] {
  for (let tries = 0; tries < 20; tries++) {
    const start = ri(rng, 0, 359);
    const points = Array.from({ length: sides }, (_, i) => polar(ri(rng, 58, 92), start + (i * 360) / sides + ri(rng, -14, 14)));
    if (widestAngle(points) <= 150) return points;
  }
  return regular(sides, 85, ri(rng, 0, 359));
}

/** The corners of the drawn shape around (0, 0); empty for a circle. */
function corners(rng: Rng, shape: SpellShapeId, tier: number): Point[] {
  if (shape === "circle") return [];
  if (shape === "square" || shape === "rectangle") {
    const w = shape === "square" ? 60 : 85;
    const h = shape === "square" ? 60 : ri(rng, 25, 42);
    const turn = tier <= 1 ? 0 : tier === 2 ? pick(rng, [20, 45, 70, 135]) : ri(rng, 15, 165);
    return ([[-w, -h], [w, -h], [w, h], [-w, h]] as Point[]).map(([x, y]) => polar(Math.hypot(x, y), (Math.atan2(y, x) * 180) / Math.PI + turn));
  }
  const sides = shape === "triangle" ? 3 : shape === "pentagon" ? 5 : 6;
  // Upright: one flat side at the bottom.
  const upright = 90 + 180 / sides;
  if (tier <= 1) return regular(sides, 85, upright);
  if (tier === 2) return regular(sides, 85, upright + pick(rng, [0.25, 0.5, 0.75]) * (360 / sides));
  return lopsided(rng, sides);
}

export function spellShape(rng: Rng, l: Level): Ask {
  const shape = pick(rng, SPELL_SHAPES);
  const en = rack(rng, "en", shape, l.tier);
  const fr = rack(rng, "fr", shape, l.tier);
  const points = corners(rng, shape, l.tier).map(([x, y]) => `${Math.round(x) + 100},${Math.round(y) + 100}`);
  const options: Opt[] = [...SPELL_SHAPES.map((s) => ({ id: s as string, label: `§ge.n.${s}` })), { id: "spelling", label: "§spell.other" }];
  const misconception: Record<string, string> = { spelling: "spelling" };
  for (const other of SPELL_SHAPES) {
    if (other === shape) continue;
    misconception[other] =
      shape === "circle" ? "round" : other === "circle" ? "has-corners" : shape === "square" && other === "rectangle" ? "equal-sides" : shape === "rectangle" && other === "square" ? "long-sides" : "count-sides";
  }
  return {
    game: "spellshape",
    payload: {
      points: points.join(" "),
      lang: "§spell.lang",
      tiles: { en: en.tiles, fr: fr.tiles },
      boxes: { en: en.boxes, fr: fr.boxes },
      names: SPELL_SHAPES.map((s) => ({ id: s, word: `§spell.w.${s}` })),
      words: { shape: "§spell.shape", tile: "§spell.tile", tiles: "§spell.tiles", sign: "§spell.sign", empty: "§spell.empty" },
    },
    correctId: shape,
    options,
    prompt: l.tier <= 1 ? "spellShape.parts" : "spellShape.letters",
    vars: {},
    misconception,
  };
}
