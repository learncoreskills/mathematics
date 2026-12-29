import { describe, expect, it } from "vitest";

import shareOut from "../../islands/operations/activities/share-out-leftovers/index.js";
import shortStack from "../../islands/operations/activities/short-division-stack/index.js";
import g3Checks from "../../islands/operations/activities/syllabus-g3-checks-subtraction-with-inverse-addition/index.js";
import g3Commutative from "../../islands/operations/activities/syllabus-g3-multiplication-commutative-division-not/index.js";
import g2Remainders from "../../islands/operations/activities/syllabus-g2-meets-remainders-in-sharing/index.js";
import g3Divides from "../../islands/operations/activities/syllabus-g3-divides-with-remainder/index.js";
import { checkOutcome } from "./defineGame.js";
import { reasonForAnswer } from "./feedback.js";
import { divideHint, swapHint } from "./operonHints.js";
import { EN_OP_DIVIDE, EN_OP_SWAP, FR_OP_DIVIDE, FR_OP_SWAP } from "./strings-op.js";

// F-2026-12-18-0404: the two divide-with-remainder questions name the slips a child makes. "n ÷ d = ?" (the whole
// number of groups) offers the leftover as the answer and one group too many; "n ÷ d, R ?" (the leftover) offers d - r.
// The two games that use them show a reason for each slip and a three-step hint.

const QUOT = [g3Divides] as const;
const REM = [shareOut] as const;
const REASONS = ["reason.remainder-as-answer", "reason.rounded-up", "reason.d-r", "reason.dropped-zero"];
// F-2026-12-18-1104: the zero hint (rung 2) shows only for a quotient with a zero; the others get `hint.divExact.2.noZero`.
const HINTS = [...["divQuot", "divRem", "divExact"].flatMap((k) => [1, 2, 3].map((n) => `hint.${k}.${n}`)), "hint.divExact.2.noZero"];
const KEYS = [...REASONS, ...HINTS];
const words = (s: string): string[] => s.match(/[\p{L}\p{N}']+/gu) ?? [];

type Q = ReturnType<typeof g3Divides.generateQuestion>;
type Scene = { scene: { ui: Record<string, string> } };
const uiOf = (activity: typeof g3Divides, q: Q, lang: "en" | "fr"): Record<string, string> =>
  (activity.toPresentation!(q, lang).presentation as unknown as Scene).scene.ui;
const tagsOf = (q: Q): Record<string, string> => (q["misconception"] as Record<string, string> | undefined) ?? {};

/** n and d from the shown sum ("n ÷ d = ?" or "n ÷ d, R ?"), with the quotient and leftover they give. */
function sumOf(q: Q): { n: number; d: number; quotient: number; leftover: number } {
  const shown = JSON.stringify((q as Record<string, unknown>)["payload"]);
  const m = /(\d+) ÷ (\d+)/.exec(shown);
  if (m === null) throw new Error(`no sum in ${shown}`);
  const n = Number(m[1]);
  const d = Number(m[2]);
  return { n, d, quotient: Math.floor(n / d), leftover: n % d };
}

function eachQuestion(activities: readonly (typeof g3Divides)[], visit: (q: Q, id: string) => void, seeds = 150): void {
  for (const activity of activities) {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= seeds; seed++) visit(activity.generateQuestion(tier, seed), `${activity.manifest.id} ${tier}/${seed}`);
    }
  }
}

describe("the tagged wrong answers", () => {
  it("quotient question: offers the leftover as 'remainder-as-answer' and one group more as 'rounded-up'", () => {
    const seen = new Set<string>();
    eachQuestion(QUOT, (q, id) => {
      const { quotient, leftover } = sumOf(q);
      const ids = q["optionIds"] as string[];
      expect(q.correctId, id).toBe(String(quotient));
      expect(ids, id).toContain(q.correctId);
      expect(new Set(ids).size, `${id} distinct options`).toBe(ids.length);
      const tags = tagsOf(q);
      for (const [value, tag] of Object.entries(tags)) {
        seen.add(tag);
        expect(ids, `${id} tagged ${value} is an option`).toContain(value);
        expect(value, `${id} a tag never marks the right answer`).not.toBe(q.correctId);
        if (tag === "remainder-as-answer") expect(Number(value), id).toBe(leftover);
        else if (tag === "rounded-up") expect(Number(value), id).toBe(quotient + 1);
        else throw new Error(`unexpected tag ${tag}`);
        expect(checkOutcome(q, value), id).toEqual({ correct: false, misconception: tag });
      }
      // each slip is a real option whenever it is a different number from the answer (and from the other slip)
      if (leftover !== quotient) expect(tags[String(leftover)], id).toBe("remainder-as-answer");
      if (quotient + 1 !== leftover) expect(tags[String(quotient + 1)], id).toBe("rounded-up");
    });
    expect([...seen].sort()).toEqual(["remainder-as-answer", "rounded-up"]);
  });

  it("leftover question: offers d - r as 'd-r' (the groups still missing from a full one)", () => {
    let count = 0;
    eachQuestion(REM, (q, id) => {
      const { d, leftover } = sumOf(q);
      const ids = q["optionIds"] as string[];
      expect(q.correctId, id).toBe(String(leftover));
      expect(ids, id).toContain(q.correctId);
      expect(new Set(ids).size, `${id} distinct options`).toBe(ids.length);
      const tags = tagsOf(q);
      for (const [value, tag] of Object.entries(tags)) {
        expect(tag, id).toBe("d-r");
        expect(ids, `${id} tagged ${value} is an option`).toContain(value);
        expect(value, `${id} a tag never marks the right answer`).not.toBe(q.correctId);
        expect(Number(value), id).toBe(d - leftover);
        expect(Number(value), `${id} stays under the group size`).toBeGreaterThan(0);
        expect(Number(value), `${id} stays under the group size`).toBeLessThan(d);
        expect(checkOutcome(q, value), id).toEqual({ correct: false, misconception: "d-r" });
        count += 1;
      }
      if (d - leftover !== leftover) expect(tags[String(d - leftover)], id).toBe("d-r");
    });
    expect(count).toBeGreaterThan(0);
  });

  it("keep the right answer the same for the same seed, and are deterministic", () => {
    eachQuestion([g3Divides, shareOut, g2Remainders], (q, id) => {
      const { quotient, leftover } = sumOf(q);
      expect(q.correctId, id).toBe(String(id.startsWith("syllabus-g3-divides") ? quotient : leftover));
    }, 60);
    for (const activity of [g3Divides, shareOut]) {
      for (let seed = 1; seed <= 40; seed++) {
        expect(JSON.stringify(activity.generateQuestion(1, seed))).toBe(JSON.stringify(activity.generateQuestion(1, seed)));
      }
    }
  });
});

describe("the strings", () => {
  it("define every reason and rung in English and French, and only those", () => {
    for (const key of KEYS) {
      expect(EN_OP_DIVIDE[key], `en ${key}`).toBeTruthy();
      expect(FR_OP_DIVIDE[key], `fr ${key}`).toBeTruthy();
    }
    expect(Object.keys(EN_OP_DIVIDE).sort()).toEqual([...KEYS].sort());
    expect(Object.keys(FR_OP_DIVIDE).sort()).toEqual([...KEYS].sort());
  });

  it("follow the rubric: short, gentle, no reason opening with a negative word, French at most 30% longer", () => {
    for (const key of KEYS) {
      const en = EN_OP_DIVIDE[key]!;
      const fr = FR_OP_DIVIDE[key]!;
      expect(words(en).length, `en ${key}`).toBeLessThanOrEqual(10);
      expect(words(fr).length, `fr ${key}`).toBeLessThanOrEqual(Math.floor(words(en).length * 1.3));
      expect(fr.length, `fr ${key} length`).toBeLessThanOrEqual(en.length * 1.3);
      expect(en, `en ${key}`).not.toMatch(/\b(wrong|total|try again|incorrect|mistake|you added|you forgot)\b/i);
      expect(fr, `fr ${key}`).not.toMatch(/\b(faux|fausse|mauvais|mauvaise|erreur|total|réessaie|essaie encore)\b/i);
      expect(en, `en ${key}`).not.toMatch(/^(don't|do not|no|not|never|stop)\b/i);
      expect(fr, `fr ${key}`).not.toMatch(/^(ne|n'|pas|non|jamais|arrête)\b/i);
      expect(en + fr, key).not.toMatch(/[{=]/);
    }
  });

  it("climb from sharing, to skip counting, to a check, and never give a number", () => {
    expect(EN_OP_DIVIDE["hint.divQuot.1"]).toMatch(/share/i);
    expect(EN_OP_DIVIDE["hint.divQuot.2"]).toMatch(/skip count/i);
    expect(EN_OP_DIVIDE["hint.divQuot.3"]).toMatch(/multiply to check/i);
    expect(EN_OP_DIVIDE["hint.divRem.1"]).toMatch(/share/i);
    expect(EN_OP_DIVIDE["hint.divRem.2"]).toMatch(/skip count/i);
    expect(EN_OP_DIVIDE["hint.divRem.3"]).toMatch(/less than/i);
    for (const k of ["divQuot", "divRem"]) expect(new Set([1, 2, 3].map((n) => EN_OP_DIVIDE[`hint.${k}.${n}`])).size).toBe(3);
    for (const key of KEYS) expect(EN_OP_DIVIDE[key], key).not.toMatch(/\d/);
  });

  it("word the d-r reason and the French skip-count rung clearly (language editor, round 1)", () => {
    expect(EN_OP_DIVIDE["reason.d-r"]).toMatch(/how many more a group needs/i);
    expect(FR_OP_DIVIDE["hint.divQuot.2"]).toMatch(/arrête avant de dépasser/i);
    expect(FR_OP_DIVIDE["hint.divRem.3"]).toMatch(/plus petit que la taille du groupe/i);
    expect(FR_OP_DIVIDE["reason.d-r"]).toMatch(/il manque/i);
    // F-2026-12-18-0703: one French rendering for the generic hints ("Compte par sauts", as in the table hints); the letter n is abstract for G3.
    for (const k of ["hint.divQuot.2", "hint.divRem.2"]) {
      expect(FR_OP_DIVIDE[k], k).toMatch(/compte par sauts jusqu'au nombre/i);
      expect(FR_OP_DIVIDE[k], k).not.toMatch(/de n en n/i);
    }
    expect(FR_OP_DIVIDE["hint.divQuot.3"]).toMatch(/multiplie pour vérifier/i);
  });
});

describe("the hint hook", () => {
  it("maps a divide question and the tries to hint.<promptKey>.<1..3>", () => {
    const t = (() => "") as never;
    for (const promptKey of ["divQuot", "divRem", "divExact"]) {
      expect([1, 2, 3, 6].map((n) => divideHint({ promptKey } as never, n, t))).toEqual([1, 2, 3, 3].map((n) => `hint.${promptKey}.${n}`));
      expect(divideHint({ promptKey } as never, 0, t)).toBeUndefined();
    }
    for (const promptKey of ["divWithRem", "swapCheck", "tableType", "colAdd"]) expect(divideHint({ promptKey } as never, 1, t)).toBeUndefined();
  });
});

describe("the opted-in games", () => {
  it("show the reason for each tagged slip and the three-rung hint, in English and French", () => {
    for (const [activity, kind, tags] of [
      [g3Divides, "divQuot", ["remainder-as-answer", "rounded-up"]],
      [shareOut, "divRem", ["d-r"]],
    ] as const) {
      const shown = new Set<string>();
      for (let seed = 1; seed <= 80; seed++) {
        const q = activity.generateQuestion(1, seed);
        for (const [lang, strings] of [["en", EN_OP_DIVIDE], ["fr", FR_OP_DIVIDE]] as const) {
          const ui = uiOf(activity, q, lang);
          for (const n of [1, 2, 3]) expect(ui[`hint.${n}`], `${activity.manifest.id} ${lang} ${n}`).toBe(strings[`hint.${kind}.${n}`]);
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
    const q = g3Divides.generateQuestion(1, 3);
    const tags = tagsOf(q);
    let other = Number(q.correctId) + 1;
    while (String(other) in tags) other += 1;
    expect(reasonForAnswer(uiOf(g3Divides, q, "en"), String(other))).toBeUndefined();
  });

  it("leave a divide game that did not opt in without hints or reasons", () => {
    const q = g2Remainders.generateQuestion(1, 3);
    expect(Object.keys(uiOf(g2Remainders, q, "en")).filter((k) => /^(hint|reason)/.test(k))).toEqual([]);
  });
});

// F-2026-12-18-0604: the exact-division stack, the "is a ÷ b the same as b ÷ a?" question and the "check by adding"
// question name their slips too: a zero dropped from the quotient, division read as order-free, subtracting to check.

// F-2026-12-18-1104: a division gets its own sharing ladder (`swapSameDivide`).
const SWAP_KEYS = ["reason.order-ignored", "reason.check-subtracted", ...["swapSame", "swapSameDivide", "swapCheck"].flatMap((k) => [1, 2, 3].map((n) => `hint.${k}.${n}`))];

/** The question's "x" and "y" (a ÷ b and b ÷ a) or its a, b, c. */
const varsOf = (q: Q): Record<string, string | number> => (q as Record<string, unknown>)["vars"] as Record<string, string | number>;
const shownSum = (q: Q): { n: number; d: number } => {
  const m = /(\d+) ÷ (\d+)/.exec(JSON.stringify((q as Record<string, unknown>)["payload"]));
  if (m === null) throw new Error("no sum");
  return { n: Number(m[1]), d: Number(m[2]) };
};

describe("exact division: the dropped zero", () => {
  it("offers the quotient without its zeros as 'dropped-zero' whenever the quotient has a zero", () => {
    let withZero = 0;
    eachQuestion([shortStack], (q, id) => {
      const { n, d } = shownSum(q);
      const quotient = String(n / d);
      expect(q.correctId, id).toBe(quotient);
      const tags = tagsOf(q);
      const dropped = quotient.replace(/0/g, "");
      if (quotient.includes("0") && dropped !== "") {
        withZero += 1;
        expect(tags[dropped], `${id} ${quotient} -> ${dropped}`).toBe("dropped-zero");
        expect(q["optionIds"] as string[], id).toContain(dropped);
      } else expect(tags, id).toEqual({});
      for (const [value, tag] of Object.entries(tags)) {
        expect(tag, id).toBe("dropped-zero");
        expect(checkOutcome(q, value), id).toEqual({ correct: false, misconception: "dropped-zero" });
      }
    }, 300);
    expect(withZero).toBeGreaterThan(5);
  });

  it("shows the reason for the slip and the three-rung hint, in English and French", () => {
    let shown = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const q = shortStack.generateQuestion(2, seed);
      for (const [lang, strings] of [["en", EN_OP_DIVIDE], ["fr", FR_OP_DIVIDE]] as const) {
        const ui = uiOf(shortStack, q, lang);
        for (const n of [1, 2, 3]) expect(ui[`hint.${n}`], `${lang} ${n}`).toBe(strings[`hint.divExact.${n}${n === 2 && !q.correctId!.includes("0") ? ".noZero" : ""}`]);
        for (const value of Object.keys(tagsOf(q))) {
          expect(reasonForAnswer(ui, value), `${lang} ${seed}`).toBe(strings["reason.dropped-zero"]);
          if (lang === "en") shown += 1;
        }
      }
    }
    expect(shown).toBeGreaterThan(0);
  });
});

describe("a ÷ b against b ÷ a: order ignored", () => {
  it("tags 'the same' as 'order-ignored' for a division, and the right answer 'different' stays untagged", () => {
    let count = 0;
    eachQuestion([g3Commutative], (q, id) => {
      const { x, y } = varsOf(q) as { x: string; y: string };
      const tags = tagsOf(q);
      if (x.includes("÷")) {
        expect(q.correctId, id).toBe("§op.different");
        expect(tags, id).toEqual({ "§op.same": "order-ignored" });
        expect(checkOutcome(q, "§op.same"), id).toEqual({ correct: false, misconception: "order-ignored" });
        expect(checkOutcome(q, "§op.different"), id).toEqual({ correct: true });
        count += 1;
      } else {
        expect(y, id).toContain("×");
        expect(tags, id).toEqual({});
      }
    });
    expect(count).toBeGreaterThan(20);
  });

  it("leaves the addition-and-subtraction games on the same question without the tag", () => {
    for (let seed = 1; seed <= 40; seed++) expect(tagsOf(g3Checks.generateQuestion(1, seed))["§op.same"]).toBeUndefined();
  });
});

describe("check by adding: subtracting instead", () => {
  it("offers the difference of the two numbers as 'check-subtracted'", () => {
    let count = 0;
    eachQuestion([g3Checks], (q, id) => {
      const { a, b, c } = varsOf(q) as { a: number; b: number; c: number };
      expect(q.correctId, id).toBe(String(a + b));
      expect(c, id).toBe(a + b);
      const tags = tagsOf(q);
      expect(tags[String(Math.abs(a - b))], id).toBe("check-subtracted");
      expect(Object.values(tags), id).toEqual(["check-subtracted"]);
      for (const value of Object.keys(tags)) {
        expect(q["optionIds"] as string[], id).toContain(value);
        expect(checkOutcome(q, value), id).toEqual({ correct: false, misconception: "check-subtracted" });
        count += 1;
      }
    });
    expect(count).toBeGreaterThan(20);
  });
});

describe("the swap strings and hook", () => {
  it("define every reason and rung in English and French, and only those", () => {
    for (const key of SWAP_KEYS) {
      expect(EN_OP_SWAP[key], `en ${key}`).toBeTruthy();
      expect(FR_OP_SWAP[key], `fr ${key}`).toBeTruthy();
    }
    expect(Object.keys(EN_OP_SWAP).sort()).toEqual([...SWAP_KEYS].sort());
    expect(Object.keys(FR_OP_SWAP).sort()).toEqual([...SWAP_KEYS].sort());
  });

  it("follow the rubric: short, gentle, no number, no negative opening, French at most 30% longer", () => {
    for (const [strings, other, label] of [[EN_OP_DIVIDE, FR_OP_DIVIDE, "divide"], [EN_OP_SWAP, FR_OP_SWAP, "swap"]] as const) {
      for (const key of Object.keys(strings).filter((k) => /dropped-zero|divExact|order-ignored|check-subtracted|swap/.test(k))) {
        const en = strings[key]!;
        const fr = other[key]!;
        expect(words(en).length, `${label} en ${key}`).toBeLessThanOrEqual(10);
        expect(words(fr).length, `${label} fr ${key}`).toBeLessThanOrEqual(Math.floor(words(en).length * 1.3));
        expect(fr.length, `${label} fr ${key} length`).toBeLessThanOrEqual(en.length * 1.3);
        expect(en, key).not.toMatch(/\b(wrong|total|try again|incorrect|mistake|lose|lost|hurry|quick|timer)\b/i);
        expect(fr, key).not.toMatch(/\b(faux|fausse|mauvais|mauvaise|erreur|total|réessaie|perdu|vite)\b/i);
        expect(en, key).not.toMatch(/^(don't|do not|no|not|never|stop)\b/i);
        expect(fr, key).not.toMatch(/^(ne|n'|pas|non|jamais|arrête)\b/i);
        expect(en + fr, key).not.toMatch(/[{=\d]/);
      }
    }
  });

  it("never give the answer: the swap hints do not say 'same' or 'different'", () => {
    for (const k of ["swapSame", "swapSameDivide"]) {
      for (const n of [1, 2, 3]) {
        expect(EN_OP_SWAP[`hint.${k}.${n}`], `en ${k} ${n}`).not.toMatch(/\b(same|different|equal)\b/i);
        expect(FR_OP_SWAP[`hint.${k}.${n}`], `fr ${k} ${n}`).not.toMatch(/\b(même|mêmes|différent|différente|différents)\b/i);
      }
    }
  });

  it("give a division its own sharing ladder, and the other hint the generic one", () => {
    const t = (() => "") as never;
    const ask = (x: string): never => ({ promptKey: "swapSame", vars: { x } }) as never;
    expect([1, 2, 3, 6].map((n) => swapHint(ask("12 ÷ 3"), n, t))).toEqual([1, 2, 3, 3].map((n) => `hint.swapSameDivide.${n}`));
    expect([1, 2, 3].map((n) => swapHint(ask("12 × 3"), n, t))).toEqual([1, 2, 3].map((n) => `hint.swapSame.${n}`));
    expect(EN_OP_SWAP["hint.swapSameDivide.1"]).toMatch(/sharing/i);
    expect(EN_OP_SWAP["hint.swapSameDivide.1"]).toMatch(/groups/i);
    expect(FR_OP_SWAP["hint.swapSameDivide.1"]).toMatch(/partage/i);
    expect(FR_OP_SWAP["hint.swapSame.2"]).toBe("Essaie avec de petits nombres.");
  });

  it("keep the check-by-adding last rung from naming the number to find, in both languages", () => {
    expect(EN_OP_SWAP["hint.swapCheck.3"]).not.toMatch(/started with|start/i);
    expect(EN_OP_SWAP["hint.swapCheck.3"]).toMatch(/subtraction/i);
    expect(FR_OP_SWAP["hint.swapCheck.3"]).not.toMatch(/départ/i);
    expect(FR_OP_SWAP["hint.swapCheck.3"]).toMatch(/soustraction/i);
  });

  it("show the no-zero rung of the exact-division hint only for a quotient with no zero", () => {
    const t = (() => "") as never;
    const q = (correctId: string): never => ({ promptKey: "divExact", correctId }) as never;
    expect(divideHint(q("35"), 2, t)).toBe("hint.divExact.2.noZero");
    expect(divideHint(q("305"), 2, t)).toBe("hint.divExact.2");
    expect(divideHint(q("35"), 1, t)).toBe("hint.divExact.1");
    expect(divideHint({ promptKey: "divExact" } as never, 2, t)).toBe("hint.divExact.2");
    expect(EN_OP_DIVIDE["hint.divExact.2.noZero"]).not.toMatch(/zero/i);
    expect(FR_OP_DIVIDE["hint.divExact.2.noZero"]).not.toMatch(/zéro/i);
    expect(EN_OP_DIVIDE["hint.divExact.2"]).toMatch(/zero/i);
  });

  it("map a swap question and the tries to hint.<promptKey>.<1..3>", () => {
    const t = (() => "") as never;
    for (const promptKey of ["swapSame", "swapCheck"]) {
      expect([1, 2, 3, 6].map((n) => swapHint({ promptKey } as never, n, t))).toEqual([1, 2, 3, 3].map((n) => `hint.${promptKey}.${n}`));
      expect(swapHint({ promptKey } as never, 0, t)).toBeUndefined();
    }
    for (const promptKey of ["swapAdd", "swapMul", "swapInverse", "divExact", "tableType"]) expect(swapHint({ promptKey } as never, 1, t)).toBeUndefined();
  });

  it("show in the two opted-in games: the reason for the slip and the hint ladder, in English and French", () => {
    for (const [activity, kind, tag] of [
      [g3Commutative, "swapSame", "order-ignored"],
      [g3Checks, "swapCheck", "check-subtracted"],
    ] as const) {
      let shown = 0;
      for (let seed = 1; seed <= 40; seed++) {
        const q = activity.generateQuestion(1, seed);
        for (const [lang, strings] of [["en", EN_OP_SWAP], ["fr", FR_OP_SWAP]] as const) {
          const ui = uiOf(activity as unknown as typeof g3Divides, q as Q, lang);
          const divide = kind === "swapSame" && String((q as Record<string, unknown>)["vars"] ? ((q as Record<string, unknown>)["vars"] as Record<string, unknown>)["x"] : "").includes("÷");
          for (const n of [1, 2, 3]) expect(ui[`hint.${n}`], `${activity.manifest.id} ${lang} ${n}`).toBe(strings[`hint.${kind}${divide ? "Divide" : ""}.${n}`]);
          for (const value of Object.keys(tagsOf(q as Q))) {
            expect(reasonForAnswer(ui, value), `${activity.manifest.id} ${lang}`).toBe(strings[`reason.${tag}`]);
            if (lang === "en") shown += 1;
          }
        }
      }
      expect(shown, activity.manifest.id).toBeGreaterThan(0);
    }
  });
});
