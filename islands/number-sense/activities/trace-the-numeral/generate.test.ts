import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { GLYPHS, judgeTrace, joined } from "../../../../shared/world-games/numtrace";
import activity from "./index";

const model = (d: number): number[] => GLYPHS[d]![0]!.flat();
const write = (n: number): number[][] => [...String(n)].map((d) => model(Number(d)));
/** Column then row, as in the generator. */
const stones = (text: string): number[] => text.split(" ").map((p) => Number(p[1]) * 3 + Number(p[0]));

describe("trace-the-numeral", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "trace-the-numeral" }).failures).toEqual([]);
  });

  it("accepts its own correct answer and refuses a wrong one", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 12; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { correctAnswer } = activity.toPresentation!(q, "en");
        expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
        expect(activity.validateAnswer(q, "not-an-answer").correct).toBe(false);
      }
    }
  });

  it("accepts exactly the number asked, written its own way, for every seed", () => {
    for (const [tier, lo, hi] of [[1, 1, 9], [2, 0, 9], [3, 0, 15]] as const) {
      const seen = new Set<number>();
      for (let seed = 1; seed <= 400; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const n = (q["payload"] as { number: number }).number;
        seen.add(n);
        expect(q.correctId).toBe(`write:${String(n)}`);
        expect(judgeTrace(n, write(n))).toBe("write");
        expect(judgeTrace(n, write(n === 2 ? 3 : 2))).not.toBe("write");
      }
      expect([...seen].sort((a, b) => a - b)).toEqual(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i));
    }
  });

  it("tells the digits apart and keeps every accepted path in one piece per stroke", () => {
    for (let a = 0; a <= 9; a++)
      for (const glyph of GLYPHS[a]!) {
        for (const s of glyph) for (let i = 1; i < s.length; i++) expect(joined(s[i - 1]!, s[i]!)).toBe(true);
        for (let b = 0; b <= 9; b++) expect(judgeTrace(b, [glyph.flat()]) === "write").toBe(a === b);
      }
  });

  it("names the writing mistake", () => {
    for (let d = 0; d <= 9; d++) expect(judgeTrace(d, [[...model(d)].reverse()])).toBe("order");
    for (const d of [2, 3, 4, 5, 6, 7, 9]) {
      const flipped = model(d).map((s) => Math.floor(s / 3) * 3 + (2 - (s % 3)));
      expect(judgeTrace(d, [flipped])).toBe("mirrored");
    }
    expect(judgeTrace(14, [model(4), model(1)])).toBe("swapped");
    expect(judgeTrace(14, [model(4)])).toBe("other");
    expect(judgeTrace(7, [model(1)])).toBe("other");
    expect(judgeTrace(7, [stones("00 10")])).toBe("shape");
  });

  it("lets a slanted step go round its corner, and takes an empty first box for one digit", () => {
    expect(judgeTrace(0, [stones("10 00 01 02 03 04 14 24 23 22 21 20 10")])).toBe("write");
    expect(judgeTrace(7, [[], model(7)])).toBe("write");
  });

  it("asks for the taught start and stroke order while the shape is on screen", () => {
    for (let d = 0; d <= 9; d++) {
      expect(judgeTrace(d, [model(d)], true)).toBe("write");
      expect(judgeTrace(d, [[...model(d)].reverse()], true)).toBe("order");
    }
    // The finished shape of a 4 or a 5 with its strokes the other way round is not enough.
    expect(judgeTrace(4, [stones("20 21 22 23 24 00 01 02 12 22")], true)).toBe("order");
    expect(judgeTrace(5, [stones("00 01 02 12 23 14 03 00 10 20")], true)).toBe("order");
    // A 2 started from another stone.
    expect(judgeTrace(2, [stones("00 10 20 21 22 12 02 03 04 14 24")], true)).toBe("shape");
  });

  it("speaks English and French and rolls new numbers for new seeds", () => {
    const shown = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const q = activity.generateQuestion(1, seed);
      const { presentation } = activity.toPresentation!(q, "en");
      shown.add(JSON.stringify(presentation));
      const fr = activity.toPresentation!(q, "fr").presentation;
      expect(JSON.stringify(fr)).not.toContain("undefined");
    }
    expect(shown.size).toBeGreaterThan(1);
  });
});
