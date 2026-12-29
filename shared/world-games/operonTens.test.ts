import { describe, expect, it } from "vitest";

import tensGame from "../../islands/operations/activities/syllabus-g3-multiplies-by-multiple-of-10/index.js";
import { checkOutcome } from "./defineGame.js";
import { reasonForAnswer } from "./feedback.js";
import { multHint } from "./operonHints.js";
import { EN_OP_MULT, FR_OP_MULT } from "./strings-op.js";

// F-2026-12-18-1105: "n x a multiple of 10" names its two zero slips (one zero dropped, one zero too many) and climbs a hint
// ladder that goes through place value (3 x 40 is 3 x 4 tens), not the add-a-zero rule.

type Q = ReturnType<typeof tensGame.generateQuestion>;
type Scene = { scene: { ui: Record<string, string> } };
const SEEDS = 60;
const uiOf = (q: Q, lang: "en" | "fr"): Record<string, string> => (tensGame.toPresentation!(q, lang).presentation as unknown as Scene).scene.ui;
const tagsOf = (q: Q): Record<string, string> => (q["misconception"] as Record<string, string> | undefined) ?? {};

function* questions(): Generator<{ q: Q; n: number; m: number; where: string }> {
  for (const tier of tensGame.manifest.tiers as number[]) {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const q = tensGame.generateQuestion(tier, seed);
      const m = /(\d+) × (\d+)/.exec(JSON.stringify(q));
      yield { q, n: Number(m![1]), m: Number(m![2]), where: `tier ${String(tier)} seed ${String(seed)}` };
    }
  }
}

describe("multiplies by a multiple of 10: named slips", () => {
  it("tags the answer with a zero dropped and the answer with a zero too many, each a wrong option, and nothing else", () => {
    const seen = new Set<string>();
    for (const { q, n, m, where } of questions()) {
      expect(q["promptKey"], where).toBe("multTens");
      expect(q.correctId, where).toBe(String(n * m));
      const real = new Map([[String((n * m) / 10), "dropped-zero"], [String(n * m * 10), "extra-zero"]]);
      for (const [value, tag] of Object.entries(tagsOf(q))) {
        seen.add(tag);
        expect(real.get(value), `${where}: ${value} is tagged ${tag}`).toBe(tag);
        expect(q["optionIds"] as string[], where).toContain(value);
        expect(checkOutcome(q, value), where).toEqual({ correct: false, misconception: tag });
      }
      expect(Object.values(tagsOf(q)), where).toContain("dropped-zero");
    }
    expect([...seen].sort()).toEqual(["dropped-zero", "extra-zero"]);
  });

  it("shows the gentle reason for each tagged answer in both languages, and the ladder climbs through place value", () => {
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
          expect(ui[`hint.${String(n)}`], `${where} ${lang} rung ${String(n)}`).toBe(strings[`hint.multTens.${String(n)}`]);
          expect(strings[`hint.multTens.${String(n)}`]!.match(/\d+/g) ?? [], `${where} ${lang} rung ${String(n)} gives no number`).toEqual([]);
        }
      }
    }
    expect(shown).toBeGreaterThan(50);
    expect(EN_OP_MULT["hint.multTens.1"]).toMatch(/tens or hundreds/i);
    expect(FR_OP_MULT["hint.multTens.1"]).toMatch(/dizaines ou en centaines/i);
    for (const n of [1, 2, 3]) expect(`${EN_OP_MULT[`hint.multTens.${String(n)}`]}${FR_OP_MULT[`hint.multTens.${String(n)}`]}`).not.toMatch(/add a zero|ajoute un z/i);
    expect(new Set([1, 2, 3].map((n) => EN_OP_MULT[`hint.multTens.${String(n)}`])).size).toBe(3);
  });

  it("keeps the French rungs at most 30% longer than the English and translates 'that count' faithfully", () => {
    for (const n of [1, 2, 3]) {
      const en = EN_OP_MULT[`hint.multTens.${String(n)}`]!;
      const fr = FR_OP_MULT[`hint.multTens.${String(n)}`]!;
      expect(fr.length, `rung ${String(n)} fr length`).toBeLessThanOrEqual(en.length * 1.3);
    }
    expect(FR_OP_MULT["hint.multTens.2"]).not.toMatch(/groupes/i);
  });

  it("maps multTens and the tries to hint.multTens.<1..3>", () => {
    const t = (() => "") as never;
    const q = { promptKey: "multTens", vars: {} } as never;
    expect([0, 1, 2, 3, 9].map((tries) => multHint(q, tries, t))).toEqual([undefined, "hint.multTens.1", "hint.multTens.2", "hint.multTens.3", "hint.multTens.3"]);
  });
});
