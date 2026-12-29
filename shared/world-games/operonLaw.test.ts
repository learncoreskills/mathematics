import { describe, expect, it } from "vitest";

import regroupFactorsRace from "../../islands/operations/activities/regroup-factors-race/index.js";
import splitAndMultiply from "../../islands/operations/activities/split-and-multiply/index.js";
import threeFactorShortcut from "../../islands/operations/activities/three-factor-shortcut/index.js";
import { checkOutcome } from "./defineGame.js";
import { reasonForAnswer } from "./feedback.js";
import { rollOperon } from "./operon.js";
import { lawHint } from "./operonHints.js";
import { EN_OP_LAW, FR_OP_LAW } from "./strings-op.js";

// F-2026-12-18-0801: the split-a-number game (a x (10t + o) = a x 10t + a x ?) and the three-factor game (p x q x c with a
// friendly pair) name the slips a child makes, show a gentle reason for each in EN and FR, and give a three-rung hint ladder
// (concrete -> pictorial -> abstract) that never gives the answer.
// regroup-factors-race rolls the same three-factor questions; it has not opted in, so it stays without reasons and hints.

const SPLIT_TAGS = ["partial-product-slip", "whole-kept", "part-repeated"] as const;
const THREE_TAGS = ["pair-only", "added-instead", "dropped-zero"] as const;
const KEYS = [
  ...[...SPLIT_TAGS, ...THREE_TAGS].map((t) => `reason.${t}`),
  ...["lawSplit", "lawThree", "lawDistrib"].flatMap((k) => [1, 2, 3].map((n) => `hint.${k}.${n}`)),
  // F-2026-12-18-1101: the distributive game's reasons are worded per tag (see operonDistrib.test.ts)
  ...["bracket-ignored", "one-product-only", "added-instead"].map((t) => `reason.lawDistrib.${t}`),
  // F-2026-12-18-9501: a dropped zero after the pair that makes a hundred is two places short
  "reason.lawThree.dropped-zero-hundred",
];
const SEEDS = 60;
const t = (() => "") as never;
const words = (s: string): string[] => s.match(/[\p{L}\p{N}']+/gu) ?? [];

type Activity = typeof splitAndMultiply;
type Q = ReturnType<Activity["generateQuestion"]>;
type Scene = { scene: { ui: Record<string, string> } };
const uiOf = (activity: Activity, q: Q, lang: "en" | "fr"): Record<string, string> =>
  (activity.toPresentation!(q, lang).presentation as unknown as Scene).scene.ui;
const tagsOf = (q: Q): Record<string, string> => (q["misconception"] as Record<string, string> | undefined) ?? {};

function* questions(activity: Activity): Generator<{ q: Q; where: string }> {
  for (const tier of activity.manifest.tiers as number[]) {
    for (let seed = 1; seed <= SEEDS; seed++) yield { q: activity.generateQuestion(tier, seed), where: `${activity.manifest.id} tier ${tier} seed ${seed}` };
  }
}

/** One tag per wrong number: when two slips write the same number the first one listed names it; the right answer is never tagged. */
function firstWins(slips: [number, string][], right: number): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [value, tag] of slips) {
    if (value !== right && out[String(value)] === undefined) out[String(value)] = tag;
  }
  return out;
}

/** The split slips, rebuilt from the shown sentence alone: a x (10t + o) = a x 10t + a x ?, the blank is o. */
function splitExpected(q: Q): { right: number; tags: Record<string, string>; ones: number } {
  const m = /(\d+) × (\d+) = \1 × (\d+) \+ \1 × \?/.exec(JSON.stringify(q));
  if (m === null) throw new Error(`no split sentence in ${JSON.stringify(q)}`);
  const a = Number(m[1]);
  const whole = Number(m[2]);
  const tens = Number(m[3]);
  const o = whole - tens;
  const tags = firstWins([[a * o, "partial-product-slip"], [whole, "whole-kept"], [tens, "part-repeated"]], o);
  return { right: o, tags, ones: o };
}

// F-2026-12-18-9501: G3 uses only these pairs; 5 x 20 and 4 x 25 are G4 work, so the oracle no longer knows them.
const PAIRS: [number, number][] = [[2, 5], [4, 5], [2, 50]];
const stripZeros = (n: number): number => {
  let v = n;
  while (v % 10 === 0) v /= 10;
  return v;
};

/** The three-factor slips, rebuilt from the shown product alone: find the friendly pair, the rest is the third number. */
function threeExpected(q: Q): { right: number; tags: Record<string, string> } {
  const m = /(\d+) × (\d+) × (\d+) = \?/.exec(JSON.stringify(q));
  if (m === null) throw new Error(`no three-factor product in ${JSON.stringify(q)}`);
  const nums = [Number(m[1]), Number(m[2]), Number(m[3])];
  for (const [p, qq] of PAIRS) {
    const rest = [...nums];
    for (const n of [p, qq]) {
      const at = rest.indexOf(n);
      if (at < 0) break;
      rest.splice(at, 1);
    }
    if (rest.length !== 1 || rest[0]! < 3 || rest[0]! > 9) continue;
    const c = rest[0]!;
    const right = p * qq * c;
    return { right, tags: firstWins([[p * qq, "pair-only"], [p + qq + c, "added-instead"], [stripZeros(p * qq) * c, "dropped-zero"]], right) };
  }
  throw new Error(`no friendly pair in ${nums.join(" x ")}`);
}

describe("the oracle itself", () => {
  it("rebuilds the slips for a known question", () => {
    // 6 x 24 = 6 x 20 + 6 x ?  -> blank 4; 24 is the whole number and also 6 x 4 (the first slip names it), 20 the tens again
    expect(firstWins([[24, "partial-product-slip"], [24, "whole-kept"], [20, "part-repeated"]], 4)).toEqual({ "24": "partial-product-slip", "20": "part-repeated" });
    // 4 x 5 x 3: pair 20, third 3 -> 60; pair-only 20, added 12, dropped zero 2 x 3 = 6
    expect(firstWins([[20, "pair-only"], [12, "added-instead"], [6, "dropped-zero"]], 60)).toEqual({ "20": "pair-only", "12": "added-instead", "6": "dropped-zero" });
    expect(stripZeros(100)).toBe(1);
    expect(stripZeros(20)).toBe(2);
  });
});

describe("the tagged slips: split a number", () => {
  it("tags exactly the ones-product, whole-number and tens-again decoys, each an option and each wrong", () => {
    const seen = new Set<string>();
    for (const { q, where } of questions(splitAndMultiply)) {
      const { right, tags } = splitExpected(q);
      const ids = q["optionIds"] as string[];
      expect(q.correctId, where).toBe(String(right));
      expect(tagsOf(q), where).toEqual(tags);
      expect(new Set(ids).size, `${where} distinct options`).toBe(ids.length);
      for (const [value, tag] of Object.entries(tags)) {
        seen.add(tag);
        expect(ids, `${where} ${tag} is an option`).toContain(value);
        expect(checkOutcome(q, value), where).toEqual({ correct: false, misconception: tag });
      }
    }
    expect([...seen].sort()).toEqual([...SPLIT_TAGS].sort());
  });

  it("names two or more slips on most questions", () => {
    let withTwo = 0;
    let total = 0;
    for (const { q } of questions(splitAndMultiply)) {
      total += 1;
      if (Object.keys(tagsOf(q)).length >= 2) withTwo += 1;
    }
    expect(withTwo / total).toBeGreaterThan(0.9);
  });
});

describe("the tagged slips: three factors", () => {
  it("tags exactly the pair-only, added-instead and dropped-zero decoys, each an option and each wrong", () => {
    const seen = new Set<string>();
    for (const { q, where } of questions(threeFactorShortcut)) {
      const { right, tags } = threeExpected(q);
      const ids = q["optionIds"] as string[];
      expect(q.correctId, where).toBe(String(right));
      expect(tagsOf(q), where).toEqual(tags);
      expect(new Set(ids).size, `${where} distinct options`).toBe(ids.length);
      for (const [value, tag] of Object.entries(tags)) {
        seen.add(tag);
        expect(ids, `${where} ${tag} is an option`).toContain(value);
        expect(checkOutcome(q, value), where).toEqual({ correct: false, misconception: tag });
      }
    }
    expect([...seen].sort()).toEqual([...THREE_TAGS].sort());
  });

  it("names two or more slips on most questions", () => {
    let withTwo = 0;
    let total = 0;
    for (const { q } of questions(threeFactorShortcut)) {
      total += 1;
      if (Object.keys(tagsOf(q)).length >= 2) withTwo += 1;
    }
    expect(withTwo / total).toBeGreaterThan(0.8);
  });

  it("keeps regroup-factors-race on the same right answers, with no reason and no hint (it has not opted in)", () => {
    for (const { q, where } of questions(regroupFactorsRace as unknown as Activity)) {
      const { right, tags } = threeExpected(q);
      expect(q.correctId, where).toBe(String(right));
      expect(tagsOf(q), where).toEqual(tags);
      for (const lang of ["en", "fr"] as const) {
        expect(Object.keys(uiOf(regroupFactorsRace as unknown as Activity, q, lang)).filter((k) => /^(hint|reason)/.test(k)), where).toEqual([]);
      }
    }
  });
});

// F-2026-12-18-9501: the three-factor game stays at G3 (no 5 x 20, no 4 x 25 at any tier) and a dropped zero is told in
// place-value words, one place left after a pair that makes ten or twenty, two places after the pair that makes a hundred.
describe("three factors at G3", () => {
  const TIERS = [1, 2];
  const allThree = function* (): Generator<{ q: Q; where: string; nums: number[] }> {
    for (const tier of TIERS) {
      for (let seed = 1; seed <= 120; seed++) {
        const q = threeFactorShortcut.generateQuestion(tier, seed);
        const m = /(\d+) × (\d+) × (\d+) = \?/.exec(JSON.stringify(q));
        if (m === null) throw new Error(`no three-factor product in ${JSON.stringify(q)}`);
        yield { q, where: `tier ${tier} seed ${seed}`, nums: [Number(m[1]), Number(m[2]), Number(m[3])] };
      }
    }
  };

  it("never uses 20 or 25 as a factor, at any tier", () => {
    for (const { nums, where } of allThree()) expect(nums.includes(20) || nums.includes(25), where).toBe(false);
  });

  it("offers the pair that makes a hundred only at tier 2", () => {
    const hundred = (tier: number): boolean => [...allThree()].some(({ where, nums }) => where.startsWith(`tier ${tier} `) && nums.includes(50));
    expect(hundred(1)).toBe(false);
    expect(hundred(2)).toBe(true);
  });

  // The manifest offers tiers 1 and 2 only, but the game rolls tier 3 too (byTier's hard arm): sample it from the roller itself,
  // where the old cap let 5 x 20 and 4 x 25 in.
  it("never uses 20 or 25 at tier 3 either, and still offers the pair that makes a hundred", () => {
    let hundred = false;
    for (let seed = 1; seed <= 120; seed++) {
      let s = seed * 7919;
      const rng = (): number => {
        s = (s + 0x6d2b79f5) | 0;
        let x = Math.imul(s ^ (s >>> 15), 1 | s);
        x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
        return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
      };
      const ask = rollOperon({ world: "op", family: "law", kind: "three" } as never, rng, { lv: 3, tier: 3 });
      const m = /(\d+) × (\d+) × (\d+) = \?/.exec(JSON.stringify(ask));
      if (m === null) throw new Error(`no three-factor product in ${JSON.stringify(ask)}`);
      const nums = [Number(m[1]), Number(m[2]), Number(m[3])];
      expect(nums.includes(20) || nums.includes(25), `tier 3 seed ${seed}`).toBe(false);
      if (nums.includes(50)) hundred = true;
    }
    expect(hundred).toBe(true);
  });

  it("names a dropped zero only as the right answer divided by ten or by a hundred, and words each in place-value words", () => {
    const ratios = new Set<number>();
    for (const { q, where } of allThree()) {
      for (const [value, tag] of Object.entries(tagsOf(q))) {
        if (tag !== "dropped-zero") continue;
        const ratio = Number(q.correctId) / Number(value);
        expect([10, 100], `${where} ${value}`).toContain(ratio);
        ratios.add(ratio);
        const en = reasonForAnswer(uiOf(threeFactorShortcut, q, "en"), value);
        const fr = reasonForAnswer(uiOf(threeFactorShortcut, q, "fr"), value);
        expect(en, where).toBe(EN_OP_LAW[ratio === 100 ? "reason.lawThree.dropped-zero-hundred" : "reason.dropped-zero"]);
        expect(fr, where).toBe(FR_OP_LAW[ratio === 100 ? "reason.lawThree.dropped-zero-hundred" : "reason.dropped-zero"]);
      }
    }
    expect([...ratios].sort((a, b) => a - b)).toEqual([10, 100]);
  });

  it("tells the times-a-hundred reason as digits moving two places, never as adding zeros", () => {
    expect(EN_OP_LAW["reason.lawThree.dropped-zero-hundred"]).toMatch(/hundred/i);
    expect(EN_OP_LAW["reason.lawThree.dropped-zero-hundred"]).toMatch(/every digit/i);
    expect(EN_OP_LAW["reason.lawThree.dropped-zero-hundred"]).toMatch(/two places left/i);
    expect(FR_OP_LAW["reason.lawThree.dropped-zero-hundred"]).toMatch(/cent/i);
    expect(FR_OP_LAW["reason.lawThree.dropped-zero-hundred"]).toMatch(/chaque chiffre/i);
    expect(FR_OP_LAW["reason.lawThree.dropped-zero-hundred"]).toMatch(/deux rangs/i);
    for (const text of [EN_OP_LAW["reason.lawThree.dropped-zero-hundred"]!, FR_OP_LAW["reason.lawThree.dropped-zero-hundred"]!, EN_OP_LAW["reason.dropped-zero"]!, FR_OP_LAW["reason.dropped-zero"]!]) {
      expect(text).not.toMatch(/zeros?\b|zéros?\b|\badd|ajoute/i);
    }
  });
});

describe("the reasons and the ladder in the opted-in games", () => {
  const GAMES = [
    [splitAndMultiply, "lawSplit", SPLIT_TAGS],
    [threeFactorShortcut, "lawThree", THREE_TAGS],
  ] as const;

  it("show the reason for each tagged slip, in English and French", () => {
    for (const [activity, , tags] of GAMES) {
      const shown = new Set<string>();
      for (const { q, where } of questions(activity)) {
        for (const [lang, strings] of [["en", EN_OP_LAW], ["fr", FR_OP_LAW]] as const) {
          const ui = uiOf(activity, q, lang);
          for (const [value, tag] of Object.entries(tagsOf(q))) {
            shown.add(tag);
            const hundred = activity === threeFactorShortcut && tag === "dropped-zero" && Number(value) * 100 === Number(q.correctId);
            expect(reasonForAnswer(ui, value), `${where} ${lang} ${tag}`).toBe(strings[hundred ? "reason.lawThree.dropped-zero-hundred" : `reason.${tag}`]);
          }
        }
      }
      expect([...shown].sort(), activity.manifest.id).toEqual([...tags].sort());
    }
  });

  it("show hint.1 to hint.3 for the question's own kind, in both languages", () => {
    for (const [activity, kind] of GAMES) {
      for (const seed of [3, 4]) {
        const q = activity.generateQuestion(1, seed);
        for (const [lang, strings] of [["en", EN_OP_LAW], ["fr", FR_OP_LAW]] as const) {
          const ui = uiOf(activity, q, lang);
          for (const n of [1, 2, 3]) expect(ui[`hint.${n}`], `${activity.manifest.id} ${lang} ${n}`).toBe(strings[`hint.${kind}.${n}`]);
          expect(ui["help"], activity.manifest.id).toBeTruthy();
        }
      }
    }
  });

  it("an untagged wrong answer gets the hint and no reason", () => {
    const q = threeFactorShortcut.generateQuestion(1, 3);
    const tags = tagsOf(q);
    let other = Number(q.correctId) + 1;
    while (String(other) in tags) other += 1;
    expect(reasonForAnswer(uiOf(threeFactorShortcut, q, "en"), String(other))).toBeUndefined();
    expect(uiOf(threeFactorShortcut, q, "en")["hint.1"]).toBe(EN_OP_LAW["hint.lawThree.1"]);
  });

  it("after a wrong answer, a second wrong answer still shows the same ladder, and the right answer is still right (hint-retry)", () => {
    for (const [activity, kind] of GAMES) {
      const q = activity.generateQuestion(2, 6);
      const wrong = (q["optionIds"] as string[]).filter((o) => o !== q.correctId);
      expect(checkOutcome(q, wrong[0]!).correct, activity.manifest.id).toBe(false);
      expect(checkOutcome(q, wrong[1]!).correct, activity.manifest.id).toBe(false);
      expect(lawHint(q, 2, t), activity.manifest.id).toBe(`hint.${kind}.2`);
      expect(uiOf(activity, q, "en")["hint.2"], activity.manifest.id).toBe(EN_OP_LAW[`hint.${kind}.2`]);
      expect(checkOutcome(q, q.correctId!).correct, activity.manifest.id).toBe(true);
    }
  });
});

describe("the hint hook", () => {
  it("is silent before a wrong try, climbs three rungs, then stays on the last, for the split, three-factor and distributive questions only", () => {
    for (const promptKey of ["lawSplit", "lawThree", "lawDistrib"]) {
      expect(lawHint({ promptKey } as never, 0, t)).toBeUndefined();
      expect([1, 2, 3, 4, 9].map((n) => lawHint({ promptKey } as never, n, t))).toEqual([1, 2, 3, 3, 3].map((n) => `hint.${promptKey}.${n}`));
    }
    for (const promptKey of ["lawBestPair", "lawTimes", "multCalc", "colAdd"]) expect(lawHint({ promptKey } as never, 1, t)).toBeUndefined();
  });
});

describe("the strings", () => {
  it("define every reason and rung in English and French, and only those", () => {
    for (const key of KEYS) {
      expect(EN_OP_LAW[key], `en ${key}`).toBeTruthy();
      expect(FR_OP_LAW[key], `fr ${key}`).toBeTruthy();
    }
    expect(Object.keys(EN_OP_LAW).sort()).toEqual([...KEYS].sort());
    expect(Object.keys(FR_OP_LAW).sort()).toEqual([...KEYS].sort());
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
    expect(EN_OP_LAW["hint.lawSplit.1"]).toMatch(/dots/i);
    expect(EN_OP_LAW["hint.lawSplit.2"]).toMatch(/block/i);
    expect(EN_OP_LAW["hint.lawSplit.3"]).toMatch(/same number/i);
    expect(EN_OP_LAW["hint.lawThree.1"]).toMatch(/ten.*twenty.*hundred/i);
    expect(FR_OP_LAW["hint.lawThree.1"]).toMatch(/paire amie/i);
    expect(EN_OP_LAW["hint.lawSplit.1"]).toMatch(/cover one part/i);
    expect(EN_OP_LAW["hint.lawSplit.1"]).not.toMatch(/ones/i);
    expect(EN_OP_LAW["hint.lawSplit.2"]).not.toMatch(/array/i);
    expect(FR_OP_LAW["hint.lawSplit.2"]).not.toMatch(/tableau/i);
    expect(EN_OP_LAW["reason.partial-product-slip"]).toMatch(/already there/i);
    expect(EN_OP_LAW["reason.partial-product-slip"]).not.toMatch(/comes next/i);
    expect(FR_OP_LAW["reason.partial-product-slip"]).not.toMatch(/trou/i);
    expect(EN_OP_LAW["reason.dropped-zero"]).toMatch(/every digit/i);
    expect(EN_OP_LAW["hint.lawThree.2"]).toMatch(/block/i);
    expect(EN_OP_LAW["hint.lawThree.3"]).toMatch(/pair first/i);
    for (const kind of ["lawSplit", "lawThree"]) {
      expect(new Set([1, 2, 3].map((n) => EN_OP_LAW[`hint.${kind}.${n}`])).size).toBe(3);
      expect(new Set([1, 2, 3].map((n) => FR_OP_LAW[`hint.${kind}.${n}`])).size).toBe(3);
    }
  });
});
