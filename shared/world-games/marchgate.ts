import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Rectangle Gate (K: rectangles and hexagons in any orientation): shapes march up one by one and the child sends each
// through the right gate or back. The gates carry only NAMES, so nothing can be matched by outline.
// Tier 1: four marchers, one gate, gentle turns, very different other shapes. Tier 2: five marchers, any turn, long and
// thin ones, near-misses. Tier 3: six marchers, both gates at once, thin and bent ones, a square, gaps and curves.

export type MarchKind =
  | "rect" | "square" | "hex" | "bentHex"
  | "triangle" | "circle" | "oval" | "trapezoid" | "slant" | "pentagon" | "seven" | "gapRect" | "gapHex" | "pill" | "arch";

export type MarchGate = "rect" | "hex";
export type MarchWay = MarchGate | "back";

export interface Marcher {
  id: string;
  kind: MarchKind;
  /** SVG path around the middle of a -50..50 box, whole numbers only. */
  d: string;
  angle: number;
  colour: number;
}

/** The gate a shape may pass, among the gates that are open; every other shape goes back. */
export function wayFor(kind: MarchKind, gates: readonly MarchGate[]): MarchWay {
  const family: MarchWay = kind === "rect" || kind === "square" ? "rect" : kind === "hex" || kind === "bentHex" ? "hex" : "back";
  return family !== "back" && gates.includes(family) ? family : "back";
}

type Point = [number, number];

const line = (points: Point[], closed = true): string =>
  `M${points.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).join(" L")}${closed ? " Z" : ""}`;

/** Centres the points on their box and sizes them to reach `radius` from the middle, so any turn stays in view. */
function fit(points: Point[], radius: number): Point[] {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const far = Math.max(...points.map(([x, y]) => Math.hypot(x - cx, y - cy)));
  return points.map(([x, y]) => [((x - cx) * radius) / far, ((y - cy) * radius) / far]);
}

const ring = (n: number, stretch: number): Point[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (2 * Math.PI * i) / n;
    return [Math.cos(a) * stretch, Math.sin(a)];
  });

const box = (long: number): Point[] => [[-long, -1], [long, -1], [long, 1], [-long, 1]];

/** A four-sided box with one long side broken in the middle. */
const brokenBox = (long: number): Point[] => [[long * 0.4, -1], [long, -1], [long, 1], [-long, 1], [-long, -1], [-long * 0.4, -1]];

export function outline(rng: Rng, kind: MarchKind, tier: number): string {
  const radius = ri(rng, 36, 44);
  // How long a shape is next to its height: thin ones arrive from tier 2, very thin ones in tier 3.
  const long = pick(rng, byTier(tier, [1.6, 2.4], [1.6, 2.6, 3.4], [1.7, 3.2, 4.6]));
  const poly = (points: Point[], closed = true): string => line(fit(points, radius), closed);
  switch (kind) {
    case "rect": return poly(box(long));
    case "square": return poly(box(1));
    case "gapRect": return poly(brokenBox(Math.max(2, Math.min(long, 2.6))), false);
    case "slant": {
      // Every corner leans 30 to 35 degrees away from square.
      const lean = 2 * Math.tan((ri(rng, 30, 35) * Math.PI) / 180);
      const half = Math.max(1.6, Math.min(long, 3));
      return poly([[-half + lean / 2, -1], [half + lean / 2, -1], [half - lean / 2, 1], [-half - lean / 2, 1]]);
    }
    case "trapezoid": {
      const base = pick(rng, [1.8, 2.4]);
      return poly([[-base * 0.4, -1], [base * 0.4, -1], [base, 1], [-base, 1]]);
    }
    case "hex": {
      const style = tier <= 1 ? "even" : pick(rng, ["even", "long", "lumpy"]);
      if (style === "lumpy") return poly([[-2, 0], [-1, -1.1], [0.9, -1], [2, -0.1], [0.8, 1], [-1.1, 0.9]]);
      return poly(ring(6, style === "long" ? 2 : 1));
    }
    case "bentHex": return poly([[-1, -1.2], [0.1, -1.2], [0.1, 0.1], [1.4, 0.1], [1.4, 1.2], [-1, 1.2]]);
    case "pentagon": return poly(tier >= 2 && rng() < 0.5 ? [[-1.8, -0.8], [0.6, -1], [1.9, 0], [0.6, 1], [-1.8, 0.8]] : ring(5, 1));
    case "seven": return poly(ring(7, tier >= 3 ? pick(rng, [1, 1.4]) : 1));
    case "gapHex": {
      const [a, b, ...rest] = ring(6, 1);
      const at = (t: number): Point => [a![0] + (b![0] - a![0]) * t, a![1] + (b![1] - a![1]) * t];
      // Break one side in the middle: start past the gap, go all the way round and stop short of it.
      const fitted = fit([at(0.75), b!, ...rest, a!, at(0.25)], radius);
      return line(fitted, false);
    }
    case "triangle": return poly(pick(rng, [ring(3, 1), [[-1.8, 0.8], [1.8, 0.8], [-0.6, -1]] as Point[]]));
    case "circle":
    case "oval": {
      const rx = radius;
      const ry = kind === "circle" ? radius : Math.round(radius * 0.55);
      return `M${-rx} 0 A${rx} ${ry} 0 1 0 ${rx} 0 A${rx} ${ry} 0 1 0 ${-rx} 0 Z`;
    }
    case "pill": {
      const r = Math.round(radius * 0.36);
      const x = radius - r;
      return `M${-x} ${-r} L${x} ${-r} A${r} ${r} 0 0 1 ${x} ${r} L${-x} ${r} A${r} ${r} 0 0 1 ${-x} ${-r} Z`;
    }
    case "arch": {
      // Three straight sides and one rounded top, like a door.
      const w = Math.round(radius * 0.55);
      const h = Math.round(radius * 0.4);
      return `M${-w} ${h} L${-w} ${-h} Q0 ${-h - w * 2} ${w} ${-h} L${w} ${h} Z`;
    }
  }
}

/** Turns: tier 1 stays near flat or upright, later tiers tip the shape well over. */
function turn(rng: Rng, tier: number): number {
  if (tier <= 1) return pick(rng, [0, 90]) + pick(rng, [-15, 0, 15]);
  return pick(rng, [0, 90]) + pick(rng, [-1, 1]) * ri(rng, 15, 45);
}

/** The shapes a gate set is offered besides its own: the other family's shape is one when only one gate is open. */
function others(tier: number, gates: readonly MarchGate[]): MarchKind[] {
  if (tier >= 3) return ["slant", "trapezoid", "pentagon", "seven", "gapRect", "gapHex", "pill", "arch"];
  const rect = gates[0] === "rect";
  if (tier === 2) return rect ? ["slant", "trapezoid", "pentagon", "triangle", "oval", "hex"] : ["pentagon", "seven", "circle", "oval", "rect", "trapezoid"];
  return rect ? ["circle", "triangle", "oval", "hex"] : ["circle", "triangle", "oval", "rect"];
}

/** The marching line: every gate has at least one shape to let in, and at least one shape goes back. */
function march(rng: Rng, tier: number, gates: readonly MarchGate[]): MarchKind[] {
  const size = byTier(tier, 4, 5, 6);
  const family = (gate: MarchGate): MarchKind[] => (gate === "rect" ? (tier >= 3 ? ["rect", "rect", "square"] : ["rect"]) : tier >= 3 ? ["hex", "hex", "bentHex"] : ["hex"]);
  const counts = gates.map(() => (gates.length > 1 ? ri(rng, 1, 2) : ri(rng, 1, size - 2)));
  const friends = gates.flatMap((gate, i) => Array.from({ length: counts[i]! }, () => pick(rng, family(gate))));
  const pool = shuffle(rng, others(tier, gates));
  return shuffle(rng, [...friends, ...pool.slice(0, size - friends.length)]);
}

const BACK_KINDS: MarchKind[] = ["triangle", "circle", "oval", "trapezoid", "slant", "pentagon", "seven", "gapRect", "gapHex", "pill", "arch"];

/** A mistake is named by what the shape really was: one that was let in wrongly, or one that was kept from its gate. */
export const slipFor = (kind: MarchKind, gates: readonly MarchGate[]): string => (wayFor(kind, gates) === "back" ? `let_${kind}` : `lost_${kind}`);

export function marchGate(rng: Rng, l: Level): Ask {
  const gates: MarchGate[] = l.tier >= 3 ? ["rect", "hex"] : [pick(rng, ["rect", "hex"] as const)];
  const kinds = march(rng, l.tier, gates);
  const marchers: Marcher[] =kinds.map((kind, i) => ({ id: `m${i + 1}`, kind, d: outline(rng, kind, l.tier), angle: turn(rng, l.tier), colour: ri(rng, 0, 4) }));

  const correctId = kinds.map((k) => wayFor(k, gates)).join(".");
  // A wrong swipe ends the turn, so a slip is "what that shape really was".
  const slips = [...new Set(kinds.map((k) => slipFor(k, gates)))];
  const options = [
    { id: correctId, label: kinds.map((k) => `§mg.way.${wayFor(k, gates)}`).join(", ") },
    ...slips.map((id) => ({ id, label: `§reason.${id}` })),
  ];
  const words = Object.fromEntries(
    [
      "how", "how2", "shape", "left", "gate.rect", "gate.hex", "back", "hear", "lang", "through", "line",
      ...(["rect", "square", "hex", "bentHex", ...BACK_KINDS] as MarchKind[]).map((k) => `d.${k}`),
    ].map((k) => [k, `§mg.${k}`]),
  );
  const prompt = gates.length > 1 ? "marchgate.both" : `marchgate.${gates[0]!}`;

  return {
    game: "marchgate",
    payload: { marchers, gates, words },
    correctId,
    options,
    prompt,
    vars: {},
    title: "geo.marchgate",
    misconception: Object.fromEntries(slips.map((id) => [id, id])),
  };
}
