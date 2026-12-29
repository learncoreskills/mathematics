import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { DIGITS, judgeTeen, keysFor, readDigit, type Drawing, type Point } from "../../../../shared/world-games/teenwrite";
import activity from "./index";

const model = (d: number): Drawing => DIGITS[d]![0]!;
const write = (n: number): Drawing[] => [model(1), model(n % 10)];
const change = (d: Drawing, f: (p: Point) => Point): Drawing => d.map((s) => s.map(f));
const flip = (d: Drawing): Drawing => change(d, ([x, y]) => [100 - x, y]);
const backwards = (d: Drawing): Drawing => [...d].reverse().map((s) => [...s].reverse());

describe("trace-the-teens", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "trace-the-teens" }).failures).toEqual([]);
  });

  it("accepts exactly the teen number asked, for every seed and tier", () => {
    for (const [tier, lo] of [[1, 10], [2, 10], [3, 11]] as const) {
      const seen = new Set<number>();
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const n = (q["payload"] as { number: number }).number;
        seen.add(n);
        expect(q.correctId).toBe(`write:${String(n)}`);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        expect(judgeTeen(n, write(n))).toBe("write");
        expect(judgeTeen(n, write(n === 12 ? 13 : 12))).not.toBe("write");
      }
      expect([...seen].sort((a, b) => a - b)).toEqual(Array.from({ length: 20 - lo }, (_, i) => lo + i));
    }
  });

  it("reads every accepted way of writing a digit as that digit, also a little off", () => {
    DIGITS.forEach((ways, digit) => {
      for (const way of ways) {
        expect(readDigit(way), `digit ${String(digit)}`).toBe(digit);
        // Narrower, shorter, moved and shaky, like a small hand.
        const shaky = way.map((s) => s.map(([x, y], i): Point => [x * 0.85 + 6 + (i % 2 === 0 ? 2 : -2), y * 0.9 + 8 + (i % 3 === 0 ? 2 : -1)]));
        expect(readDigit(shaky), `shaky ${String(digit)}`).toBe(digit);
      }
    });
  });

  it("names the writing mistake", () => {
    expect(judgeTeen(16, [model(6), model(1)])).toBe("swapped");
    expect(judgeTeen(16, [[], model(6)])).toBe("missing");
    expect(judgeTeen(16, [model(1), []])).toBe("missing");
    for (const d of [2, 3, 4, 5, 6, 7, 9]) expect(judgeTeen(10 + d, [model(1), flip(model(d))]), `mirrored ${String(d)}`).toBe("mirrored");
    for (let d = 0; d <= 9; d++) expect(judgeTeen(10 + d, [model(1), backwards(model(d))]), `order ${String(d)}`).toBe("order");
    expect(judgeTeen(16, [model(1), model(3)])).toBe("other");
    expect(judgeTeen(16, [model(1), [[[20, 20], [80, 140], [20, 140], [80, 20]]]])).toBe("shape");
    const tiny = change(model(6), ([x, y]) => [x / 4 + 30, y / 4 + 60]);
    expect(judgeTeen(16, [model(1), tiny])).toBe("small");
  });

  it("can draw every model digit with the pencil keys", () => {
    for (const ways of DIGITS) {
      let at: Point = [50, 80];
      for (const stroke of ways[0]!) {
        const { keys, end } = keysFor([stroke], at);
        expect(keys.length).toBeLessThan(80);
        expect(end).toEqual(stroke.at(-1));
        at = end;
      }
    }
  });

  it("says the number in words, never in digits, in English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const { presentation } = activity.toPresentation!(q, lang);
          expect(presentation.kind).toBe("choice");
          if (presentation.kind === "choice") expect(presentation.prompt).not.toMatch(/\d|undefined|⟦|§|[{}]/);
        }
      }
    }
  });
});
