import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, ri, type Ask, type Level } from "./common.js";

// Stepping-Stone Numbers (writing numerals, Counting Creek): the child draws a numeral by stepping from stone to stone on
// a 3 by 5 board, starting in the right place and going the right way. Tier 1: trace 1-9 along arrows from a star.
// Tier 2: only the grey shape of 0-9, so the child chooses the start and the direction. Tier 3: no shape at all: count
// 0-15 fish and write the number from memory, one digit in each of two boxes (left digit first).

/** A stone is `row * 3 + column`. */
export type Stroke = readonly number[];
export type Glyph = readonly Stroke[];
export type TraceMode = "trace" | "alone" | "count";
export type TraceVerdict = "write" | "order" | "mirrored" | "swapped" | "other" | "shape";

export const COLS = 3;
export const ROWS = 5;

/** `"10 01"` = column then row. */
const line = (text: string): number[] => text.split(" ").map((p) => Number(p[1]) * COLS + Number(p[0]));

/** Every accepted way to draw each digit; the first is the model that is shown. */
export const GLYPHS: readonly (readonly Glyph[])[] = [
  [[line("10 01 02 03 14 23 22 21 10")]],
  [[line("01 10 11 12 13 14")], [line("00 01 02 03 04")], [line("10 11 12 13 14")], [line("20 21 22 23 24")]],
  [[line("01 10 21 12 03 04 14 24")], [line("00 10 20 21 22 12 02 03 04 14 24")]],
  [[line("01 10 21 12 23 14 03")], [line("00 10 21 12 23 14 04")]],
  [[line("00 01 02 12 22"), line("20 21 22 23 24")]],
  [[line("20 10 00 01 02 12 23 14 03")], [line("00 01 02 12 23 14 03"), line("00 10 20")]],
  [[line("20 11 02 03 14 23 12 03")], [line("20 11 02 03 14 23 12 02")]],
  [[line("00 10 20 21 12 13 14")], [line("00 10 20 11 12 03 04")]],
  [[line("10 01 12 23 14 03 12 21 10")]],
  [[line("21 10 01 12 21 22 23 24")]],
];

const col = (s: number): number => s % COLS;
const row = (s: number): number => Math.floor(s / COLS);
/** Two stones one step apart (also on a slant): the pencil stays down between them. */
export const joined = (a: number, b: number): boolean => Math.max(Math.abs(col(a) - col(b)), Math.abs(row(a) - row(b))) === 1;
const mirror = (s: number): number => row(s) * COLS + (COLS - 1 - col(s));

/** True when `drawn` follows `glyph` in order; a slanted step may also go round its corner. */
function follows(drawn: readonly number[], glyph: Glyph): boolean {
  const want = glyph.flat();
  if (drawn[0] !== want[0]) return false;
  let j = 0;
  for (let i = 1; i < want.length; i++) {
    const a = want[i - 1]!;
    const b = want[i]!;
    const slant = joined(a, b) && col(a) !== col(b) && row(a) !== row(b);
    if (drawn[j + 1] === b) j += 1;
    else if (slant && drawn[j + 2] === b && (drawn[j + 1] === row(b) * COLS + col(a) || drawn[j + 1] === row(a) * COLS + col(b))) j += 2;
    else return false;
  }
  return j === drawn.length - 1;
}

/** The accepted ways for a digit; `taught` keeps only the model, with its own start and stroke order. */
const ways = (digit: number, taught: boolean): readonly Glyph[] => (taught ? GLYPHS[digit]!.slice(0, 1) : GLYPHS[digit]!);
const writes = (drawn: readonly number[], digit: number, taught: boolean): boolean => ways(digit, taught).some((g) => follows(drawn, g));

/** The lines on the board, whatever order they were drawn in. */
function inkOf(strokes: Glyph): string {
  const out = new Set<string>();
  for (const s of strokes) for (let i = 1; i < s.length; i++) if (joined(s[i - 1]!, s[i]!)) out.add([s[i - 1]!, s[i]!].sort((a, b) => a - b).join("-"));
  return [...out].sort().join(" ");
}

const sameInk = (drawn: readonly number[], digit: number, taught: boolean): boolean => ways(digit, taught).some((g) => inkOf(g) === inkOf([drawn]));

/** What is wrong with one box that should hold `digit`. */
function slipOf(drawn: readonly number[], digit: number, taught: boolean): TraceVerdict {
  const flipped = drawn.map(mirror);
  const round = digit === 0 || digit === 8;
  if (writes(flipped, digit, taught)) return round ? "order" : "mirrored";
  if (writes([...drawn].reverse(), digit, taught) || sameInk(drawn, digit, taught)) return "order";
  if (sameInk(flipped, digit, taught)) return "mirrored";
  return GLYPHS.some((_, d) => d !== digit && writes(drawn, d, false)) ? "other" : "shape";
}

/**
 * Judges the boxes (stones in the order they were stepped on) for the number `n`; empty boxes are ignored. Where the
 * numeral's shape is on screen (tiers 1 and 2), `taught` asks for the start and stroke order the arrows teach.
 */
export function judgeTrace(n: number, boxes: readonly (readonly number[])[], taught = false): TraceVerdict {
  const digits = [...String(n)].map(Number);
  const filled = boxes.filter((b) => b.length > 0);
  if (filled.length !== digits.length) return "other";
  if (digits.every((d, i) => writes(filled[i]!, d, taught))) return "write";
  if (digits.length === 2 && writes(filled[0]!, digits[1]!, taught) && writes(filled[1]!, digits[0]!, taught)) return "swapped";
  const bad = digits.findIndex((d, i) => !writes(filled[i]!, d, taught));
  return slipOf(filled[bad]!, digits[bad]!, taught);
}

export const traceId = (verdict: TraceVerdict, n: number): string => `${verdict}:${String(n)}`;

export function numeralSteps(rng: Rng, { tier }: Level): Ask {
  const mode = byTier<TraceMode>(tier, "trace", "alone", "count");
  const n = ri(rng, byTier(tier, 1, 0, 0), byTier(tier, 9, 9, 15));
  const digits = String(n);
  const slips: TraceVerdict[] = ["order", "other", "shape"];
  if (/[1-79]/.test(digits)) slips.push("mirrored");
  if (digits.length === 2 && digits[0] !== digits[1]) slips.push("swapped");
  const option = (v: TraceVerdict) => ({ id: traceId(v, n), label: `§tn.${v} ${digits}` });
  return {
    game: "numtrace",
    payload: {
      number: n,
      mode,
      boxes: mode === "count" ? 2 : 1,
      words: { pond: "§tn.pond", fish: "§tn.fish", box: "§tn.box", row: "§tn.row", column: "§tn.column", star: "§tn.star", model: "§tn.model" },
    },
    correctId: traceId("write", n),
    options: shuffle(rng, [option("write"), ...slips.map(option)]),
    prompt: `tn.${mode}`,
    vars: { n, first: digits[0]! },
    title: "ns.numtrace",
    misconception: Object.fromEntries(slips.map((v) => [traceId(v, n), v])),
  };
}
