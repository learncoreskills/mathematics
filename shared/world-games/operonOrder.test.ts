import { describe, expect, it } from "vitest";

import bracketBonanza from "../../islands/operations/activities/bracket-bonanza/index.js";
import bracketFirst from "../../islands/operations/activities/bracket-first/index.js";
import bracketMatch from "../../islands/operations/activities/bracket-or-not-match/index.js";
import bracketPairs from "../../islands/operations/activities/bracket-or-not-pairs/index.js";
import errorHunt from "../../islands/operations/activities/order-of-operations-error-hunt/index.js";
import orderRace from "../../islands/operations/activities/operation-order-race/index.js";
import bracketBandit from "../../islands/operations/activities/bracket-bandit/index.js";
import { checkOutcome } from "./defineGame.js";
import { feedbackUi, reasonForAnswer } from "./feedback.js";
import { operonOrderFeedback, orderHint, orderWrongReason } from "./operonHints.js";
import { EN_OP_ORDER, FR_OP_ORDER } from "./strings-op.js";

// F-2026-12-18-0702: the order-of-operations games name the slips a child makes. A wrong answer worked out with adding
// before times (`add-first`), or with the brackets ignored (`brackets-ignored`), is tagged; so is the other bracket
// placement in "which expression makes this number?" (`bracket-moved`). The five games and the match game show a short
// gentle reason and a three-rung hint ladder. The oracle below rebuilds each slip from the shown expression alone.

type Q = ReturnType<typeof bracketFirst.generateQuestion>;
type Scene = { scene: { ui: Record<string, string> } };
const SEEDS = 60;
const words = (s: string): string[] => s.match(/[\p{L}\p{N}']+/gu) ?? [];
const uiOf = (activity: typeof bracketFirst, q: Q, lang: "en" | "fr"): Record<string, string> =>
  (activity.toPresentation!(q, lang).presentation as unknown as Scene).scene.ui;
const tagsOf = (q: Q): Record<string, string> => (q["misconception"] as Record<string, string> | undefined) ?? {};
const each = (activity: typeof bracketFirst, visit: (q: Q, id: string) => void, seeds = SEEDS): void => {
  for (const tier of activity.manifest.tiers as number[]) {
    for (let seed = 1; seed <= seeds; seed++) visit(activity.generateQuestion(tier, seed), `${activity.manifest.id} ${tier}/${seed}`);
  }
};

// ---- a tiny evaluator: normal precedence or adding-before-times, brackets honoured or ignored
type Rule = { swapped: boolean; ignoreBrackets: boolean };
function evaluate(text: string, rule: Rule): number {
  const tokens = (text.match(/\d+|[+−×÷()]/g) ?? []).filter((t) => !(rule.ignoreBrackets && (t === "(" || t === ")")));
  const levels = rule.swapped ? [["×", "÷"], ["+", "−"]] : [["+", "−"], ["×", "÷"]];
  let pos = 0;
  const level = (depth: number): number => {
    if (depth === levels.length) {
      const t = tokens[pos++]!;
      if (t === "(") {
        const inner = level(0);
        pos += 1;
        return inner;
      }
      return Number(t);
    }
    let value = level(depth + 1);
    while (pos < tokens.length && levels[depth]!.includes(tokens[pos]!)) {
      const op = tokens[pos++]!;
      const right = level(depth + 1);
      value = op === "+" ? value + right : op === "−" ? value - right : op === "×" ? value * right : value / right;
    }
    return value;
  };
  return level(0);
}
const right = (text: string): number => evaluate(text, { swapped: false, ignoreBrackets: false });
const ORACLE: Record<string, Rule> = {
  "add-first": { swapped: true, ignoreBrackets: true },
  "brackets-ignored": { swapped: false, ignoreBrackets: true },
};
/** The brackets change nothing (a + (b × c)): ignoring them gives the right value. */
const redundantBrackets = (text: string): boolean => right(text) === evaluate(text, ORACLE["brackets-ignored"]!);
const exprOf = (q: Q): string => String((q["payload"] as { expr: string }).expr).replace(/ = \?$/, "");
const varOf = (q: Q, key: string): string => String((q["vars"] as Record<string, string | number>)[key]);

describe("the typed order question (eval)", () => {
  for (const [activity, mode] of [[orderRace, "plain"], [bracketBonanza, "brackets"]] as const) {
    it(`${activity.manifest.id}: a value reached by the wrong order is tagged with the slip that makes it`, () => {
      let tagged = 0;
      let total = 0;
      const seen = new Set<string>();
      each(activity, (q, id) => {
        total += 1;
        const text = exprOf(q);
        expect(q.correctId, id).toBe(String(right(text)));
        const tags = tagsOf(q);
        for (const [value, tag] of Object.entries(tags)) {
          seen.add(tag);
          expect(Object.keys(ORACLE), `${id} known tag ${tag}`).toContain(tag);
          expect(Number(value), `${id} ${tag} is ${evaluate(text, ORACLE[tag]!)}`).toBe(evaluate(text, ORACLE[tag]!));
          expect(value, `${id} a tag never marks the right answer`).not.toBe(q.correctId);
          expect(q["optionIds"] as string[], `${id} tagged ${value} is an option`).toContain(value);
          expect(checkOutcome(q, value), id).toEqual({ correct: false, misconception: tag });
        }
        if (Object.keys(tags).length > 0) tagged += 1;
      });
      expect(tagged / total, "most questions offer a named slip").toBeGreaterThan(0.6);
      if (mode === "plain") expect([...seen]).toEqual(["add-first"]);
      else expect(seen.has("brackets-ignored")).toBe(true);
    });
  }
});

describe("which step first (bracket-first)", () => {
  it("tags the step the brackets would hide: brackets-ignored, or add-first when the brackets change nothing", () => {
    const seen = new Set<string>();
    each(bracketFirst, (q, id) => {
      const text = varOf(q, "x");
      const ids = q["optionIds"] as string[];
      const tags = tagsOf(q);
      expect(Object.keys(tags), `${id} one named wrong step`).toHaveLength(1);
      const [[value, tag]] = Object.entries(tags) as [[string, string]];
      expect(ids, id).toContain(value);
      expect(value, id).not.toBe(q.correctId);
      expect(tag, `${id} ${text}`).toBe(redundantBrackets(text) ? "add-first" : "brackets-ignored");
      seen.add(tag);
      expect(checkOutcome(q, value), id).toEqual({ correct: false, misconception: tag });
    });
    expect([...seen].sort()).toEqual(["add-first", "brackets-ignored"]);
  });
});

describe("is Mia right? (error hunt)", () => {
  it("tags 'yes' to a value found with adding before times; leaves an honest value alone", () => {
    let dishonest = 0;
    each(errorHunt, (q, id) => {
      const text = varOf(q, "x");
      const shown = Number(varOf(q, "v").replace("−", "-"));
      const tags = tagsOf(q);
      if (shown === right(text)) {
        expect(q.correctId, id).toBe("§op.yes");
        expect(tags, id).toEqual({});
      } else {
        dishonest += 1;
        expect(q.correctId, id).toBe("§op.no");
        expect(shown, id).toBe(evaluate(text, ORACLE["add-first"]!));
        expect(tags, id).toEqual({ "§op.yes": "add-first" });
        expect(checkOutcome(q, "§op.yes"), id).toEqual({ correct: false, misconception: "add-first" });
      }
    });
    expect(dishonest).toBeGreaterThan(20);
  });
});

describe("which expression makes this number? (bracket kind)", () => {
  const forms = (a: number, b: number, c: number): string[] => [`(${a} + ${b}) × ${c}`, `${a} + ${b} × ${c}`, `${a} × (${b} + ${c})`, `${a} × ${b} + ${c}`];
  for (const activity of [bracketPairs, bracketMatch]) {
    it(`${activity.manifest.id}: the same numbers with the bracket moved are tagged bracket-moved`, () => {
      let withBrackets = 0;
      let tagged = 0;
      each(activity, (q, id) => {
        const target = q.correctId!;
        const [a, b, c] = target.match(/\d+/g)!.map(Number) as [number, number, number];
        const index = forms(a, b, c).indexOf(target);
        expect(index, `${id} ${target}`).toBeGreaterThanOrEqual(0);
        const tags = tagsOf(q);
        if (index === 0 || index === 2) {
          withBrackets += 1;
          const partner = forms(a, b, c)[2 - index]!;
          if (right(partner) === right(target)) {
            expect(tags, `${id} the moved bracket gives the same value, so nothing to name`).toEqual({});
          } else {
            expect(tags, id).toEqual({ [partner]: "bracket-moved" });
            expect(q["optionIds"] as string[], id).toContain(partner);
            expect(checkOutcome(q, partner), id).toEqual({ correct: false, misconception: "bracket-moved" });
            tagged += 1;
          }
        } else {
          expect(tags, `${id} no brackets in the answer, so no moved bracket`).toEqual({});
        }
      });
      expect(withBrackets).toBeGreaterThan(20);
      expect(tagged, "the moved bracket is tagged on most questions that have one").toBeGreaterThan(withBrackets * 0.6);
    });
  }
});

const KEYS = [
  "reason.add-first", "reason.brackets-ignored", "reason.bracket-moved", "reason.orderWhich.add-first", "reason.orderWhich.brackets-ignored",
  "reason.orderMia.add-first", "reason.orderMia.brackets-ignored",
  "hint.order.1", "hint.orderPlain.1", "hint.orderPow.1", "hint.order.2", "hint.order.3", "hint.orderBracket.1", "hint.orderBracket.2", "hint.orderBracket.3",
];
/** F-2026-12-18-9303: the key a hint rung comes from. Rung 1 depends on whether the shown expression has brackets; "which expression" has its own ladder. */
const hintKeyOf = (q: Q, n: number): string => {
  const kind = String(q["promptKey"]);
  if (kind === "orderBracket") return `hint.orderBracket.${n}`;
  const text = kind === "orderEval" ? exprOf(q) : varOf(q, "x");
  if (n === 1 && !text.includes("(")) return /[²³√]/.test(text) ? "hint.orderPow.1" : "hint.orderPlain.1";
  return `hint.order.${n}`;
};

describe("the strings", () => {
  it("define every reason and rung in English and French, and only those", () => {
    for (const key of KEYS) {
      expect(EN_OP_ORDER[key], `en ${key}`).toBeTruthy();
      expect(FR_OP_ORDER[key], `fr ${key}`).toBeTruthy();
    }
    expect(Object.keys(EN_OP_ORDER).sort()).toEqual([...KEYS].sort());
    expect(Object.keys(FR_OP_ORDER).sort()).toEqual([...KEYS].sort());
  });

  it("follow the rubric: short, gentle, no reason opening with a negative word, French at most 30% longer", () => {
    for (const key of KEYS) {
      const en = EN_OP_ORDER[key]!;
      const fr = FR_OP_ORDER[key]!;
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

  // F-2026-12-18-9403: the French keeps the idea of a pair of brackets and reads like French, not like the English.
  it("word the French reasons and rungs the way a French teacher would", () => {
    expect(FR_OP_ORDER["reason.bracket-moved"]).toBe("Chaque paire de parenthèses regroupe des nombres différents.");
    expect(FR_OP_ORDER["hint.orderBracket.3"]).toMatch(/regarde lequel correspond/i);
    expect(FR_OP_ORDER["hint.orderBracket.3"]).not.toMatch(/vois/i);
    expect(FR_OP_ORDER["reason.orderMia.add-first"]).toBe("Refais-le en faisant d'abord les multiplications et divisions.");
    expect(EN_OP_ORDER["reason.orderMia.add-first"]).toMatch(/times and divide/i);
  });

  it("climb from brackets (or a times or divide when there are none), to times and divide before plus and minus, to equal-rank steps left to right, and never give a number", () => {
    expect(EN_OP_ORDER["hint.order.1"]).toMatch(/brackets/i);
    expect(EN_OP_ORDER["hint.orderPlain.1"]).not.toMatch(/bracket/i);
    expect(FR_OP_ORDER["hint.orderPlain.1"]).not.toMatch(/parenth/i);
    expect(EN_OP_ORDER["hint.orderPlain.1"]).toMatch(/times/i);
    expect(EN_OP_ORDER["hint.order.2"]).toMatch(/times and divide/i);
    expect(EN_OP_ORDER["hint.order.2"]).not.toMatch(/^next\b/i);
    // F-2026-12-18-9403: "same priority" is plainer than "equal rank".
    expect(EN_OP_ORDER["hint.order.3"]).toMatch(/same priority/i);
    expect(EN_OP_ORDER["hint.order.3"]).toMatch(/left to right/i);
    expect(FR_OP_ORDER["hint.order.3"]).toMatch(/même priorité/i);
    expect(FR_OP_ORDER["hint.order.3"]).toMatch(/gauche à droite/i);
    expect(new Set([1, 2, 3].map((n) => EN_OP_ORDER[`hint.order.${n}`])).size).toBe(3);
    expect(new Set([1, 2, 3].map((n) => EN_OP_ORDER[`hint.orderBracket.${n}`])).size).toBe(3);
    expect(EN_OP_ORDER["hint.orderBracket.1"]).toMatch(/group/i);
    expect(EN_OP_ORDER["hint.orderBracket.2"]).toMatch(/brackets/i);
    expect(EN_OP_ORDER["hint.orderBracket.3"]).toMatch(/each choice/i);
    expect(EN_OP_ORDER["reason.orderMia.brackets-ignored"]).toMatch(/brackets/i);
    expect(EN_OP_ORDER["reason.orderMia.brackets-ignored"]).not.toBe(EN_OP_ORDER["reason.brackets-ignored"]);
    for (const key of KEYS) {
      expect(EN_OP_ORDER[key], key).not.toMatch(/\d/);
      expect(FR_OP_ORDER[key], key).not.toMatch(/\d/);
    }
  });
});

describe("the hooks", () => {
  const t = (() => "") as never;
  it("map every order question and the tries to hint.order.<1..3> (the expression with brackets, or one we cannot see)", () => {
    for (const promptKey of ["orderEval", "orderWhich", "orderMia"]) {
      expect([1, 2, 3, 6].map((n) => orderHint({ promptKey } as never, n, t))).toEqual([1, 2, 3, 3].map((n) => `hint.order.${n}`));
      expect(orderHint({ promptKey } as never, 0, t)).toBeUndefined();
    }
    for (const promptKey of ["colAdd", "tableType", "multCalc"]) expect(orderHint({ promptKey } as never, 1, t)).toBeUndefined();
  });

  it("start the ladder from the brackets only when the expression has some (rung 1), and keep rungs 2 and 3", () => {
    const eval_ = (expr: string): never => ({ promptKey: "orderEval", payload: { expr } }) as never;
    const asked = (promptKey: string, x: string): never => ({ promptKey, vars: { x } }) as never;
    expect([1, 2, 3].map((n) => orderHint(eval_("3 + 4 × 5 = ?"), n, t))).toEqual(["hint.orderPlain.1", "hint.order.2", "hint.order.3"]);
    expect([1, 2, 3].map((n) => orderHint(eval_("(3 + 4) × 5 = ?"), n, t))).toEqual(["hint.order.1", "hint.order.2", "hint.order.3"]);
    for (const kind of ["orderWhich", "orderMia"]) {
      expect(orderHint(asked(kind, "2 + 3 × 4"), 1, t), kind).toBe("hint.orderPlain.1");
      expect(orderHint(asked(kind, "2 × (3 + 4)"), 1, t), kind).toBe("hint.order.1");
      expect(orderHint(asked(kind, "2 + 3 × 4"), 2, t), kind).toBe("hint.order.2");
    }
  });

  // F-2026-12-18-9401: a + s² and a + √n have no brackets, but the first step is the power or root, not a times or divide.
  it("start from the power or root when the expression has one and no brackets (rung 1)", () => {
    const eval_ = (expr: string): never => ({ promptKey: "orderEval", payload: { expr } }) as never;
    const asked = (promptKey: string, x: string): never => ({ promptKey, vars: { x } }) as never;
    for (const text of ["5 + 3²", "7 + √9", "4 × 3²"]) {
      expect([1, 2, 3].map((n) => orderHint(eval_(`${text} = ?`), n, t)), text).toEqual(["hint.orderPow.1", "hint.order.2", "hint.order.3"]);
      expect(orderHint(asked("orderWhich", text), 1, t), text).toBe("hint.orderPow.1");
      expect(orderHint(asked("orderMia", text), 1, t), text).toBe("hint.orderPow.1");
    }
    expect(orderHint(asked("orderWhich", "(5 + 3)²"), 1, t)).toBe("hint.order.1");
    expect(orderHint(asked("orderWhich", "5 + 3 × 4"), 1, t)).toBe("hint.orderPlain.1");
  });

  it("word the power rung in both languages without brackets, times or numbers", () => {
    expect(EN_OP_ORDER["hint.orderPow.1"]).toMatch(/power/i);
    expect(EN_OP_ORDER["hint.orderPow.1"]).toMatch(/root/i);
    expect(EN_OP_ORDER["hint.orderPow.1"]).not.toMatch(/bracket|times|divide/i);
    expect(FR_OP_ORDER["hint.orderPow.1"]).toMatch(/puissance/i);
    expect(FR_OP_ORDER["hint.orderPow.1"]).toMatch(/racine/i);
    expect(FR_OP_ORDER["hint.orderPow.1"]).not.toMatch(/parenth|multipl|divis/i);
  });

  it("give 'which expression equals this' its own grouping ladder", () => {
    expect([1, 2, 3, 6].map((n) => orderHint({ promptKey: "orderBracket" } as never, n, t))).toEqual([1, 2, 3, 3].map((n) => `hint.orderBracket.${n}`));
    expect(orderHint({ promptKey: "orderBracket" } as never, 0, t)).toBeUndefined();
  });

  it("show Mia's brackets-ignored slip its own reason, in English and French", () => {
    const question = { promptKey: "orderMia", vars: { x: "(2 + 3) × 4", v: "14" }, misconception: { "§op.yes": "brackets-ignored" } } as never;
    expect(orderWrongReason(question, "§op.yes", t)).toBe("reason.orderMia.brackets-ignored");
    for (const [strings, lang] of [[EN_OP_ORDER, "en"], [FR_OP_ORDER, "fr"]] as const) {
      const tr = ((key: string) => {
        if (strings[key] === undefined) throw new Error(`missing ${key}`);
        return strings[key];
      }) as never;
      const ui = feedbackUi(question, tr, (s) => s, {}, operonOrderFeedback);
      expect(JSON.parse(ui["reasonFor"]!)["§op.yes"], lang).toBe(strings["reason.orderMia.brackets-ignored"]);
    }
  });

  it("give 'which first' and 'is Mia right' their own reasons and every other question the plain one", () => {
    const q = (promptKey: string, tag: string): never => ({ promptKey, misconception: { x: tag } }) as never;
    expect(orderWrongReason(q("orderWhich", "add-first"), "x", t)).toBe("reason.orderWhich.add-first");
    expect(orderWrongReason(q("orderWhich", "brackets-ignored"), "x", t)).toBe("reason.orderWhich.brackets-ignored");
    expect(orderWrongReason(q("orderMia", "add-first"), "x", t)).toBe("reason.orderMia.add-first");
    expect(orderWrongReason(q("orderEval", "add-first"), "x", t)).toBeUndefined();
    expect(orderWrongReason(q("orderBracket", "bracket-moved"), "x", t)).toBeUndefined();
    expect(orderWrongReason({ promptKey: "orderWhich" } as never, "x", t)).toBeUndefined();
  });
});

describe("the opted-in games", () => {
  it("show the reason for each tagged slip and the three-rung hint, in English and French", () => {
    for (const activity of [orderRace, bracketBonanza, bracketFirst, errorHunt, bracketPairs, bracketMatch]) {
      let reasons = 0;
      for (let seed = 1; seed <= 40; seed++) {
        const q = activity.generateQuestion(1, seed);
        for (const [lang, strings] of [["en", EN_OP_ORDER], ["fr", FR_OP_ORDER]] as const) {
          const ui = uiOf(activity, q, lang);
          for (const n of [1, 2, 3]) expect(ui[`hint.${n}`], `${activity.manifest.id} ${lang} ${n}`).toBe(strings[hintKeyOf(q, n)]);
          expect(ui["help"]).toBeTruthy();
          for (const [value, tag] of Object.entries(tagsOf(q))) {
            const reason = reasonForAnswer(ui, value);
            expect(reason, `${activity.manifest.id} ${lang} ${tag}`).toBe(strings[`reason.${String(q["promptKey"])}.${tag}`] ?? strings[`reason.${tag}`]);
            reasons += 1;
          }
        }
      }
      expect(reasons, `${activity.manifest.id} shows a reason`).toBeGreaterThan(10);
    }
  });

  it("say 'inside the brackets' in rung 1 only for expressions that have brackets", () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (const lang of ["en", "fr"] as const) {
        expect(uiOf(orderRace, orderRace.generateQuestion(1, seed), lang)["hint.1"], `plain ${lang} ${seed}`).not.toMatch(/bracket|parenth/i);
        expect(uiOf(bracketFirst, bracketFirst.generateQuestion(1, seed), lang)["hint.1"], `bracketed ${lang} ${seed}`).toMatch(/bracket|parenth/i);
        expect(uiOf(bracketPairs, bracketPairs.generateQuestion(1, seed), lang)["hint.1"], `group ${lang} ${seed}`).toMatch(/group|regroup/i);
      }
    }
  });

  it("leave a game on the same questions that did not opt in without hints or reasons", () => {
    const q = bracketBandit.generateQuestion(1, 3);
    expect(Object.keys(uiOf(bracketBandit, q, "en")).filter((k) => /^(hint|reason)/.test(k))).toEqual([]);
  });

  it("keep the right answer the same for the same seed (the key does not move)", () => {
    for (const activity of [orderRace, bracketBonanza, bracketFirst, errorHunt, bracketPairs, bracketMatch]) {
      for (let seed = 1; seed <= 20; seed++) expect(JSON.stringify(activity.generateQuestion(1, seed))).toBe(JSON.stringify(activity.generateQuestion(1, seed)));
    }
  });
});
