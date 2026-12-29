import { describe, expect, it } from "vitest";

import mysteryBox from "../../islands/patterns-algebra/activities/mystery-box-sums/index.js";
import { checkOutcome } from "./defineGame.js";
import { reasonForAnswer } from "./feedback.js";
import { equalHint } from "./algHints.js";
import { EN_AL_EQUAL, FR_AL_EQUAL } from "./strings-al.js";

// F-2026-12-18-0405 (resolves F-2026-12-16-1003 for the equal family): the balance and missing-number games name two
// slips (writing what one side makes, adding every number shown) and show a reason for each and a three-step hint.

const OPTED_IN = [mysteryBox] as const;
const KEYS = ["reason.copied-total", "reason.added-all", ...[1, 2, 3].map((n) => `hint.equal.${n}`)];
const words = (s: string): string[] => s.match(/[\p{L}\p{N}']+/gu) ?? [];

type Q = ReturnType<typeof mysteryBox.generateQuestion>;
type Scene = { scene: { ui: Record<string, string> } };
const uiOf = (activity: typeof mysteryBox,q: Q, lang: "en" | "fr"): Record<string, string> =>
  (activity.toPresentation!(q, lang).presentation as unknown as Scene).scene.ui;
const TAGS = ["added-all", "copied-total"];
const tagsOf = (q: Q): Record<string, string> => (q["misconception"] as Record<string, string> | undefined) ?? {};
const exprOf = (q: Q): string => String((q["payload"] as { expr: string }).expr);

/** The right answer and the value each tag must have, worked out from the shown sentence alone. */
function expected(expr: string): { correct: number; copiedTotal?: number; addedAll?: number } {
  let m = /^(\d+) \+ (\d+) = (\d+) \+ \?$/.exec(expr);
  if (m) return { correct: +m[1]! + +m[2]! - +m[3]!, copiedTotal: +m[1]! + +m[2]!, addedAll: +m[1]! + +m[2]! + +m[3]! };
  m = /^(\d+) − (\d+) = \? \+ (\d+)$/.exec(expr);
  if (m) return { correct: +m[1]! - +m[2]! - +m[3]!, copiedTotal: +m[1]! - +m[2]! };
  m = /^(\d+) \+ (\d+) = \?$/.exec(expr); // a result to find: nothing to confuse
  if (m) return { correct: +m[1]! + +m[2]! };
  m = /^(?:(\d+) \+ \?|\? \+ (\d+)) = (\d+)$/.exec(expr);
  if (m) return { correct: +m[3]! - +(m[1] ?? m[2])!, copiedTotal: +m[3]!, addedAll: +m[3]! + +(m[1] ?? m[2])! };
  m = /^(\d+) = (?:(\d+) \+ \?|\? \+ (\d+))$/.exec(expr);
  if (m) return { correct: +m[1]! - +(m[2] ?? m[3])!, copiedTotal: +m[1]!, addedAll: +m[1]! + +(m[2] ?? m[3])! };
  m = /^\? − (\d+) = (\d+)$/.exec(expr);
  if (m) return { correct: +m[1]! + +m[2]!, copiedTotal: +m[2]! };
  m = /^(\d+) − \? = (\d+)$/.exec(expr);
  if (m) return { correct: +m[1]! - +m[2]!, copiedTotal: +m[2]!, addedAll: +m[1]! + +m[2]! };
  throw new Error(`unknown sentence ${expr}`);
}

describe("the tagged wrong answers", () => {
  it("name 'copied-total' and 'added-all' with the right value beside the right answer, for every sentence shape", () => {
    for (const activity of OPTED_IN) {
      const seen = new Set<string>();
      for (const tier of activity.manifest.tiers as number[]) {
        for (let seed = 1; seed <= 150; seed++) {
          const q = activity.generateQuestion(tier, seed);
          const want = expected(exprOf(q));
          expect(q.correctId, `${activity.manifest.id} ${tier}/${seed} ${exprOf(q)}`).toBe(String(want.correct));
          const ids = q["optionIds"] as string[];
          expect(new Set(ids).size, "distinct options").toBe(ids.length);
          for (const [value, tag] of Object.entries(tagsOf(q))) {
            seen.add(tag);
            expect(value, "a tag never marks the right answer").not.toBe(q.correctId);
            if (tag === "copied-total") expect(Number(value), exprOf(q)).toBe(want.copiedTotal);
            else if (tag === "added-all") expect(Number(value), exprOf(q)).toBe(want.addedAll);
            else throw new Error(`unexpected tag ${tag}`);
            expect(checkOutcome(q, value)).toEqual({ correct: false, misconception: tag });
          }
          if (want.copiedTotal !== undefined && want.copiedTotal !== want.correct) expect(tagsOf(q)[String(want.copiedTotal)], exprOf(q)).toBe("copied-total");
        }
      }
      expect([...seen].sort(), activity.manifest.id).toEqual(TAGS);
    }
  });

  it("keep the right answer the same for the same seed", () => {
    for (const activity of OPTED_IN) {
      for (const tier of activity.manifest.tiers as number[]) {
        for (let seed = 1; seed <= 40; seed++) {
          const q = activity.generateQuestion(tier, seed);
          expect(JSON.stringify(activity.generateQuestion(tier, seed))).toBe(JSON.stringify(q));
        }
      }
    }
  });
});

describe("the strings", () => {
  it("define every reason and rung in English and French, and only those", () => {
    for (const key of KEYS) {
      expect(EN_AL_EQUAL[key], `en ${key}`).toBeTruthy();
      expect(FR_AL_EQUAL[key], `fr ${key}`).toBeTruthy();
    }
    expect(Object.keys(EN_AL_EQUAL).sort()).toEqual([...KEYS].sort());
    expect(Object.keys(FR_AL_EQUAL).sort()).toEqual([...KEYS].sort());
  });

  it("follow the G1 rubric: short sentences, gentle, no 'total', no reason opening with a negative, French at most 30% longer", () => {
    for (const key of KEYS) {
      const en = EN_AL_EQUAL[key]!;
      const fr = FR_AL_EQUAL[key]!;
      for (const text of [en, fr]) {
        for (const sentence of text.split(/(?<=[.!])\s+/)) expect(words(sentence).length, `${key}: ${sentence}`).toBeLessThanOrEqual(8);
        expect(text, key).not.toMatch(/[{=<§\d]/);
      }
      expect(fr.length, `fr ${key} length`).toBeLessThanOrEqual(en.length * 1.3);
      expect(en, `en ${key}`).not.toMatch(/\b(wrong|total|try again|incorrect|mistake|you added|you forgot)\b/i);
      expect(fr, `fr ${key}`).not.toMatch(/\b(faux|fausse|mauvais|mauvaise|erreur|total|réessaie|essaie encore)\b/i);
      expect(en, `en ${key}`).not.toMatch(/^(don't|do not|no|not|never|stop)\b/i);
      expect(fr, `fr ${key}`).not.toMatch(/^(ne|n'|pas|non|jamais|arrête)\b/i);
    }
  });

  it("climb from the meaning of equal, to working out one side, to matching the other, and never name an answer", () => {
    expect(EN_AL_EQUAL["hint.equal.1"]).toMatch(/^picture a balance\./i);
    expect(FR_AL_EQUAL["hint.equal.1"]).toMatch(/^imagine une balance\./i);
    expect(EN_AL_EQUAL["hint.equal.2"]).toMatch(/work out/i);
    expect(EN_AL_EQUAL["hint.equal.3"]).toMatch(/other side/i);
    expect(new Set([1, 2, 3].map((n) => EN_AL_EQUAL[`hint.equal.${n}`])).size).toBe(3);
  });

  it("word the rungs and reasons clearly (language editor, round 2): no '?.', action first, active French", () => {
    for (const text of [...Object.values(EN_AL_EQUAL), ...Object.values(FR_AL_EQUAL)]) expect(text).not.toMatch(/\?\./);
    expect(EN_AL_EQUAL["reason.added-all"]).toMatch(/^Add each side on its own\./);
    expect(FR_AL_EQUAL["reason.added-all"]).toMatch(/^Additionne chaque côté séparément\./);
    expect(FR_AL_EQUAL["hint.equal.3"]).toBe("Rends l'autre côté pareil.");
    expect(FR_AL_EQUAL["reason.copied-total"]).toBe("Ça correspond à un côté. Rends l'autre pareil.");
  });
});

describe("the hint hook", () => {
  it("maps a balance or missing-number question and the tries to hint.equal.<1..3>", () => {
    const t = (() => "") as never;
    for (const promptKey of ["eqBalance", "missing"]) {
      expect([1, 2, 3, 6].map((n) => equalHint({ promptKey } as never, n, t))).toEqual(["hint.equal.1", "hint.equal.2", "hint.equal.3", "hint.equal.3"]);
      expect(equalHint({ promptKey } as never, 0, t)).toBeUndefined();
    }
    for (const promptKey of ["eqTf", "eqSorter", "seqNext", "machOut"]) expect(equalHint({ promptKey } as never, 1, t)).toBeUndefined();
  });
});

describe("the opted-in games", () => {
  it("show the reason for each tagged slip and the three-rung hint, in English and French", () => {
    for (const activity of OPTED_IN) {
      const shown = new Set<string>();
      for (let seed = 1; seed <= 80 && shown.size < 2; seed++) {
        const q = activity.generateQuestion(1, seed);
        for (const [lang, strings] of [["en", EN_AL_EQUAL], ["fr", FR_AL_EQUAL]] as const) {
          const ui = uiOf(activity, q, lang);
          for (const n of [1, 2, 3]) expect(ui[`hint.${n}`], `${activity.manifest.id} ${lang} ${n}`).toBe(strings[`hint.equal.${n}`]);
          expect(ui["help"]).toBeTruthy();
          for (const [value, tag] of Object.entries(tagsOf(q))) expect(reasonForAnswer(ui, value), `${activity.manifest.id} ${lang} ${tag}`).toBe(strings[`reason.${tag}`]);
        }
        for (const tag of Object.values(tagsOf(q))) shown.add(tag);
      }
      expect([...shown].sort(), activity.manifest.id).toEqual(TAGS);
    }
  });
});
