import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, ri, type Ask, type Level } from "./common.js";

// Sand Writing (writing teen numerals, Counting Creek): the child hears and reads a teen number word and draws both
// digits freehand, the ten first. Tier 1: trace faint grey digits from their start dots. Tier 2: two empty boxes and a
// fish picture. Tier 3: "ten and six more", no picture and no number word to copy.

export type Point = readonly [number, number];
/** The pencil lines in one box, in the order and direction they were drawn. */
export type Drawing = readonly (readonly Point[])[];
export type TeenMode = "trace" | "fish" | "parts";
export type TeenVerdict = "write" | "swapped" | "missing" | "small" | "mirrored" | "order" | "other" | "shape";

/** One writing box, in drawing units: the digits stand between the top line (20) and the bottom line (140). */
export const PAD = { width: 100, height: 160, top: 20, middle: 80, bottom: 140 } as const;
/** How far one arrow key moves the pencil. Every corner of every model digit is a whole number of these. */
export const STEP = 10;

/** `"50,20 40,20"`; every segment is level, upright or a true diagonal, so the keyboard can draw it exactly. */
const line = (text: string): Point[] => text.split(" ").map((p) => p.split(",").map(Number) as unknown as Point);

/** Every accepted way to draw each digit; the first is the model that is shown. */
export const DIGITS: readonly (readonly Drawing[])[] = [
  [[line("50,20 40,20 20,40 20,120 40,140 60,140 80,120 80,40 60,20 50,20")]],
  [[line("50,20 50,140")], [line("30,50 60,20 60,140")]],
  [[line("20,40 40,20 60,20 80,40 80,60 20,120 20,140 80,140")]],
  [
    [line("20,40 40,20 60,20 80,40 80,60 60,80 40,80 60,80 80,100 80,120 60,140 40,140 20,120")],
    [line("20,20 80,20 40,60 60,60 80,80 80,120 60,140 40,140 20,120")],
  ],
  [
    [line("40,20 20,40 20,90 80,90"), line("70,20 70,140")],
    [line("70,20 10,80 90,80"), line("70,20 70,140")],
  ],
  [
    [line("30,20 30,70 60,70 80,90 80,120 60,140 40,140 20,120"), line("30,20 80,20")],
    [line("80,20 30,20 30,70 60,70 80,90 80,120 60,140 40,140 20,120")],
  ],
  [[line("70,20 60,20 20,60 20,120 40,140 60,140 80,120 80,100 60,80 40,80 20,100")]],
  [
    [line("20,20 80,20 80,30 30,80 30,140")],
    [line("20,20 80,20 80,30 30,80 30,140"), line("20,90 60,90")],
    [line("20,20 80,20 30,70 30,140")],
  ],
  [
    [line("60,20 40,20 20,40 20,60 40,80 60,80 80,100 80,120 60,140 40,140 20,120 20,100 40,80 60,80 80,60 80,40 60,20")],
    [line("50,20 40,20 30,30 30,70 40,80 60,80 70,70 70,30 60,20 50,20"), line("50,80 40,80 20,100 20,120 40,140 60,140 80,120 80,100 60,80 50,80")],
  ],
  [
    [line("80,40 60,20 40,20 20,40 20,60 40,80 60,80 80,60 80,40 80,140")],
    [line("80,20 80,60 60,80 40,80 20,60 20,40 40,20 60,20 80,40 80,140")],
  ],
];

const SAMPLES = 64;
/** The furthest a drawing may be, on average, from a model (both scaled to height 1) and still count as that digit. */
const LIMIT = 0.13;

const length = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** The drawing as `SAMPLES` points in drawing order, moved to the middle and scaled by its longer side. */
function shapeOf(drawing: Drawing): Point[] {
  const all = drawing.flat();
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1);
  const segments = drawing.flatMap((s) => s.slice(1).map((b, i) => [s[i]!, b] as const));
  const total = segments.reduce((sum, [a, b]) => sum + length(a, b), 0);
  const out: Point[] = [];
  let at = 0;
  let before = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const want = (total * i) / (SAMPLES - 1);
    while (at < segments.length - 1 && before + length(...segments[at]!) < want) before += length(...segments[at++]!);
    const [a, b] = segments[at] ?? ([all[0]!, all[0]!] as const);
    const part = Math.min(1, (want - before) / (length(a, b) || 1));
    out.push([(a[0] + (b[0] - a[0]) * part - cx) / size, (a[1] + (b[1] - a[1]) * part - cy) / size]);
  }
  return out;
}

const MODELS: readonly (readonly Point[][])[] = DIGITS.map((ways) => ways.map(shapeOf));

/** Point by point, so start, direction and stroke order all count. */
const inOrder = (a: readonly Point[], b: readonly Point[]): number => a.reduce((sum, p, i) => sum + length(p, b[i]!), 0) / a.length;
/** Nearest point both ways, so only the finished picture counts. */
function asPicture(a: readonly Point[], b: readonly Point[]): number {
  const one = (from: readonly Point[], to: readonly Point[]): number => from.reduce((sum, p) => sum + Math.min(...to.map((q) => length(p, q))), 0) / from.length;
  return (one(a, b) + one(b, a)) / 2;
}

const nearest = (shape: readonly Point[], digit: number, by: typeof inOrder): number => Math.min(...MODELS[digit]!.map((m) => by(shape, m)));

/** The digit a drawing reads as (nearest model, close enough), or undefined. */
export function readDigit(drawing: Drawing): number | undefined {
  const shape = shapeOf(drawing);
  const scores = MODELS.map((_, d) => nearest(shape, d, inOrder));
  const best = Math.min(...scores);
  return best <= LIMIT ? scores.indexOf(best) : undefined;
}

const inked = (drawing: Drawing): boolean => drawing.some((s) => s.length > 1);
const tooSmall = (drawing: Drawing): boolean => {
  const ys = drawing.flat().map((p) => p[1]);
  return Math.max(...ys) - Math.min(...ys) < (PAD.bottom - PAD.top) / 2;
};

/** What is wrong with a box that should hold `digit`. */
function slipOf(drawing: Drawing, digit: number): TeenVerdict {
  if (tooSmall(drawing)) return "small";
  const shape = shapeOf(drawing);
  const flipped: Point[] = shape.map(([x, y]) => [-x, y]);
  // A 0 or an 8 flipped is the same picture drawn the other way round.
  const round = digit === 0 || digit === 8;
  if (nearest(flipped, digit, inOrder) <= LIMIT) return round ? "order" : "mirrored";
  // A drawing that reads as another digit is that digit, even when its picture is close to the one asked for.
  const read = readDigit(drawing);
  if (read !== undefined && read !== digit) return "other";
  const reversed = [...shape].reverse();
  if (nearest(reversed, digit, inOrder) <= LIMIT || nearest(shape, digit, asPicture) <= LIMIT / 2) return "order";
  if (nearest(flipped, digit, asPicture) <= LIMIT / 2) return "mirrored";
  return "shape";
}

/** Judges the two boxes (left, then right) for the teen number `n`. */
export function judgeTeen(n: number, boxes: readonly Drawing[]): TeenVerdict {
  const [left = [], right = []] = boxes.map((b) => b.filter((s) => s.length > 1));
  if (!inked(left) || !inked(right)) return "missing";
  const ones = n % 10;
  const read = [readDigit(left), readDigit(right)];
  const big = !tooSmall(left) && !tooSmall(right);
  if (big && read[0] === 1 && read[1] === ones) return "write";
  if (big && ones !== 1 && read[0] === ones && read[1] === 1) return "swapped";
  return read[0] === 1 && !tooSmall(left) ? slipOf(right, ones) : slipOf(left, 1);
}

export const teenId = (verdict: TeenVerdict, n: number): string => `${verdict}:${String(n)}`;

export function teenWrite(rng: Rng, { tier }: Level): Ask {
  const mode = byTier<TeenMode>(tier, "trace", "fish", "parts");
  // "Ten and none more" is no way to say ten, so the last tier starts at eleven.
  const n = ri(rng, byTier(tier, 10, 10, 11), 19);
  const ones = n % 10;
  const slips: TeenVerdict[] = ["missing", "small", "mirrored", "order", "other", "shape"];
  if (ones !== 1) slips.push("swapped");
  const option = (v: TeenVerdict) => ({ id: teenId(v, n), label: `§tt.${v} ${String(n)}` });
  return {
    game: "teenwrite",
    payload: {
      number: n,
      mode,
      words: {
        lang: "§tt.lang",
        hear: "§tt.hear",
        pond: "§tt.pond",
        fish: "§tt.fish",
        box: "§tt.box",
        keys: "§tt.keys",
        guide: "§tt.guide",
        down: "§tt.down",
        up: "§tt.up",
      },
    },
    correctId: teenId("write", n),
    options: shuffle(rng, [option("write"), ...slips.map(option)]),
    prompt: `tt.${mode}`,
    vars: { n, word: `⟦w:${String(n)}⟧`, more: `⟦w:${String(ones)}⟧`, ones },
    title: "ns.teenwrite",
    misconception: Object.fromEntries(slips.map((v) => [teenId(v, n), v])),
  };
}

/** The keys that draw `drawing` with the pencil, starting up at `from`. */
export function keysFor(drawing: Drawing, from: Point): { keys: string[]; end: Point } {
  const keys: string[] = [];
  let [x, y] = from;
  const go = ([tx, ty]: Point): void => {
    while (x !== tx || y !== ty) {
      const dx = Math.sign(tx - x);
      const dy = Math.sign(ty - y);
      keys.push(dx === 0 ? (dy < 0 ? "ArrowUp" : "ArrowDown") : dy === 0 ? (dx < 0 ? "ArrowLeft" : "ArrowRight") : dx < 0 ? (dy < 0 ? "Home" : "End") : dy < 0 ? "PageUp" : "PageDown");
      x += dx * STEP;
      y += dy * STEP;
    }
  };
  for (const stroke of drawing) {
    go(stroke[0]!);
    keys.push(" ");
    stroke.slice(1).forEach(go);
    keys.push(" ");
  }
  return { keys, end: [x, y] };
}
