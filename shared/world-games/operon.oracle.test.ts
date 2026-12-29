import { describe, expect, it } from "vitest";

import { checkOutcome } from "./defineGame.js";
import { evaluate, equationOracle } from "./oracle.js";
import { diffSmallFromLarge, rollOperon, sumNoCarry, type OpSpec } from "./operon.js";
import { describeOracle, uncoveredSpecs } from "./worldSuite.js";

const w = <T extends Record<string, unknown>>(s: T) => ({ world: "op", ...s }) as unknown as OpSpec;

// Pilot world for the oracle contract (093 T012/T013): Operon's equation questions and tagged distractors.
describeOracle("operon", rollOperon, [
  w({ family: "story", kind: "solve" }),
  w({ family: "story", kind: "missing" }),
  w({ family: "column", kind: "add" }),
  w({ family: "column", kind: "sub" }),
  w({ family: "column", kind: "zeros" }),
  w({ family: "table", kind: "type" }),
  w({ family: "mult", kind: "calc" }),
  w({ family: "fact", kind: "type" }),
  w({ family: "fact", kind: "missing" }),
  w({ family: "law", kind: "split" }), // F-2026-12-15-0101: key was a*o, blank is o
], equationOracle);

describe("oracle helpers", () => {
  it("flags a spec the oracle never covers even when others cover plenty", () => {
    const covers = w({ family: "column", kind: "add" });
    const gap = w({ family: "column", kind: "sub" });
    expect(uncoveredSpecs([covers, gap], new Map([[covers, 5000]]))).toEqual([JSON.stringify(gap)]);
    expect(uncoveredSpecs([covers, gap], new Map([[covers, 1], [gap, 0]]))).toEqual([JSON.stringify(gap)]);
    expect(uncoveredSpecs([covers], new Map([[covers, 1]]))).toEqual([]);
  });
  it("evaluates with precedence, brackets and decimals", () => {
    expect(evaluate("2 + 3 × 4")).toBe(14);
    expect(evaluate("(2 + 3) × 4")).toBe(20);
    expect(evaluate("0.1 + 0.2")).toBe(0.3);
    expect(evaluate("10 − 4 ÷ 2")).toBe(8);
    expect(evaluate("hello")).toBeUndefined();
  });
  it("catches a wrong key and a false equation", () => {
    const ask = rollOperon(w({ family: "column", kind: "add" }), () => 0.5, { lv: 3, tier: 2 });
    const v = equationOracle(ask);
    expect(v.covered).toBe(true);
    expect(Number(ask.correctId)).toBe(v.expected);
    const wrong = { ...ask, correctId: String(v.expected! + 1) };
    expect(Number(wrong.correctId)).not.toBe(equationOracle(wrong).expected);
    const falseEq = equationOracle({ ...ask, payload: { expr: "3 + ? = 9" }, correctId: "5" });
    expect(falseEq.problem).toContain("false");
  });
});

describe("misconception tags", () => {
  it("computes the slips", () => {
    expect(sumNoCarry(47, 38)).toBe(75);
    expect(diffSmallFromLarge(52, 38)).toBe(26);
  });
  it("tags a decoy of a column sum and the checker reports it", () => {
    let tagged = 0;
    for (let seed = 1; seed < 80; seed++) {
      const ask = rollOperon(w({ family: "column", kind: "add" }), (() => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })(), { lv: 3, tier: 2 });
      for (const [id, tag] of Object.entries(ask.misconception ?? {})) {
        tagged++;
        expect(tag).toBe("forgot-carry");
        expect(ask.options.map((o) => o.id)).toContain(id);
        const q = { ...ask, rule: ask.rule, misconception: ask.misconception } as never;
        expect(checkOutcome(q, id)).toEqual({ correct: false, misconception: "forgot-carry" });
        expect(checkOutcome(q, ask.correctId)).toEqual({ correct: true });
        expect(checkOutcome(q, "999999")).toEqual({ correct: false });
      }
    }
    expect(tagged).toBeGreaterThanOrEqual(5);
  });
  it("tags a*o in law/split as the partial-product slip (F-2026-12-15-0103)", () => {
    for (let seed = 1; seed < 60; seed++) {
      const rng = (() => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
      const ask = rollOperon(w({ family: "law", kind: "split" }), rng, { lv: 3, tier: 2 });
      const m = /^(\d+) × (\d+) = /.exec(String(ask.payload["expr"]));
      const slip = String(Number(m![1]) * (Number(m![2]) % 10));
      expect(ask.misconception?.[slip]).toBe("partial-product-slip");
      expect(ask.options.map((o) => o.id)).toContain(slip);
      expect(ask.options.map((o) => o.id)).toContain(ask.correctId);
      expect(checkOutcome(ask as never, slip)).toEqual({ correct: false, misconception: "partial-product-slip" });
      expect(checkOutcome(ask as never, ask.correctId)).toEqual({ correct: true });
    }
  });
});
