import { describe, expect, it } from "vitest";

import splitAndMultiplyBuilder from "../../islands/operations/activities/split-and-multiply-builder/index.js";
import threeFactorShortcut from "../../islands/operations/activities/three-factor-shortcut/index.js";
import { checkOutcome } from "./defineGame.js";
import { reasonForAnswer } from "./feedback.js";
import { lawHint, lawWrongReason } from "./operonHints.js";
import { EN_OP_LAW, FR_OP_LAW } from "./strings-op.js";

// F-2026-12-18-1101: the distributive game (a x (b + c) = ?) names the three slips a child makes (the brackets left out, one
// product alone, the three numbers added), shows a gentle reason for each in EN and FR, and gives a three-rung hint ladder
// (concrete -> pictorial -> abstract) that never gives the answer.

const TAGS = ["bracket-ignored", "one-product-only", "added-instead"] as const;
const SEEDS = 60;
const t = (() => "") as never;
const words = (s: string): string[] => s.match(/[\p{L}\p{N}']+/gu) ?? [];

type Activity = typeof splitAndMultiplyBuilder;
type Q = ReturnType<Activity["generateQuestion"]>;
type Scene = { scene: { ui: Record<string, string> } };
const uiOf = (q: Q, lang: "en" | "fr"): Record<string, string> => (splitAndMultiplyBuilder.toPresentation!(q, lang).presentation as unknown as Scene).scene.ui;
const tagsOf = (q: Q): Record<string, string> => (q["misconception"] as Record<string, string> | undefined) ?? {};

function* questions(): Generator<{ q: Q; where: string }> {
  for (const tier of splitAndMultiplyBuilder.manifest.tiers as number[]) {
    for (let seed = 1; seed <= SEEDS; seed++) yield { q: splitAndMultiplyBuilder.generateQuestion(tier, seed), where: `tier ${tier} seed ${seed}` };
  }
}

/** The numbers of a x (b + c), read from the shown sentence alone. */
function numbersOf(q: Q): { a: number; b: number; c: number } {
  const m = /(\d+) × \((\d+) \+ (\d+)\) = \?/.exec(JSON.stringify(q));
  if (m === null) throw new Error(`no a x (b + c) sentence in ${JSON.stringify(q)}`);
  return { a: Number(m[1]), b: Number(m[2]), c: Number(m[3]) };
}

describe("the tagged slips: a x (b + c)", () => {
  it("tags the brackets-left-out, one-product and added-up decoys, each an option and each wrong", () => {
    const seen = new Set<string>();
    const oneProduct = new Set<string>();
    for (const { q, where } of questions()) {
      const { a, b, c } = numbersOf(q);
      const right = a * (b + c);
      const tags = tagsOf(q);
      expect(q.correctId, where).toBe(String(right));
      expect(tags[String(a * b + c)], `${where} a x b + c`).toBe("bracket-ignored");
      expect(tags[String(a + b + c)], `${where} a + b + c`).toBe("added-instead");
      const others = Object.entries(tags).filter(([, tag]) => tag === "one-product-only");
      expect(others.length, `${where} one-product slip`).toBe(1);
      const [value] = others[0]!;
      expect([String(a * b), String(a * c)], `${where} one-product value`).toContain(value);
      oneProduct.add(value === String(a * b) ? "ab" : "ac");
      expect(Object.keys(tags).length, `${where} tagged answers`).toBe(3);
      const ids = q["optionIds"] as string[];
      expect(new Set(ids).size, `${where} distinct options`).toBe(ids.length);
      for (const [answer, tag] of Object.entries(tags)) {
        seen.add(tag);
        expect(ids, `${where} ${tag} is an option`).toContain(answer);
        expect(answer, `${where} ${tag} is not the right answer`).not.toBe(String(right));
        expect(checkOutcome(q, answer), where).toEqual({ correct: false, misconception: tag });
      }
    }
    expect([...seen].sort()).toEqual([...TAGS].sort());
    expect([...oneProduct].sort(), "both a x b alone and a x c alone are rolled").toEqual(["ab", "ac"]);
  });

  it("keeps every slip clearly different from the others and from the right answer (the added sum never equals the bracket-ignored value)", () => {
    for (const { q, where } of questions()) {
      const { a, b, c } = numbersOf(q);
      expect(b, `${where} b and c differ`).not.toBe(c);
      const values = [a * b, a * c, a * b + c, a + b + c, a * (b + c)];
      expect(new Set(values).size, `${where} ${values.join(", ")}`).toBe(values.length);
      expect(a + b + c, where).not.toBe(a * b + c);
    }
  });

  it("is the same question for the same seed", () => {
    for (const seed of [1, 9, 33]) {
      expect(JSON.stringify(splitAndMultiplyBuilder.generateQuestion(2, seed))).toBe(JSON.stringify(splitAndMultiplyBuilder.generateQuestion(2, seed)));
    }
  });
});

describe("the reasons and the ladder in the distributive game", () => {
  it("show the reason for each tagged slip, in English and French", () => {
    const shown = new Set<string>();
    for (const { q, where } of questions()) {
      for (const [lang, strings] of [["en", EN_OP_LAW], ["fr", FR_OP_LAW]] as const) {
        const ui = uiOf(q, lang);
        for (const [value, tag] of Object.entries(tagsOf(q))) {
          shown.add(tag);
          expect(reasonForAnswer(ui, value), `${where} ${lang} ${tag}`).toBe(strings[`reason.lawDistrib.${tag}`]);
        }
      }
    }
    expect([...shown].sort()).toEqual([...TAGS].sort());
  });

  it("does not reuse the three-factor wording for added-instead", () => {
    expect(EN_OP_LAW["reason.lawDistrib.added-instead"]).toBeTruthy();
    expect(EN_OP_LAW["reason.lawDistrib.added-instead"]).not.toBe(EN_OP_LAW["reason.added-instead"]);
    expect(FR_OP_LAW["reason.lawDistrib.added-instead"]).not.toBe(FR_OP_LAW["reason.added-instead"]);
    let checked = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
      const q = threeFactorShortcut.generateQuestion(1, seed);
      const tag = Object.entries((q["misconception"] as Record<string, string> | undefined) ?? {}).find(([, v]) => v === "added-instead");
      if (tag === undefined) continue;
      checked += 1;
      expect(lawWrongReason(q, tag[0], t), `seed ${seed}`).toBeUndefined();
    }
    expect(checked, "three-factor questions that name added-instead").toBeGreaterThan(0);
  });

  it("the reason hook points only a tagged distributive answer at its own reason", () => {
    const q = { promptKey: "lawDistrib", misconception: { "17": "bracket-ignored", "9": "added-instead" } } as never;
    expect(lawWrongReason(q, "17", t)).toBe("reason.lawDistrib.bracket-ignored");
    expect(lawWrongReason(q, "9", t)).toBe("reason.lawDistrib.added-instead");
    expect(lawWrongReason(q, "5", t)).toBeUndefined();
    expect(lawWrongReason({ promptKey: "lawDistrib" } as never, "17", t)).toBeUndefined();
  });

  it("show hint.1 to hint.3 for the distributive kind, in both languages, and a help label", () => {
    for (const seed of [3, 4, 5]) {
      const q = splitAndMultiplyBuilder.generateQuestion(1, seed);
      for (const [lang, strings] of [["en", EN_OP_LAW], ["fr", FR_OP_LAW]] as const) {
        const ui = uiOf(q, lang);
        for (const n of [1, 2, 3]) expect(ui[`hint.${n}`], `${lang} ${n}`).toBe(strings[`hint.lawDistrib.${n}`]);
        expect(ui["help"]).toBeTruthy();
      }
    }
  });

  it("after a wrong answer, a second wrong answer shows the same ladder, and the right answer is still right", () => {
    const q = splitAndMultiplyBuilder.generateQuestion(2, 6);
    const wrong = (q["optionIds"] as string[]).filter((o) => o !== q.correctId);
    expect(checkOutcome(q, wrong[0]!).correct).toBe(false);
    expect(checkOutcome(q, wrong[1]!).correct).toBe(false);
    expect(lawHint(q, 2, t)).toBe("hint.lawDistrib.2");
    expect(uiOf(q, "en")["hint.2"]).toBe(EN_OP_LAW["hint.lawDistrib.2"]);
    expect(checkOutcome(q, q.correctId!).correct).toBe(true);
  });

  it("the hint hook climbs three rungs and stays on the last for the distributive kind", () => {
    expect(lawHint({ promptKey: "lawDistrib" } as never, 0, t)).toBeUndefined();
    expect([1, 2, 3, 4, 9].map((n) => lawHint({ promptKey: "lawDistrib" } as never, n, t))).toEqual([1, 2, 3, 3, 3].map((n) => `hint.lawDistrib.${n}`));
  });
});

describe("the distributive strings", () => {
  const KEYS = [...TAGS.map((tag) => `reason.lawDistrib.${tag}`), ...[1, 2, 3].map((n) => `hint.lawDistrib.${n}`)];

  it("exist in English and French", () => {
    for (const key of KEYS) {
      expect(EN_OP_LAW[key], `en ${key}`).toBeTruthy();
      expect(FR_OP_LAW[key], `fr ${key}`).toBeTruthy();
      expect(FR_OP_LAW[key], `fr ${key} is not the English text`).not.toBe(EN_OP_LAW[key]);
    }
  });

  it("are short, gentle, name no answer, have no time or loss words, and the French is at most 30% longer", () => {
    for (const key of KEYS) {
      const en = EN_OP_LAW[key]!;
      const fr = FR_OP_LAW[key]!;
      expect(words(en).length, `en ${key}`).toBeLessThanOrEqual(10);
      expect(words(fr).length, `fr ${key}`).toBeLessThanOrEqual(Math.floor(words(en).length * 1.3));
      expect(fr.length, `fr ${key} length`).toBeLessThanOrEqual(en.length * 1.3);
      expect(en, `en ${key}`).not.toMatch(/^(no|not|never|don't|do not|stop|wrong)\b|\b(wrong|incorrect|mistake|try again|hurry|quick|fast|seconds?|time|lose|lost|total)\b/i);
      expect(fr, `fr ${key}`).not.toMatch(/^(non|ne|n'|pas|jamais|arrête|faux)\b|\b(faux|fausse|mauvais|mauvaise|erreur|réessaie|essaie encore|vite|rapide|secondes?|temps|perdu|total)\b/i);
      expect(en, `en ${key}`).not.toMatch(/[{}=\d]/);
      expect(fr, `fr ${key}`).not.toMatch(/[{}=\d]/);
    }
  });

  it("climb concrete, then pictorial, then abstract, and the three rungs differ", () => {
    expect(EN_OP_LAW["hint.lawDistrib.1"]).toMatch(/dots/i);
    expect(EN_OP_LAW["hint.lawDistrib.2"]).toMatch(/block/i);
    expect(EN_OP_LAW["hint.lawDistrib.3"]).toMatch(/outside.*each.*inside/i);
    expect(FR_OP_LAW["hint.lawDistrib.1"]).toMatch(/points/i);
    expect(FR_OP_LAW["hint.lawDistrib.2"]).toMatch(/bloc/i);
    // the French names the outside number the same way in the hint and the reason, as the English does
    expect(FR_OP_LAW["hint.lawDistrib.3"]).toMatch(/à l'extérieur/i);
    expect(FR_OP_LAW["reason.lawDistrib.added-instead"]).toMatch(/à l'extérieur/i);
    expect(FR_OP_LAW["hint.lawDistrib.3"]!.length).toBeLessThanOrEqual(EN_OP_LAW["hint.lawDistrib.3"]!.length * 1.3);
    expect(EN_OP_LAW["reason.lawDistrib.bracket-ignored"]).toMatch(/both numbers/i);
    expect(EN_OP_LAW["reason.lawDistrib.one-product-only"]).toMatch(/each number/i);
    expect(new Set([1, 2, 3].map((n) => EN_OP_LAW[`hint.lawDistrib.${n}`])).size).toBe(3);
    expect(new Set([1, 2, 3].map((n) => FR_OP_LAW[`hint.lawDistrib.${n}`])).size).toBe(3);
    expect(new Set(TAGS.map((tag) => EN_OP_LAW[`reason.lawDistrib.${tag}`])).size).toBe(3);
  });
});
