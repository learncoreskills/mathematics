import { describe, expect, it } from "vitest";

import areaBuilder from "../../islands/operations/activities/area-model-builder/index.js";
import areaModel from "../../islands/operations/activities/area-model-multiplier/index.js";
import gridBuilder from "../../islands/operations/activities/grid-method-builder/index.js";
import gridTiles from "../../islands/operations/activities/grid-method-tiles/index.js";
import sumRace from "../../islands/operations/activities/partial-products-sum-race/index.js";
import { checkOutcome } from "./defineGame.js";
import { reasonForAnswer } from "./feedback.js";
import { multHint } from "./operonHints.js";
import { EN_OP_MULT, FR_OP_MULT } from "./strings-op.js";

// F-2026-12-18-0602: the multi-digit multiplication games name the slips a child makes. A "split into parts" question
// offers the parts with no place shift, the whole product as one block, and the parts in the wrong order; a typed
// 2-digit by 2-digit product offers the answer with the tens partial product left out. Each opted-in game shows a
// reason for each slip and a three-step hint.

const PARTS = [areaModel, gridBuilder] as const;
const CALC = [sumRace] as const;
const PART_TAGS = ["no-place-shift", "one-product-only", "parts-swapped"] as const;
const CALC_TAG = "missing-tens-partial";
const REASONS = [...PART_TAGS, CALC_TAG].map((t) => `reason.${t}`);
// F-2026-12-18-1104: a two-digit second number is the one split, so its first rung names it (`hint.multPartials.1.second`).
const HINTS = [...["multPartials", "multCalc"].flatMap((k) => [1, 2, 3].map((n) => `hint.${k}.${n}`)), "hint.multPartials.1.second"];
// F-2026-12-18-1105: the times-a-multiple-of-ten and written two-digit-by-one-digit games share this bundle (tested in operonTens / operonWritten).
const OTHER_GAMES = ["reason.dropped-zero", "reason.extra-zero", "reason.forgot-carry", "reason.carry-added-before-multiplying", ...[1, 2, 3].flatMap((n) => [`hint.multTens.${n}`, `hint.multWritten.${n}`])];
const KEYS = [...REASONS, ...HINTS];
const SEEDS = 40;
const words = (s: string): string[] => s.match(/[\p{L}\p{N}']+/gu) ?? [];

type Q = ReturnType<typeof areaModel.generateQuestion>;
type Scene = { scene: { ui: Record<string, string> } };
const uiOf = (activity: typeof areaModel, q: Q, lang: "en" | "fr"): Record<string, string> =>
  (activity.toPresentation!(q, lang).presentation as unknown as Scene).scene.ui;
const tagsOf = (q: Q): Record<string, string> => (q["misconception"] as Record<string, string> | undefined) ?? {};

/** [a, b] read from the shown "a × b" (the pick's vars or the keypad's expression). */
function factOf(q: Q): [number, number] {
  const shown = JSON.stringify(q);
  const m = /(\d+) × (\d+)/.exec(shown);
  if (m === null) throw new Error(`no fact in ${shown}`);
  return [Number(m[1]), Number(m[2])];
}

const partsOf = (n: number): number[] => String(n).split("").map((ch, i, all) => Number(ch) * 10 ** (all.length - 1 - i)).filter((v) => v > 0);

/** The three "split into parts" slips, rebuilt from the numbers alone (not from operon.ts). */
function partSlips(a: number, b: number): { right: string; slips: [string, string][] } {
  const oneDigit = b < 10;
  const rightParts = oneDigit ? partsOf(a).map((p) => p * b) : partsOf(b).map((p) => p * a);
  const unshift = (p: number): number => (p >= 10 ? p / 10 : p);
  const shifted = (oneDigit ? partsOf(a).map((p) => unshift(p) * b) : partsOf(b).map((p) => unshift(p) * a)).join(" + ");
  const swapped = [...rightParts].reverse().map((v, i) => (i === 0 ? v : Math.round(v / 10) || 1)).join(" + ");
  return { right: rightParts.join(" + "), slips: [[shifted, "no-place-shift"], [String(a * b), "one-product-only"], [swapped, "parts-swapped"]] };
}

function eachQuestion(activities: readonly (typeof areaModel)[], visit: (q: Q, id: string) => void, seeds = SEEDS): void {
  for (const activity of activities) {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= seeds; seed++) visit(activity.generateQuestion(tier, seed), `${activity.manifest.id} ${tier}/${seed}`);
    }
  }
}

describe("the tagged wrong answers: split into parts", () => {
  it("name the no-place-shift, one-product-only and parts-swapped slips beside the right answer", () => {
    const seen = new Set<string>();
    eachQuestion(PARTS, (q, id) => {
      const [a, b] = factOf(q);
      const { right, slips } = partSlips(a, b);
      const ids = q["optionIds"] as string[];
      const tags = tagsOf(q);
      expect(q.correctId, id).toBe(right);
      expect(ids, id).toContain(right);
      expect(new Set(ids).size, `${id} distinct options`).toBe(ids.length);
      // every slip that is a real, different option carries exactly its own tag; the earlier slip wins a shared value
      const claimed = new Set<string>([right]);
      for (const [value, tag] of slips) {
        if (claimed.has(value)) continue;
        claimed.add(value);
        if (!ids.includes(value)) continue;
        expect(tags[value], `${id} ${tag}`).toBe(tag);
      }
      for (const [value, tag] of Object.entries(tags)) {
        seen.add(tag);
        expect(ids, `${id} tagged ${value} is an option`).toContain(value);
        expect(value, `${id} a tag never marks the right answer`).not.toBe(right);
        expect(slips.some(([v, t]) => v === value && t === tag), `${id} ${tag} is ${value}`).toBe(true);
        expect(checkOutcome(q, value), id).toEqual({ correct: false, misconception: tag });
      }
      // one tag per answer, so no two slips are the same option
      expect(new Set(Object.keys(tags)).size).toBe(Object.keys(tags).length);
    });
    expect([...seen].sort()).toEqual([...PART_TAGS].sort());
  });

  it("tag at least two slips on most questions (the three decoys are all offered)", () => {
    let withTwo = 0;
    let total = 0;
    eachQuestion(PARTS, (q) => {
      total += 1;
      if (Object.keys(tagsOf(q)).length >= 2) withTwo += 1;
    });
    expect(withTwo / total).toBeGreaterThan(0.9);
  });
});

describe("the tagged wrong answers: typed product", () => {
  it("offer the answer without the tens partial product as 'missing-tens-partial'", () => {
    let count = 0;
    eachQuestion(CALC, (q, id) => {
      const [a, b] = factOf(q);
      const ids = q["optionIds"] as string[];
      const tags = tagsOf(q);
      expect(q.correctId, id).toBe(String(a * b));
      expect(ids, id).toContain(q.correctId);
      expect(new Set(ids).size, `${id} distinct options`).toBe(ids.length);
      for (const [value, tag] of Object.entries(tags)) {
        expect(tag, id).toBe(CALC_TAG);
        expect(Number(value), id).toBe(a * (b % 10));
        expect(value, `${id} a tag never marks the right answer`).not.toBe(q.correctId);
        expect(ids, `${id} tagged ${value} is an option`).toContain(value);
        expect(checkOutcome(q, value), id).toEqual({ correct: false, misconception: CALC_TAG });
        count += 1;
      }
      // the slip is a real option whenever the ones digit is not 0 (then the ones partial product is 0, no slip to name)
      if (b % 10 !== 0) expect(tags[String(a * (b % 10))], id).toBe(CALC_TAG);
      else expect(Object.keys(tags), id).toEqual([]);
    });
    expect(count).toBeGreaterThan(20);
  });

  it("keep the right answer the same for the same seed (the key does not move)", () => {
    eachQuestion([...PARTS, ...CALC, gridTiles], (q, id) => {
      expect(q.correctId, id).toBeTruthy();
    }, 10);
    for (const activity of [...PARTS, ...CALC]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        expect(JSON.stringify(activity.generateQuestion(1, seed))).toBe(JSON.stringify(activity.generateQuestion(1, seed)));
      }
    }
  });
});

describe("the strings", () => {
  it("define every reason and rung in English and French, and only those", () => {
    for (const key of KEYS) {
      expect(EN_OP_MULT[key], `en ${key}`).toBeTruthy();
      expect(FR_OP_MULT[key], `fr ${key}`).toBeTruthy();
    }
    expect(Object.keys(EN_OP_MULT).sort()).toEqual([...KEYS, ...OTHER_GAMES].sort());
    expect(Object.keys(FR_OP_MULT).sort()).toEqual([...KEYS, ...OTHER_GAMES].sort());
  });

  it("follow the rubric: short, gentle, no reason opening with a negative word, French at most 30% longer", () => {
    for (const key of KEYS) {
      const en = EN_OP_MULT[key]!;
      const fr = FR_OP_MULT[key]!;
      expect(words(en).length, `en ${key}`).toBeLessThanOrEqual(10);
      expect(words(fr).length, `fr ${key}`).toBeLessThanOrEqual(Math.floor(words(en).length * 1.3));
      expect(fr.length, `fr ${key} length`).toBeLessThanOrEqual(en.length * 1.3);
      expect(en, `en ${key}`).not.toMatch(/\b(wrong|total|try again|incorrect|mistake|you added|you forgot|time|hurry|quick|fast|lose|lost)\b/i);
      expect(fr, `fr ${key}`).not.toMatch(/\b(faux|fausse|mauvais|mauvaise|erreur|total|réessaie|essaie encore|temps|vite|perdu)\b/i);
      expect(en, `en ${key}`).not.toMatch(/^(don't|do not|no|not|never|stop)\b/i);
      expect(fr, `fr ${key}`).not.toMatch(/^(ne|n'|pas|non|jamais|arrête)\b/i);
      expect(en + fr, key).not.toMatch(/[{=]/);
    }
  });

  it("climb from splitting, to one product per part, to adding, and never give a number", () => {
    expect(EN_OP_MULT["hint.multPartials.1"]).toMatch(/split/i);
    expect(EN_OP_MULT["hint.multPartials.2"]).toMatch(/each part/i);
    expect(EN_OP_MULT["hint.multPartials.3"]).toMatch(/then add/i);
    expect(EN_OP_MULT["hint.multCalc.1"]).toMatch(/tens and ones/i);
    expect(EN_OP_MULT["hint.multCalc.2"]).toMatch(/two products/i);
    expect(EN_OP_MULT["hint.multCalc.3"]).toMatch(/add both products/i);
    for (const k of ["multPartials", "multCalc"]) expect(new Set([1, 2, 3].map((n) => EN_OP_MULT[`hint.${k}.${n}`])).size).toBe(3);
    expect(EN_OP_MULT["hint.multPartials.1.second"]).toMatch(/split the second number/i);
    expect(FR_OP_MULT["hint.multPartials.1.second"]).toMatch(/deuxième nombre/i);
    for (const key of KEYS) expect(EN_OP_MULT[key], key).not.toMatch(/\d/);
    for (const key of KEYS) expect(FR_OP_MULT[key], key).not.toMatch(/\d/);
  });
});

// F-2026-12-18-1104 (reviewer wording of F-2026-12-18-9201)
describe("the partial-products wording", () => {
  it("names the place value for the shifted slip, and the tens product for the missing one, in both languages", () => {
    expect(EN_OP_MULT["reason.no-place-shift"]).toMatch(/place value/i);
    expect(FR_OP_MULT["reason.no-place-shift"]).toMatch(/valeur de rang/i);
    expect(EN_OP_MULT["reason.no-place-shift"]).not.toMatch(/tens/i);
    expect(EN_OP_MULT["reason.missing-tens-partial"]).toMatch(/tens product is missing/i);
    expect(FR_OP_MULT["reason.missing-tens-partial"]).toMatch(/manque le produit des dizaines/i);
    expect(FR_OP_MULT["hint.multPartials.1"]).toBe("Décompose le nombre selon la valeur des chiffres.");
  });

  it("opens the split hint on the second number when it has two digits, and on the number otherwise", () => {
    const t = (() => "") as never;
    const q = (x: string): never => ({ promptKey: "multPartials", vars: { x } }) as never;
    expect(multHint(q("23 × 45"), 1, t)).toBe("hint.multPartials.1.second");
    expect(multHint(q("123 × 4"), 1, t)).toBe("hint.multPartials.1");
    expect(multHint(q("23 × 45"), 2, t)).toBe("hint.multPartials.2");
    expect(multHint({ promptKey: "multCalc", vars: { x: "23 × 45" } } as never, 1, t)).toBe("hint.multCalc.1");
  });
});

describe("the hint hook", () => {
  it("maps a multiplication question and the tries to hint.<promptKey>.<1..3>", () => {
    const t = (() => "") as never;
    for (const promptKey of ["multPartials", "multCalc"]) {
      expect([1, 2, 3, 6].map((n) => multHint({ promptKey } as never, n, t))).toEqual([1, 2, 3, 3].map((n) => `hint.${promptKey}.${n}`));
      expect(multHint({ promptKey } as never, 0, t)).toBeUndefined();
    }
    for (const promptKey of ["multPartialWhy", "tableType", "colAdd"]) expect(multHint({ promptKey } as never, 1, t)).toBeUndefined();
  });
});

describe("the opted-in games", () => {
  it("show the reason for each tagged slip and the three-rung hint, in English and French", () => {
    for (const [activity, kind, tags] of [
      [areaModel, "multPartials", PART_TAGS],
      [gridBuilder, "multPartials", PART_TAGS],
      [sumRace, "multCalc", [CALC_TAG]],
    ] as const) {
      const shown = new Set<string>();
      for (let seed = 1; seed <= 80; seed++) {
        const q = activity.generateQuestion(1, seed);
        for (const [lang, strings] of [["en", EN_OP_MULT], ["fr", FR_OP_MULT]] as const) {
          const ui = uiOf(activity, q, lang);
          const second = kind === "multPartials" && factOf(q)[1] >= 10;
          for (const n of [1, 2, 3]) expect(ui[`hint.${n}`], `${activity.manifest.id} ${lang} ${n}`).toBe(strings[`hint.${kind}.${n}${second && n === 1 ? ".second" : ""}`]);
          expect(ui["help"]).toBeTruthy();
          for (const [value, tag] of Object.entries(tagsOf(q))) {
            expect(reasonForAnswer(ui, value), `${activity.manifest.id} ${lang} ${tag}`).toBe(strings[`reason.${tag}`]);
          }
        }
        for (const tag of Object.values(tagsOf(q))) shown.add(tag);
      }
      expect([...shown].sort(), activity.manifest.id).toEqual([...tags].sort());
    }
  });

  it("give an untagged wrong answer the hint and no reason", () => {
    const q = sumRace.generateQuestion(1, 3);
    const tags = tagsOf(q);
    let other = Number(q.correctId) + 1;
    while (String(other) in tags) other += 1;
    expect(reasonForAnswer(uiOf(sumRace, q, "en"), String(other))).toBeUndefined();
  });

  it("leave a game on the same questions that did not opt in without hints or reasons", () => {
    const q = areaBuilder.generateQuestion(1, 3);
    expect(Object.keys(uiOf(areaBuilder, q, "en")).filter((k) => /^(hint|reason)/.test(k))).toEqual([]);
  });
});
