import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";
import { ARTS, BOXES, CIRCLES, OVALS, RECTS, TRIANGLES, type FlatArtName, type HuntShape, type SolidArtName } from "./streethunt.js";

// Trace and Name: one everyday thing. The child traces around it, then picks the name of its shape.
// Tier 1: flat things, upright, four flat shapes. Tier 2: turned things, long against square, oval against round.
// Tier 3: solid things, named as solids; the traced line is only their edge.

export type TraceArt = FlatArtName | SolidArtName;
export type TracePoint = [number, number];
export type TraceWord = "stage" | "pencil" | "pick";

export interface TraceCard {
  id: HuntShape;
  label: string;
}

const TIER1: Partial<Record<HuntShape, readonly TraceArt[]>> = {
  circle: ARTS.circle,
  square: ARTS.square,
  triangle: ARTS.triangle,
  rectangle: ARTS.rectangle,
};
/** Loose things, which may lie any way round. The same things appear square or long, round or oval. */
const TIER2: Partial<Record<HuntShape, readonly TraceArt[]>> = {
  circle: ARTS.circle,
  oval: [...ARTS.oval, "plate", "button", "clock", "roundsign"],
  square: ["note", "tile", "frame", "cracker"],
  triangle: ["pennant", "sandwich", "trisign"],
  rectangle: ["note", "tile", "frame", "cracker"],
};
const TIER3: Partial<Record<HuntShape, readonly TraceArt[]>> = {
  sphere: ARTS.sphere,
  cube: ARTS.cube,
  cylinder: ARTS.cylinder,
  cone: ARTS.cone,
  cuboid: ARTS.cuboid,
};

/** A square is also a rectangle and a cube is also a cuboid: that second true name is never put beside them. */
const alsoTrue = (shape: HuntShape): HuntShape | undefined => (shape === "square" ? "rectangle" : shape === "cube" ? "cuboid" : undefined);

const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number): TracePoint[] => {
  const steps = Math.max(8, Math.round(Math.abs(to - from) / 4));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });
};

const polygon = (points: readonly (readonly [number, number])[]): TracePoint[][] =>
  points.map((p, i) => {
    const q = points[(i + 1) % points.length]!;
    return [
      [p[0], p[1]],
      [q[0], q[1]],
    ];
  });

const tube = (rx: number, top: number, bottom: number): TracePoint[][] => [
  arc(50, top, rx, 9, 180, 360),
  [[50 + rx, top], [50 + rx, bottom]],
  arc(50, bottom, rx, 9, 0, 180),
  [[50 - rx, bottom], [50 - rx, top]],
];

const cone = (rx: number, top: number, base: number): TracePoint[][] => [
  [[50, top], [50 + rx, base]],
  arc(50, base, rx, 9, 0, 180),
  [[50 - rx, base], [50, top]],
];

/** The edges around a thing, in the 100 x 100 drawing the screen uses. */
function edges(art: TraceArt): TracePoint[][] {
  if (art in CIRCLES) {
    const r = CIRCLES[art as keyof typeof CIRCLES];
    return [arc(50, 50, r, r, -90, 270)];
  }
  if (art in OVALS) {
    const [rx, ry] = OVALS[art as keyof typeof OVALS];
    return [arc(50, 50, rx, ry, -90, 270)];
  }
  if (art in RECTS) {
    const [w, h] = RECTS[art as keyof typeof RECTS];
    const x = 50 - w / 2;
    const y = 50 - h / 2;
    return polygon([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
  }
  if (art in TRIANGLES) return polygon(TRIANGLES[art as keyof typeof TRIANGLES]);
  if (art in BOXES) {
    const [w, h, d] = BOXES[art as keyof typeof BOXES];
    const dx = d * 0.4;
    const dy = d * 0.35;
    const x = 50 - (w + dx) / 2;
    const y = 50 - (h - dy) / 2;
    return polygon([[x, y], [x + dx, y - dy], [x + w + dx, y - dy], [x + w + dx, y + h - dy], [x + w, y + h], [x, y + h]]);
  }
  switch (art) {
    case "ball":
      return [arc(50, 50, 36, 36, -90, 270)];
    case "orange":
      return [arc(50, 50, 32, 32, -90, 270)];
    case "marble":
      return [arc(50, 50, 22, 22, -90, 270)];
    case "snowball":
      return [arc(50, 50, 30, 30, -90, 270)];
    case "can":
      return tube(24, 24, 74);
    case "drum":
      return tube(34, 36, 68);
    case "candle":
      return tube(15, 36, 82);
    case "log":
      return [[[26, 30], [74, 30]], arc(74, 50, 10, 20, -90, 90), [[74, 70], [26, 70]], arc(26, 50, 10, 20, 90, 270)];
    case "partyhat":
      return cone(27, 14, 76);
    case "trafficcone":
      return cone(27, 12, 78);
    case "turret":
      return cone(34, 16, 72);
    default:
      // The ice-cream cone stands on its tip, open end up.
      return [arc(50, 22, 24, 9, 180, 360), [[74, 22], [50, 94]], [[50, 94], [26, 22]]];
  }
}

const gap = (a: TracePoint, b: TracePoint): number => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** Cuts one edge into parts of about 22 units, so every corner stays the start of a part. */
function cut(edge: TracePoint[]): TracePoint[][] {
  const total = edge.slice(1).reduce((sum, p, i) => sum + gap(edge[i]!, p), 0);
  const parts = Math.max(1, Math.round(total / 22));
  const out: TracePoint[][] = [];
  let part: TracePoint[] = [edge[0]!];
  let run = 0;
  for (let i = 1; i < edge.length; i++) {
    let from = edge[i - 1]!;
    const to = edge[i]!;
    let length = gap(from, to);
    while (out.length < parts - 1 && run + length >= (total * (out.length + 1)) / parts) {
      const need = (total * (out.length + 1)) / parts - run;
      const share = need / length;
      const mid: TracePoint = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
      part.push(mid);
      out.push(part);
      part = [mid];
      run += need;
      length -= need;
      from = mid;
    }
    part.push(to);
    run += length;
  }
  out.push(part);
  return out;
}

/** The parts of the line around a thing, stretched and turned with it. Each part starts at a dot; the last closes the loop. */
export function outline(art: TraceArt, angle: number, [sx, sy]: readonly [number, number] = [1, 1]): TracePoint[][] {
  const a = (angle * Math.PI) / 180;
  const turn = ([x, y]: TracePoint): TracePoint => {
    const px = (x - 50) * sx;
    const py = (y - 50) * sy;
    return [Math.round((50 + px * Math.cos(a) - py * Math.sin(a)) * 10) / 10, Math.round((50 + px * Math.sin(a) + py * Math.cos(a)) * 10) / 10];
  };
  return edges(art)
    .flatMap(cut)
    .map((part) => part.map(turn));
}

/** Tier 1 offers three cards and tier 2 four, drawn afresh, so a missing card says nothing. Tier 3 offers two pairs. */
/**
 * The answer, its close look-alike where there is one (circle and oval, a long rectangle and the square), and others
 * drawn afresh: three cards in tier 1, four after. A second true name is never among them.
 */
function cardsFor(rng: Rng, tier: number, shapes: readonly HuntShape[], answer: HuntShape): HuntShape[] {
  const close: Partial<Record<HuntShape, HuntShape>> = tier === 2 ? { circle: "oval", oval: "circle", rectangle: "square" } : {};
  const first = close[answer] === undefined ? [answer] : [answer, close[answer]!];
  const others = shapes.filter((s) => !first.includes(s) && s !== alsoTrue(answer));
  return [...first, ...shuffle(rng, others).slice(0, (tier === 1 ? 3 : 4) - first.length)];
}

export function traceShape(rng: Rng, l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), 3);
  const arts = tier === 1 ? TIER1 : tier === 2 ? TIER2 : TIER3;
  const shapes = Object.keys(arts) as HuntShape[];
  // The first draws of neighbouring seeds land close together, so one is thrown away.
  ri(rng, 0, 1);
  const answer = pick(rng, shapes);
  const art = pick(rng, arts[answer]!);
  // Tier 2 makes long rectangles from square things and ovals from round things, only a little longer than wide.
  const pulled = tier === 2 && (answer === "rectangle" || (answer === "oval" && art in CIRCLES));
  const stretch: [number, number] = !pulled ? [1, 1] : pick(rng, answer === "oval" ? [[1.12, 0.76], [0.76, 1.12]] : [[1.15, 0.82], [0.82, 1.15]]);
  const angle = tier === 2 && answer !== "circle" ? pick(rng, [-45, -30, -20, 20, 30, 45]) : 0;
  const cards: TraceCard[] = shuffle(rng, cardsFor(rng, tier, shapes, answer)).map((id) => ({ id, label: `§tr.${id}` }));
  const slips = cards.map((c) => c.id).filter((id) => id !== answer);
  const solid = tier === 3;
  const words: Record<TraceWord, string> = { stage: "§tr.stage", pencil: "§tr.pencil", pick: solid ? `§tr.ask.${art}` : "§tr.pick" };

  return {
    game: "traceshape",
    payload: { art, angle, stretch, solid, colour: ri(rng, 0, 4), name: `§tr.n.${art}`, parts: outline(art, angle, stretch), cards, words },
    correctId: answer,
    options: cards,
    prompt: solid ? "traceshape.solid" : "traceshape.flat",
    vars: solid ? { $ask: `tr.ask.${art}` } : {},
    title: "geo.traceshape",
    misconception: Object.fromEntries(slips.map((id) => [id, `not_${id}`])),
  };
}
