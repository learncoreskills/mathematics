import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Feed the Shape Gobbler (naming circle, triangle, square): the Gobbler asks for shapes by NAME, and the child drags
// them from a pile into its mouth. No picture of the order is shown, so the name is the only clue.
// Tier 1: one shape, upright. Tier 2: two different shapes, turned, in more sizes and forms, with ovals and
// rectangles in the pile. Tier 3: three shapes (with repeats) among ovals, rectangles and slanted diamonds.

export const BASIC_SHAPES = ["circle", "triangle", "square"] as const;
export type GobblerKind = (typeof BASIC_SHAPES)[number] | "oval" | "rectangle" | "rhombus";

export interface GobblerPiece {
  id: string;
  kind: GobblerKind;
  /** Corners around the centre, in a -50..50 box; empty for round shapes. */
  points: [number, number][];
  /** Half width and half height of a round shape (0 for the others). */
  rx: number;
  ry: number;
  /** Degrees the drawing is turned. */
  angle: number;
  scale: number;
  /** Index into the screen's colours. Never tied to the kind. */
  colour: number;
}

const EVEN_TRIANGLE: [number, number][] = [[0, -44], [38, 22], [-38, 22]];
const TRIANGLES: [number, number][][] = [
  EVEN_TRIANGLE,
  [[-28, -32], [-28, 28], [36, 28]], // one square corner
  [[0, -46], [19, 36], [-19, 36]], // tall and thin
  [[-44, 14], [44, 14], [-20, -20]], // one wide corner
];

export function geometry(rng: Rng, kind: GobblerKind, tier: number): Pick<GobblerPiece, "points" | "rx" | "ry" | "angle"> {
  const turn = tier <= 1 ? 0 : ri(rng, 0, 23) * 15;
  const poly = (points: [number, number][]) => ({ points, rx: 0, ry: 0, angle: turn });
  switch (kind) {
    case "circle": return { points: [], rx: 38, ry: 38, angle: 0 };
    case "oval": return { points: [], rx: 46, ry: 26, angle: turn };
    case "triangle": return poly(tier <= 1 ? EVEN_TRIANGLE : pick(rng, TRIANGLES));
    case "square": return poly([[-31, -31], [31, -31], [31, 31], [-31, 31]]);
    case "rectangle": return poly([[-43, -20], [43, -20], [43, 20], [-43, 20]]);
    case "rhombus": return poly([[0, -46], [24, 0], [0, 46], [-24, 0]]);
  }
}

/** The answer string of a meal: the shapes' kinds, in a fixed order (the feeding order does not matter). */
export const mealId = (kinds: readonly string[]): string => [...kinds].sort().join("+");

/** What the Gobbler asks for. */
function orderFor(rng: Rng, tier: number): GobblerKind[] {
  const [a, b, c] = shuffle(rng, BASIC_SHAPES) as [GobblerKind, GobblerKind, GobblerKind];
  if (tier <= 1) return [a];
  if (tier === 2) return [a, b];
  return ri(rng, 0, 2) === 0 ? [a, b, c] : [a, a, b];
}

/** The `q.gobbler.*` prompt that says this order, and its words. */
function say(order: GobblerKind[]): { prompt: string; vars: Ask["vars"] } {
  const [a, b, c] = order.map((k) => `gob.n.${k}`) as [string, string?, string?];
  if (order.length === 1) return { prompt: "gobbler.one", vars: { $a: a } };
  if (order.length === 2) return { prompt: "gobbler.two", vars: { $a: a, $b: b! } };
  if (order[0] === order[1]) return { prompt: "gobbler.double", vars: { $a: a, $b: c! } };
  return { prompt: "gobbler.three", vars: { $a: a, $b: b!, $c: c! } };
}

export function gobblerMeal(rng: Rng, l: Level): Ask {
  const order = orderFor(rng, l.tier);
  // Two of every basic shape, so no count in the pile gives the order away.
  const decoys: GobblerKind[] = byTier<GobblerKind[]>(l.tier, [], ["oval", "rectangle"], ["oval", "rectangle", "rhombus"]);
  const kinds = shuffle(rng, [...BASIC_SHAPES, ...BASIC_SHAPES, ...decoys] as GobblerKind[]);
  const pieces: GobblerPiece[] = kinds.map((kind, i) => ({
    id: `p${i + 1}`,
    kind,
    ...geometry(rng, kind, l.tier),
    scale: l.tier <= 1 ? pick(rng, [0.9, 1]) : pick(rng, [0.6, 0.8, 1]),
    colour: ri(rng, 0, 4),
  }));

  const correctId = mealId(order);
  const name = (k: string): string => `§gob.n.${k}`;
  const options = [{ id: correctId, label: order.map(name).join(" + ") }];
  const misconception: Record<string, string> = {};
  // A shape that is not wanted is spat out at once, so a wrong answer is that one shape.
  for (const kind of [...BASIC_SHAPES, ...decoys]) {
    if (kind === correctId) continue;
    options.push({ id: kind, label: name(kind) });
    misconception[kind] = kind;
  }

  return {
    game: "gobbler",
    payload: {
      pieces,
      order,
      words: {
        pile: "§gob.pile",
        mouth: "§gob.mouth",
        tummy: "§gob.tummy",
        hear: "§gob.hear",
        how: "§gob.how",
        lang: "§gob.lang",
        circle: "§gob.d.circle",
        triangle: "§gob.d.triangle",
        square: "§gob.d.square",
        oval: "§gob.d.oval",
        rectangle: "§gob.d.rectangle",
        rhombus: "§gob.d.rhombus",
      },
    },
    correctId,
    options,
    ...say(order),
    title: "geo.gobbler",
    misconception,
  };
}
