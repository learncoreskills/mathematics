import { describe, expect, it } from "vitest";

import zeroBridge from "../../islands/operations/activities/zero-bridge-subtract/index.js";
import acrossZeros from "../../islands/operations/activities/syllabus-g4-add-subtract-four-digit-across-zeros/index.js";
import { checkOutcome } from "./defineGame.js";
import { reasonForAnswer } from "./feedback.js";
import { diffSmallFromLarge, rollOperon, type OpSpec } from "./operon.js";
import { EN_OP_COLUMN, FR_OP_COLUMN } from "./strings-op.js";

// F-2026-12-18-0203 (resolves F-2026-12-15-0003): every "subtract across zeros" item needs a trade across the zero.
// The tens digit of the first number is 0, so the ones can only be taken away by trading from further left, which
// happens exactly when the second number's ones digit is larger than the first's.

const ZEROS = { world: "op", family: "column", kind: "zeros" } as unknown as OpSpec;
const lcg = (seed: number) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

/** True when taking `b` from `a` has to trade across a zero tens place (no trade from the tens digit is possible). */
const tradesAcrossZero = (a: number, b: number): boolean => Math.floor(a / 10) % 10 === 0 && b % 10 > a % 10;

function parse(expr: unknown): [number, number] {
  const m = /^(\d+) − (\d+) = \?$/.exec(String(expr));
  if (m === null) throw new Error(`unexpected expression: ${String(expr)}`);
  return [Number(m[1]), Number(m[2])];
}

describe("the helper", () => {
  it("rejects 507 − 243 (the ones need no trade) and accepts 500 − 237 and 503 − 248", () => {
    expect(tradesAcrossZero(507, 243)).toBe(false);
    expect(tradesAcrossZero(500, 237)).toBe(true);
    expect(tradesAcrossZero(503, 248)).toBe(true);
  });
});

describe("column / zeros", () => {
  it("always has a zero tens digit and a second number whose ones digit is larger, over many seeds, levels and tiers", () => {
    let items = 0;
    for (let lv = 0; lv <= 6; lv++) {
      for (const tier of [1, 2, 3]) {
        for (let seed = 1; seed <= 400; seed++) {
          const ask = rollOperon(ZEROS, lcg(seed), { lv, tier });
          const [a, b] = parse(ask.payload["expr"]);
          items++;
          expect(tradesAcrossZero(a, b), `${a} − ${b} (lv ${lv}, tier ${tier}, seed ${seed})`).toBe(true);
          expect(b, `${a} − ${b} stays positive`).toBeGreaterThan(0);
          expect(b, `${a} − ${b} stays below the first number`).toBeLessThan(a);
          expect(Number(ask.correctId), `${a} − ${b} key`).toBe(a - b);
          expect(String(a).length, `${a} keeps its size`).toBe(Math.max(3, Math.max(2, [2, 2, 2, 3, 4, 5, 6][lv]! - (tier === 1 ? 1 : 0))));
        }
      }
    }
    expect(items).toBe(7 * 3 * 400);
  });

  it("tags the smaller-from-larger answer, which is not the right one, and the checker reports it", () => {
    let tagged = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const ask = rollOperon(ZEROS, lcg(seed), { lv: 3, tier: 2 });
      const [a, b] = parse(ask.payload["expr"]);
      const slip = String(diffSmallFromLarge(a, b));
      if (slip === ask.correctId) continue;
      expect(ask.misconception?.[slip], `${a} − ${b}`).toBe("smaller-from-larger");
      expect(ask.options.map((o) => o.id)).toContain(slip);
      expect(checkOutcome(ask as never, slip)).toEqual({ correct: false, misconception: "smaller-from-larger" });
      expect(checkOutcome(ask as never, ask.correctId)).toEqual({ correct: true });
      tagged++;
    }
    expect(tagged).toBeGreaterThan(150);
  });
});

const KEYS = [1, 2, 3].map((n) => `hint.colZeros.${n}`);
const words = (s: string): string[] => s.match(/[\p{L}\p{N}']+/gu) ?? [];

describe("the colZeros hints", () => {
  it("have three rungs in English and French, within the wording rubric", () => {
    for (const key of KEYS) {
      const en = EN_OP_COLUMN[key]!;
      const fr = FR_OP_COLUMN[key]!;
      expect(en, `en ${key}`).toBeTruthy();
      expect(fr, `fr ${key}`).toBeTruthy();
      expect(words(en).length, `en ${key}`).toBeLessThanOrEqual(10);
      expect(words(fr).length, `fr ${key}`).toBeLessThanOrEqual(Math.floor(words(en).length * 1.3));
      expect(fr.length, `fr ${key} length`).toBeLessThanOrEqual(en.length * 1.3);
      expect(en, `en ${key}`).not.toMatch(/\b(wrong|total|try again|incorrect|mistake|timer|hurry|quick|fast)\b/i);
      expect(fr, `fr ${key}`).not.toMatch(/\b(faux|fausse|mauvais|mauvaise|erreur|total|réessaie|essaie encore|vite)\b/i);
      expect(en).not.toMatch(/[={}\d]\s*$/);
      expect(en, key).not.toContain("=");
      expect(fr, key).not.toContain("=");
    }
    expect(new Set(KEYS.map((k) => EN_OP_COLUMN[k])).size).toBe(3);
  });

  it("start at the ones, then point to the zero, then say to trade from the left, naming no answer", () => {
    expect(EN_OP_COLUMN["hint.colZeros.1"]).toMatch(/ones/i);
    expect(EN_OP_COLUMN["hint.colZeros.2"]).toMatch(/zero/i);
    expect(EN_OP_COLUMN["hint.colZeros.3"]).toMatch(/trade/i);
    expect(FR_OP_COLUMN["hint.colZeros.1"]).toMatch(/unités/i);
    expect(FR_OP_COLUMN["hint.colZeros.2"]).toMatch(/z[ée]ro/i);
    expect(FR_OP_COLUMN["hint.colZeros.3"]).toMatch(/[ée]change/i);
  });

  it("say in plain French that a zero has nothing to trade (F-2026-12-18-0402)", () => {
    expect(FR_OP_COLUMN["hint.colZeros.2"]).toBe("Il n'y a rien à échanger dans un zéro.");
  });

  // F-2026-12-18-0301: at a zero there is no ten to trade, so the wrong-answer reason must not say "Trade 1 ten".
  it("have their own wrong-answer reason that agrees with hint 2: no tens to trade, look left", () => {
    const key = "reason.colZeros.smaller-from-larger";
    const en = EN_OP_COLUMN[key]!;
    const fr = FR_OP_COLUMN[key]!;
    // F-2026-12-18-0703: it opens with the flip cue ("Keep the order"), since the wrong answer is a flipped subtraction.
    expect(en).toBe("Keep the order. Zero has no tens. Look left.");
    expect(fr).toMatch(/^Garde l'ordre\./);
    expect(fr).toMatch(/dizaine/);
    expect(fr).toMatch(/gauche/);
    expect(words(en).length).toBeLessThanOrEqual(10);
    expect(fr.length).toBeLessThanOrEqual(en.length * 1.3);
    expect(en).not.toBe(EN_OP_COLUMN["reason.smaller-from-larger"]);
    expect(fr).not.toBe(FR_OP_COLUMN["reason.smaller-from-larger"]);
  });
});

type Scene = { scene: { ui: Record<string, string> } };
const uiOf = (activity: typeof zeroBridge, seed: number, lang: "en" | "fr"): { q: ReturnType<typeof zeroBridge.generateQuestion>; ui: Record<string, string> } => {
  const q = activity.generateQuestion(1, seed);
  return { q, ui: (activity.toPresentation!(q, lang).presentation as unknown as Scene).scene.ui };
};

describe("the opted-in activities", () => {
  for (const [name, activity] of [["zero-bridge-subtract", zeroBridge], ["syllabus-g4-add-subtract-four-digit-across-zeros", acrossZeros]] as const) {
    it(`${name} show the colZeros ladder in both languages`, () => {
      for (const [lang, strings] of [["en", EN_OP_COLUMN], ["fr", FR_OP_COLUMN]] as const) {
        const { ui } = uiOf(activity as typeof zeroBridge, 5, lang);
        for (const n of [1, 2, 3]) expect(ui[`hint.${n}`], `${lang} ${n}`).toBe(strings[`hint.colZeros.${n}`]);
      }
    });

    it(`${name} explain the smaller-from-larger trap, and only ask items that trade across the zero`, () => {
      let seen = 0;
      for (let seed = 1; seed <= 60; seed++) {
        const { q, ui } = uiOf(activity as typeof zeroBridge, seed, "en");
        const [a, b] = parse(String((q as unknown as { payload: Record<string, unknown> }).payload["expr"]));
        expect(tradesAcrossZero(a, b), `${a} − ${b}`).toBe(true);
        for (const [id, tag] of Object.entries((q["misconception"] as Record<string, string> | undefined) ?? {})) {
          expect(tag).toBe("smaller-from-larger");
          // F-2026-12-18-0301: there is no ten to trade at a zero, so colZeros has its own reason.
          expect(reasonForAnswer(ui, id)).toBe(EN_OP_COLUMN["reason.colZeros.smaller-from-larger"]);
          expect(reasonForAnswer(ui, id)).not.toBe(EN_OP_COLUMN["reason.smaller-from-larger"]);
          seen++;
        }
      }
      expect(seen).toBeGreaterThan(30);
    });
  }
});
