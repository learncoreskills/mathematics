import { describe, expect, it } from "vitest";

import doubleForFour from "../../islands/operations/activities/double-for-four/index.js";
import gridMethodTiles from "../../islands/operations/activities/grid-method-tiles/index.js";
import dividesByThinking from "../../islands/operations/activities/syllabus-g3-divides-by-thinking-multiplication/index.js";
import zeroAndOneMagicDoors from "../../islands/operations/activities/zero-and-one-magic-doors/index.js";
import zeroTroubleColumns from "../../islands/operations/activities/zero-trouble-columns/index.js";
import { checkOutcome } from "./defineGame.js";
import { reasonForAnswer } from "./feedback.js";
import { EN_OP_COLUMN, EN_OP_MULT, EN_OP_TABLE, FR_OP_COLUMN, FR_OP_MULT, FR_OP_TABLE } from "./strings-op.js";

// F-2026-12-18-1103: five Operon games whose generators already tag the slips (divide by thinking multiplication, the zero and
// one doors, the missing factor of the 4 table, subtracting across zeros, the grid-method parts) now show the gentle reason for
// a tagged wrong answer and the three-rung hint ladder, in English and French. Each tag is checked against the numbers of the
// question it comes with, so a tag is always a real misconception, and no hint gives the answer.

type Activity = typeof dividesByThinking;
type Q = ReturnType<Activity["generateQuestion"]>;
type Scene = { scene: { ui: Record<string, string> } };
type Strings = Record<string, string>;

const SEEDS = 60;
const uiOf = (a: Activity, q: Q, lang: "en" | "fr"): Record<string, string> => (a.toPresentation!(q, lang).presentation as unknown as Scene).scene.ui;
const tagsOf = (q: Q): Record<string, string> => (q["misconception"] as Record<string, string> | undefined) ?? {};
const textOf = (q: Q): string => JSON.stringify(q);

/** The slip value -> tag pairs the question's own numbers justify; every tagged answer must be one of them. */
type Real = (q: Q) => Map<string, string[]>;

const add = (m: Map<string, string[]>, value: number | string, ...tags: string[]): void => {
  const key = String(value);
  m.set(key, [...(m.get(key) ?? []), ...tags]);
};

const digitwise = (a: number, b: number): number => {
  const x = String(a).padStart(String(b).length, "0");
  const y = String(b).padStart(x.length, "0");
  return Number(x.split("").map((d, i) => Math.abs(Number(d) - Number(y[i]))).join(""));
};

const REAL: Record<string, Real> = {
  // c ÷ a = ?: taking one group away (c - a) is not dividing; one group more or less than the true count
  tableDivide: (q) => {
    const m = /(\d+) ÷ (\d+) = \?/.exec(textOf(q));
    const [c, a] = [Number(m![1]), Number(m![2])];
    const b = c / a;
    const out = new Map<string, string[]>();
    add(out, c - a, "subtracted-instead");
    add(out, b + 1, "one-group-off");
    add(out, b - 1, "one-group-off");
    return out;
  },
  // a x ? = c (or ? x a = c): c - a is the factor taken away, not the missing factor; one group off
  tableGap: (q) => {
    const m = /(\d+) × \? = (\d+)|\? × (\d+) = (\d+)/.exec(textOf(q));
    const [a, c] = m![1] !== undefined ? [Number(m![1]), Number(m![2])] : [Number(m![3]), Number(m![4])];
    const b = c / a;
    const out = new Map<string, string[]>();
    add(out, c - a, "added-instead");
    add(out, b + 1, "one-group-off");
    add(out, b - 1, "one-group-off");
    return out;
  },
  // n x 0 and 0 / n read as "zero changes nothing" give n; n x 1 read as an addition gives n + 1, as the zero rule gives 0
  tableZeroOne: (q) => {
    const m = /(\d+) (×|÷) (\d+) = \?/.exec(textOf(q));
    const [x, op, y] = [Number(m![1]), m![2]!, Number(m![3])];
    const out = new Map<string, string[]>();
    if (op === "×" && (x === 0 || y === 0)) add(out, x === 0 ? y : x, "zero-as-identity");
    else if (op === "÷" && x === 0) add(out, y, "zero-as-identity");
    else if (op === "÷") add(out, 1, "one-as-quotient");
    else if (op === "×") {
      add(out, (x === 1 ? y : x) + 1, "added-instead");
      add(out, 0, "one-as-zero");
    }
    return out;
  },
  // a - b with a zero in the way: the smaller digit taken from the larger one in each column
  colZeros: (q) => {
    const m = /(\d+) − (\d+) = \?/.exec(textOf(q));
    const out = new Map<string, string[]>();
    add(out, digitwise(Number(m![1]), Number(m![2])), "smaller-from-larger");
    return out;
  },
  // a x b as parts of a (b one digit): the tens part not shifted, the single product, the two parts the wrong way round
  multPartials: (q) => {
    const m = /"x":"(\d+) × (\d+)"/.exec(textOf(q));
    const [a, b] = [Number(m![1]), Number(m![2])];
    const [t, o] = [Math.floor(a / 10), a % 10];
    const out = new Map<string, string[]>();
    add(out, `${t * b} + ${o * b}`, "no-place-shift");
    add(out, String(a * b), "one-product-only");
    add(out, `${o * b} + ${t * b}`, "parts-swapped");
    return out;
  },
};

type Game = {
  name: string;
  activity: Activity;
  promptKey: string;
  en: Strings;
  fr: Strings;
  /** the reason string key a tag resolves to in this game */
  reasonKey: (tag: string) => string;
  /** the tags this game must offer at least once over the seeds */
  expected: string[];
};

const plain = (tag: string): string => `reason.${tag}`;

const GAMES: Game[] = [
  { name: "syllabus-g3-divides-by-thinking-multiplication", activity: dividesByThinking as Activity, promptKey: "tableDivide", en: EN_OP_TABLE, fr: FR_OP_TABLE, reasonKey: plain, expected: ["subtracted-instead", "one-group-off"] },
  { name: "zero-and-one-magic-doors", activity: zeroAndOneMagicDoors as Activity, promptKey: "tableZeroOne", en: EN_OP_TABLE, fr: FR_OP_TABLE, reasonKey: plain, expected: ["zero-as-identity", "added-instead", "one-as-zero", "one-as-quotient"] },
  { name: "double-for-four", activity: doubleForFour as Activity, promptKey: "tableGap", en: EN_OP_TABLE, fr: FR_OP_TABLE, reasonKey: plain, expected: ["added-instead", "one-group-off"] },
  { name: "zero-trouble-columns", activity: zeroTroubleColumns as Activity, promptKey: "colZeros", en: EN_OP_COLUMN, fr: FR_OP_COLUMN, reasonKey: (tag) => `reason.colZeros.${tag}`, expected: ["smaller-from-larger"] },
  { name: "grid-method-tiles", activity: gridMethodTiles as Activity, promptKey: "multPartials", en: EN_OP_MULT, fr: FR_OP_MULT, reasonKey: plain, expected: ["no-place-shift", "one-product-only", "parts-swapped"] },
];

function* questions(a: Activity): Generator<{ q: Q; where: string }> {
  for (const tier of a.manifest.tiers as number[]) {
    for (let seed = 1; seed <= SEEDS; seed++) yield { q: a.generateQuestion(tier, seed), where: `tier ${String(tier)} seed ${String(seed)}` };
  }
}

for (const game of GAMES) {
  describe(`${game.name}: named slips, reasons and hints`, () => {
    it("asks its own question kind and tags only slips its numbers justify, each a wrong option", () => {
      const seen = new Set<string>();
      for (const { q, where } of questions(game.activity)) {
        expect(q["promptKey"], where).toBe(game.promptKey);
        const real = REAL[game.promptKey]!(q);
        const ids = q["optionIds"] as string[];
        for (const [value, tag] of Object.entries(tagsOf(q))) {
          seen.add(tag);
          expect(real.get(value), `${where}: ${value} is tagged ${tag}`).toContain(tag);
          expect(ids, `${where}: ${tag} is an option`).toContain(value);
          expect(value, `${where}: ${tag} is not the right answer`).not.toBe(q.correctId);
          expect(checkOutcome(q, value), where).toEqual({ correct: false, misconception: tag });
        }
      }
      expect([...seen].sort()).toEqual([...game.expected].sort());
    });

    it("shows the gentle reason for every tagged wrong answer, in English and French", () => {
      let shown = 0;
      for (const { q, where } of questions(game.activity)) {
        for (const [lang, strings] of [["en", game.en], ["fr", game.fr]] as const) {
          const ui = uiOf(game.activity, q, lang);
          for (const [value, tag] of Object.entries(tagsOf(q))) {
            shown += 1;
            const want = strings[game.reasonKey(tag)];
            expect(want, `${lang} ${game.reasonKey(tag)} exists`).toBeTruthy();
            expect(reasonForAnswer(ui, value), `${where} ${lang} ${tag}`).toBe(want);
          }
        }
      }
      expect(shown).toBeGreaterThan(0);
    });

    it("climbs three hint rungs in both languages, and a help label, with no rung naming the answer", () => {
      for (const { q, where } of questions(game.activity)) {
        for (const [lang, strings] of [["en", game.en], ["fr", game.fr]] as const) {
          const ui = uiOf(game.activity, q, lang);
          for (const n of [1, 2, 3]) {
            const share = game.promptKey === "tableZeroOne" && JSON.stringify(q["payload"]).includes("÷");
            const want = strings[`hint.${game.promptKey}${share ? "Share" : ""}.${String(n)}`];
            expect(want, `${lang} hint.${game.promptKey}.${String(n)} exists`).toBeTruthy();
            expect(ui[`hint.${String(n)}`], `${where} ${lang} rung ${String(n)}`).toBe(want);
            expect(want!.match(/\d+/g) ?? [], `${where} ${lang} rung ${String(n)} does not give the answer`).not.toContain(q.correctId);
          }
          expect(ui["help"], `${where} ${lang} help`).toBeTruthy();
        }
      }
    });

    it("keeps the English and French apart, and the three rungs different", () => {
      for (const key of [...[1, 2, 3].map((n) => `hint.${game.promptKey}.${String(n)}`), ...game.expected.map((tag) => game.reasonKey(tag))]) {
        expect(game.fr[key], `fr ${key}`).toBeTruthy();
        expect(game.fr[key], `fr ${key} is not the English text`).not.toBe(game.en[key]);
      }
      expect(new Set([1, 2, 3].map((n) => game.en[`hint.${game.promptKey}.${String(n)}`])).size).toBe(3);
    });

    it("still accepts the right answer", () => {
      for (const { q, where } of questions(game.activity)) expect(checkOutcome(q, q.correctId!).correct, where).toBe(true);
    });
  });
}
