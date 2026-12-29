/**
 * 079 F3: stroke-path DATA for the numerals 0-9 (10-20 are two glyphs side by side). Pure data, no
 * scene logic: the numeral-trace scene draws it and the numeral tile draws (and mirrors) it, and a
 * plugin validates a trace against it with `numeralTraceMatches`. Each glyph lives in a 60 x 100 box
 * (origin top-left); a stroke is the ordered points a pencil passes through, the first being its start dot.
 */
export type StrokePoint = readonly [number, number];

export interface NumeralStroke {
  points: readonly StrokePoint[];
  /** The pencil comes back to the start (0). */
  closed?: boolean;
}

export const GLYPH_WIDTH = 60;
export const GLYPH_HEIGHT = 100;
/** Horizontal distance between the left edges of two neighbouring glyphs. */
export const GLYPH_ADVANCE = 76;

export const NUMERAL_STROKES: Readonly<Record<string, readonly NumeralStroke[]>> = {
  "0": [{ points: [[30, 5], [8, 30], [8, 70], [30, 95], [52, 70], [52, 30]], closed: true }],
  "1": [{ points: [[18, 28], [34, 8], [34, 52], [34, 95]] }],
  "2": [{ points: [[10, 28], [30, 6], [52, 28], [30, 62], [10, 95], [54, 95]] }],
  "3": [{ points: [[10, 16], [30, 5], [50, 25], [28, 48], [52, 72], [30, 95], [8, 82]] }],
  "4": [
    { points: [[40, 6], [8, 66], [56, 66]] },
    { points: [[40, 30], [40, 95]] },
  ],
  "5": [
    { points: [[50, 8], [16, 8], [12, 46], [40, 42], [52, 70], [30, 95], [8, 85]] },
  ],
  "6": [{ points: [[44, 8], [16, 40], [8, 70], [30, 95], [52, 72], [30, 50], [10, 68]] }],
  "7": [{ points: [[8, 8], [52, 8], [24, 52], [20, 95]] }],
  "8": [{ points: [[30, 48], [10, 28], [30, 5], [50, 28], [30, 48], [8, 72], [30, 95], [52, 72]], closed: true }],
  "9": [{ points: [[50, 32], [30, 6], [8, 30], [30, 52], [50, 32], [46, 66], [38, 95]] }],
};

export interface TraceCheckpoint {
  /** `c1`, `c2`, ... in the order they are traced. */
  id: string;
  x: number;
  y: number;
  /** First point of a stroke: drawn as the numbered start dot. */
  start: boolean;
  /** Which stroke of the whole text this is (1-based, across glyphs): the start dot's number. */
  stroke: number;
}

/** True for "0".."20" - the numerals the trace data covers. */
export function isTraceable(text: string): boolean {
  return /^\d{1,2}$/.test(text) && Number(text) <= 20;
}

/** Total width of `text` laid out glyph by glyph. */
export function numeralWidth(text: string): number {
  return GLYPH_WIDTH + (text.length - 1) * GLYPH_ADVANCE;
}

/** The checkpoints of `text` in tracing order, glyph by glyph, positioned in the text's own box. */
export function numeralCheckpoints(text: string): TraceCheckpoint[] {
  const out: TraceCheckpoint[] = [];
  let stroke = 0;
  [...text].forEach((ch, glyph) => {
    for (const s of NUMERAL_STROKES[ch] ?? []) {
      stroke += 1;
      s.points.forEach(([x, y], i) => {
        out.push({ id: `c${(out.length + 1).toString()}`, x: x + glyph * GLYPH_ADVANCE, y, start: i === 0, stroke });
      });
    }
  });
  return out;
}

/** The checkpoint ids a right trace of `text` taps, in order. */
export function numeralTraceSolution(text: string): string[] {
  return numeralCheckpoints(text).map((c) => c.id);
}

/** True when a numeral-trace answer (`c1,c2,...`) follows `text`'s stroke order completely. */
export function numeralTraceMatches(answer: string, text: string): boolean {
  return answer === numeralTraceSolution(text).join(",");
}
