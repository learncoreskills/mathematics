import { describe, expect, it } from "vitest";

import {
  GLYPH_ADVANCE,
  NUMERAL_STROKES,
  isTraceable,
  numeralCheckpoints,
  numeralTraceMatches,
  numeralTraceSolution,
  numeralWidth,
} from "./numeralStrokes.js";

describe("numeral stroke data (F3)", () => {
  it("has strokes for every digit with in-box points", () => {
    for (const d of "0123456789") {
      const strokes = NUMERAL_STROKES[d]!;
      expect(strokes.length).toBeGreaterThan(0);
      for (const s of strokes) {
        expect(s.points.length).toBeGreaterThanOrEqual(2);
        for (const [x, y] of s.points) {
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThanOrEqual(60);
          expect(y).toBeGreaterThanOrEqual(0);
          expect(y).toBeLessThanOrEqual(100);
        }
      }
    }
  });

  it("numbers checkpoints in tracing order and marks one start dot per stroke", () => {
    const cps = numeralCheckpoints("4");
    expect(cps.map((c) => c.id)).toEqual(cps.map((_, i) => `c${(i + 1).toString()}`));
    expect(cps.filter((c) => c.start).map((c) => c.stroke)).toEqual([1, 2]);
  });

  it("lays two-digit numerals out side by side, tens digit first", () => {
    const cps = numeralCheckpoints("12");
    const ones = numeralCheckpoints("1").length;
    expect(cps).toHaveLength(ones + numeralCheckpoints("2").length);
    expect(Math.min(...cps.slice(ones).map((c) => c.x))).toBeGreaterThanOrEqual(GLYPH_ADVANCE);
    expect(numeralWidth("12")).toBe(60 + GLYPH_ADVANCE);
  });

  it("accepts only the full ordered trace", () => {
    const right = numeralTraceSolution("7").join(",");
    expect(numeralTraceMatches(right, "7")).toBe(true);
    expect(numeralTraceMatches("c2,c1", "7")).toBe(false);
    expect(numeralTraceMatches("c1,c2", "7")).toBe(false);
  });

  it("knows which text is traceable (0-20)", () => {
    expect(["0", "9", "10", "20"].every(isTraceable)).toBe(true);
    expect(["21", "-1", "a", ""].some(isTraceable)).toBe(false);
  });
});
