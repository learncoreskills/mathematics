import { describe, expect, it } from "vitest";

import written from "../../islands/operations/activities/syllabus-g3-multiplies-two-digit-by-one-digit-written/index.js";
import { checkOutcome } from "./defineGame.js";
import { reasonForAnswer } from "./feedback.js";
import { multHint } from "./operonHints.js";
import { EN_OP_MULT, FR_OP_MULT } from "./strings-op.js";

// F-2026-12-18-1105: the written two-digit by one-digit game names the carry slips (the carry left out, the carry added to the
// tens digit before multiplying) and climbs a ladder for a one-digit multiplier (ones first, then carry), not "break the second
// number into tens and ones".

type Q = ReturnType<typeof written.generateQuestion>;
type Scene = { scene: { ui: Record<string, string> } };
const SEEDS = 80;
const uiOf = (q: Q, lang: "en" | "fr"): Record<string, string> => (written.toPresentation!(q, lang).presentation as unknown as Scene).scene.ui;
const tagsOf = (q: Q): Record<string, string> => (q["misconception"] as Record<string, string> | undefined) ?? {};

function* questions(): Generator<{ q: Q; a: number; b: number; where: string }> {
  for (const tier of written.manifest.tiers as number[]) {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const q = written.generateQuestion(tier, seed);
      const m = /(\d+) × (\d+)/.exec(JSON.stringify(q));
      yield { q, a: Number(m![1]), b: Number(m![2]), where: `tier ${String(tier)} seed ${String(seed)}` };
    }
  }
}

/** The two slips of 10t + o times b, rebuilt from the digits: o x b = 10c + r, the right tens digit is t x b + c. */
function slipsOf(a: number, b: number): Map<string, string> {
  const [t, o] = [Math.floor(a / 10), a % 10];
  const [c, r] = [Math.floor((o * b) / 10), (o * b) % 10];
  return new Map([[String(t * b * 10 + r), "forgot-carry"], [String((t + c) * b * 10 + r), "carry-added-before-multiplying"]]);
}

describe("written two-digit by one-digit: named carry slips", () => {
  it("tags the product with the carry left out and the product with the carry added before multiplying, and nothing else", () => {
    const seen = new Set<string>();
    let withCarry = 0;
    for (const { q, a, b, where } of questions()) {
      expect(b, where).toBeLessThan(10);
      const real = slipsOf(a, b);
      for (const [value, tag] of Object.entries(tagsOf(q))) {
        seen.add(tag);
        expect(real.get(value), `${where} ${String(a)} × ${String(b)}: ${value} is tagged ${tag}`).toBe(tag);
        expect(value, where).not.toBe(q.correctId);
        expect(q["optionIds"] as string[], where).toContain(value);
        expect(checkOutcome(q, value), where).toEqual({ correct: false, misconception: tag });
      }
      // no carry (o x b is one digit) means no carry slip: both would be the right answer
      if (Math.floor(((a % 10) * b) / 10) > 0) {
        withCarry += 1;
        expect(Object.values(tagsOf(q)), where).toContain("forgot-carry");
      } else expect(Object.keys(tagsOf(q)), where).toEqual([]);
    }
    expect(withCarry).toBeGreaterThan(20);
    expect([...seen].sort()).toEqual(["carry-added-before-multiplying", "forgot-carry"]);
  });

  it("shows the gentle reason in both languages and a carry ladder with no number in it", () => {
    let shown = 0;
    for (const { q, where } of questions()) {
      for (const [lang, strings] of [["en", EN_OP_MULT], ["fr", FR_OP_MULT]] as const) {
        const ui = uiOf(q, lang);
        for (const [value, tag] of Object.entries(tagsOf(q))) {
          shown += 1;
          expect(strings[`reason.${tag}`], `${lang} ${tag}`).toBeTruthy();
          expect(reasonForAnswer(ui, value), `${where} ${lang} ${tag}`).toBe(strings[`reason.${tag}`]);
        }
        for (const n of [1, 2, 3]) {
          expect(ui[`hint.${String(n)}`], `${where} ${lang} rung ${String(n)}`).toBe(strings[`hint.multWritten.${String(n)}`]);
          expect(strings[`hint.multWritten.${String(n)}`]!.match(/\d+/g) ?? [], `${lang} rung ${String(n)}`).toEqual([]);
        }
      }
    }
    expect(shown).toBeGreaterThan(40);
    expect(EN_OP_MULT["hint.multWritten.1"]).toMatch(/ones/i);
    expect(EN_OP_MULT["hint.multWritten.3"]).toMatch(/carried/i);
    expect(FR_OP_MULT["hint.multWritten.3"]).toMatch(/retenu/i);
    expect(new Set([1, 2, 3].map((n) => EN_OP_MULT[`hint.multWritten.${String(n)}`])).size).toBe(3);
  });

  it("words the ladder to be true with or without a carry and for any number of digits (F-2026-12-18-1105)", () => {
    expect(EN_OP_MULT["hint.multWritten.2"]).toMatch(/ten ones make one ten/i);
    expect(EN_OP_MULT["hint.multWritten.2"]).not.toMatch(/you made/i);
    expect(FR_OP_MULT["hint.multWritten.2"]).toMatch(/dix unités font une dizaine/i);
    for (const strings of [EN_OP_MULT, FR_OP_MULT]) expect(strings["hint.multWritten.3"]).not.toMatch(/tens digit|chiffre des dizaines/i);
    for (const n of [1, 2, 3]) {
      const en = EN_OP_MULT[`hint.multWritten.${String(n)}`]!;
      const fr = FR_OP_MULT[`hint.multWritten.${String(n)}`]!;
      expect(fr.length, `rung ${String(n)} fr length`).toBeLessThanOrEqual(en.length * 1.3);
    }
  });

  it("uses the carry ladder for a one-digit multiplier and keeps the tens-and-ones ladder for two digits", () => {
    const t = (() => "") as never;
    const q = (expr: string): never => ({ promptKey: "multCalc", payload: { expr }, vars: {} }) as never;
    expect(multHint(q("47 × 6 = ?"), 2, t)).toBe("hint.multWritten.2");
    expect(multHint(q("47 × 26 = ?"), 2, t)).toBe("hint.multCalc.2");
  });
});
