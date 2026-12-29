import { randInt, shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { Ask } from "./families.js";

// Fill the Pizza Box (K, quarters of shapes): 2 or 4 friends each want one slice, all the same size. The child puts
// loose slices into an empty box until it is full, then names one slice. Slice sizes are counted in sixtieths of the
// box. Tier 1: round box, halves and quarters. Tier 2: thirds and sixths too. Tier 3: a long box, with fifths as well.
// The answer is the slices in the box, biggest first, then `h` (a half) or `q` (a quarter): `15+15+15+15=q`.

export const WHOLE = 60;

export type BoxShape = "round" | "pan";
export type SliceName = "h" | "q";
export type Point = [number, number];

export interface PizzaBoxPayload {
  friends: 2 | 4;
  shape: BoxShape;
  /** The slice sizes on the table, in table order. The child may take each as often as they like. */
  sizes: number[];
  /** How far each loose round slice lies turned, in degrees. */
  turns: number[];
}

const RADIUS = 90;
/** The long box is 240 wide and 100 high, centred on (0, 0). */
export const PAN = { width: 240, height: 100 } as const;

/** The outline of a slice of `units` sixtieths that starts `from` sixtieths into the box. */
export function slicePoints(shape: BoxShape, from: number, units: number): Point[] {
  if (shape === "pan") {
    const x0 = -PAN.width / 2 + (from * PAN.width) / WHOLE;
    const x1 = x0 + (units * PAN.width) / WHOLE;
    const y = PAN.height / 2;
    return [[x0, -y], [x1, -y], [x1, y], [x0, y]];
  }
  const arc = Array.from({ length: units + 1 }, (_, i): Point => {
    const a = (((from + i) * (360 / WHOLE) - 90) * Math.PI) / 180;
    return [RADIUS * Math.cos(a), RADIUS * Math.sin(a)];
  });
  return [[0, 0], ...arc];
}

/** The answer string for the slices in the box and the name given to one. */
export const boxAnswer = (slices: readonly number[], name: SliceName): string => `${[...slices].sort((a, b) => b - a).join("+")}=${name}`;

/** Every way to fill the box exactly with these sizes, biggest slice first. */
export function fillings(sizes: readonly number[]): number[][] {
  const big = [...sizes].sort((a, b) => b - a);
  const from = (start: number, room: number): number[][] =>
    room === 0 ? [[]] : big.slice(start).flatMap((s, i) => (s <= room ? from(start + i, room - s).map((rest) => [s, ...rest]) : []));
  return from(0, WHOLE);
}

const SIZES: number[][] = [
  [30, 15],
  [30, 20, 15, 10],
  [30, 20, 15, 12, 10],
];

export function pizzaBox(rng: Rng, tier: number): Ask {
  const level = Math.min(3, Math.max(1, tier));
  // Mostly four friends (quarters); sometimes two, so the name has to be thought about.
  const friends: 2 | 4 = randInt(rng, 1, 3) === 1 ? 2 : 4;
  const sizes = shuffle(rng, SIZES[level - 1]!);
  const payload: PizzaBoxPayload = {
    friends,
    shape: level === 3 ? "pan" : "round",
    sizes,
    turns: sizes.map(() => randInt(rng, 0, 23) * 15),
  };
  const right: SliceName = friends === 2 ? "h" : "q";
  const correct = boxAnswer(Array<number>(friends).fill(WHOLE / friends), right);

  const options: string[] = [];
  const misconception: Record<string, string> = {};
  for (const filling of fillings(sizes)) {
    for (const name of ["h", "q"] as const) {
      const id = boxAnswer(filling, name);
      options.push(id);
      if (id === correct) continue;
      const same = filling.every((s) => s === filling[0]);
      misconception[id] = !same ? "uneven" : filling.length > friends ? "many" : filling.length < friends ? "few" : "name";
    }
  }

  return {
    game: "pizza-box",
    payload: { ...payload },
    correctId: correct,
    options: options.map((id) => ({ id, label: id })),
    prompt: "pizzaBox",
    vars: { n: friends },
    misconception,
  };
}
