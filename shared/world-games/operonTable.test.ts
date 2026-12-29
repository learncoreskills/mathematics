import { describe, expect, it } from "vitest";

import allFacts from "../../islands/operations/activities/syllabus-g3-all-facts-to-10-x-10/index.js";
import g2Tables from "../../islands/operations/activities/syllabus-g2-times-tables-2-5-10/index.js";
import tables368 from "../../islands/operations/activities/syllabus-g3-times-tables-3-4-8/index.js";
import tables679 from "../../islands/operations/activities/syllabus-g3-times-tables-6-7-9/index.js";
import tableGapPuzzle from "../../islands/operations/activities/table-gap-puzzle/index.js";
import twelvePack from "../../islands/operations/activities/twelve-pack-division/index.js";
import vanishing from "../../islands/operations/activities/vanishing-multiplier/index.js";
import zeroOne from "../../islands/operations/activities/zero-and-one-facts/index.js";
import { checkOutcome } from "./defineGame.js";
import { reasonForAnswer } from "./feedback.js";
import { tableHint } from "./operonHints.js";
import { EN_OP_TABLE, FR_OP_TABLE } from "./strings-op.js";

// F-2026-12-18-0403: times-table questions name the two slips a child makes (adding instead of multiplying, one group
// too many or too few), and the three G3 table games show a reason for each and a three-step hint.

const OPTED_IN = [tables368, tables679, allFacts] as const;
// F-2026-12-18-0603 adds the table-fact slips of the gap, divide and zero/one games to the same string set.
const OLD_KEYS = ["reason.added-instead", "reason.one-group-off", ...[1, 2, 3].map((n) => `hint.table.${n}`)];
const NEW_KEYS = [
  "reason.subtracted-instead",
  "reason.zero-as-identity",
  "reason.one-as-zero",
  // F-2026-12-18-1104: n ÷ 1 answered 1, and the share-among rungs for the two division forms (n ÷ 1, 0 ÷ n).
  "reason.one-as-quotient",
  ...[1, 2, 3].map((n) => `hint.tableZeroOneShare.${n}`),
  ...["tableGap", "tableDivide", "tableZeroOne"].flatMap((k) => [1, 2, 3].map((n) => `hint.${k}.${n}`)),
];
const KEYS = [...OLD_KEYS, ...NEW_KEYS];
const words = (s: string): string[] => s.match(/[\p{L}\p{N}']+/gu) ?? [];

type Q = ReturnType<typeof tables368.generateQuestion>;
type Scene = { scene: { ui: Record<string, string> } };
const uiOf = (activity: typeof tables368, q: Q, lang: "en" | "fr"): Record<string, string> =>
  (activity.toPresentation!(q, lang).presentation as unknown as Scene).scene.ui;

/** [a, b] read from the shown fact "a × b" (keypad `expr` or the pick picture). */
function factOf(q: Q): [number, number] {
  const shown = JSON.stringify((q as Record<string, unknown>)["payload"]);
  const m = /(\d+) × (\d+)/.exec(shown);
  if (m === null) throw new Error(`no fact in ${shown}`);
  return [Number(m[1]), Number(m[2])];
}

const tagsOf = (q: Q): Record<string, string> => (q["misconception"] as Record<string, string> | undefined) ?? {};

describe("the tagged wrong answers", () => {
  it("offer a + b as 'added-instead' and a group more or less as 'one-group-off', beside the right answer", () => {
    for (const activity of OPTED_IN) {
      const seen = new Set<string>();
      for (const tier of activity.manifest.tiers as number[]) {
        for (let seed = 1; seed <= 120; seed++) {
          const q = activity.generateQuestion(tier, seed);
          const [x, y] = factOf(q);
          const c = x * y;
          const ids = q["optionIds"] as string[];
          expect(ids, `${activity.manifest.id} ${tier}/${seed}`).toContain(q.correctId);
          expect(new Set(ids).size, "distinct options").toBe(ids.length);
          for (const [value, tag] of Object.entries(tagsOf(q))) {
            seen.add(tag);
            expect(ids, `tagged ${value} is an option`).toContain(value);
            expect(value, "a tag never marks the right answer").not.toBe(q.correctId);
            if (tag === "added-instead") expect(Number(value)).toBe(x + y);
            else if (tag === "one-group-off") expect([c + x, c - x, c + y, c - y]).toContain(Number(value));
            else throw new Error(`unexpected tag ${tag}`);
            expect(checkOutcome(q, value)).toEqual({ correct: false, misconception: tag });
          }
          // the sum is a real option whenever it is a different number from the product
          if (x + y !== c) expect(tagsOf(q)[String(x + y)], `${activity.manifest.id} ${tier}/${seed}`).toBe("added-instead");
        }
      }
      expect([...seen].sort(), activity.manifest.id).toEqual(["added-instead", "one-group-off"]);
    }
  });

  it("keep the right answer the same for the same seed (the key does not move)", () => {
    for (const activity of [...OPTED_IN, g2Tables]) {
      for (const tier of activity.manifest.tiers as number[]) {
        for (let seed = 1; seed <= 40; seed++) {
          const q = activity.generateQuestion(tier, seed);
          const [x, y] = factOf(q);
          expect(q.correctId).toBe(String(x * y));
          expect(JSON.stringify(activity.generateQuestion(tier, seed))).toBe(JSON.stringify(q));
        }
      }
    }
  });
});

describe("the strings", () => {
  it("define every reason and rung in English and French, and only those", () => {
    for (const key of KEYS) {
      expect(EN_OP_TABLE[key], `en ${key}`).toBeTruthy();
      expect(FR_OP_TABLE[key], `fr ${key}`).toBeTruthy();
    }
    expect(Object.keys(EN_OP_TABLE).sort()).toEqual([...KEYS].sort());
    expect(Object.keys(FR_OP_TABLE).sort()).toEqual([...KEYS].sort());
  });

  it("follow the rubric: short, gentle, no reason opening with a negative word, French at most 30% longer", () => {
    for (const key of KEYS) {
      const en = EN_OP_TABLE[key]!;
      const fr = FR_OP_TABLE[key]!;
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

  it("climb from a picture of groups, to skip counting, to a known fact, and never name an answer", () => {
    expect(EN_OP_TABLE["hint.table.1"]).toMatch(/groups/i);
    expect(EN_OP_TABLE["hint.table.2"]).toMatch(/skip count/i);
    expect(EN_OP_TABLE["hint.table.3"]).toMatch(/fact you know/i);
    expect(new Set([1, 2, 3].map((n) => EN_OP_TABLE[`hint.table.${n}`])).size).toBe(3);
    expect(EN_OP_TABLE["reason.added-instead"]).toMatch(/^Times means equal groups\./);
  });
});

describe("the hint hook", () => {
  it("gives the two division forms of the zero-and-one facts the share-among ladder", () => {
    const t = (() => "") as never;
    const ask = (expr: string): never => ({ promptKey: "tableZeroOne", payload: { expr } }) as never;
    for (const expr of ["7 ÷ 1 = ?", "0 ÷ 7 = ?"]) expect([1, 2, 3, 6].map((n) => tableHint(ask(expr), n, t))).toEqual([1, 2, 3, 3].map((n) => `hint.tableZeroOneShare.${n}`));
    for (const expr of ["7 × 0 = ?", "1 × 7 = ?"]) expect(tableHint(ask(expr), 1, t)).toBe("hint.tableZeroOne.1");
    expect(tableHint(ask("7 ÷ 1 = ?"), 0, t)).toBeUndefined();
  });

  it("maps a table question and the tries to hint.table.<1..3>", () => {
    const t = (() => "") as never;
    for (const promptKey of ["tableType", "tablePick"]) {
      expect([1, 2, 3, 6].map((n) => tableHint({ promptKey } as never, n, t))).toEqual(["hint.table.1", "hint.table.2", "hint.table.3", "hint.table.3"]);
      expect(tableHint({ promptKey } as never, 0, t)).toBeUndefined();
    }
    for (const promptKey of ["tableDuel", "tableHop", "tableSkip", "colAdd"]) expect(tableHint({ promptKey } as never, 1, t)).toBeUndefined();
  });

  it("maps a gap, divide or zero-and-one question and the tries to hint.<promptKey>.<1..3>", () => {
    const t = (() => "") as never;
    for (const promptKey of ["tableGap", "tableDivide", "tableZeroOne"]) {
      expect([1, 2, 3, 6].map((n) => tableHint({ promptKey } as never, n, t))).toEqual([1, 2, 3, 3].map((n) => `hint.${promptKey}.${n}`));
      expect(tableHint({ promptKey } as never, 0, t)).toBeUndefined();
    }
  });
});

// ---------------------------------------------------------------- F-2026-12-18-0603: gap, divide and zero/one facts

type Kind = "gap" | "divide" | "zeroOne";
const GAME_KINDS: [typeof tables368, Kind][] = [[tableGapPuzzle, "gap"], [twelvePack, "divide"], [zeroOne, "zeroOne"], [vanishing, "zeroOne"]];
const PROMPT: Record<Kind, string> = { gap: "tableGap", divide: "tableDivide", zeroOne: "tableZeroOne" };
const REASONS_OF: Record<Kind, string[]> = {
  gap: ["added-instead", "one-group-off"],
  divide: ["subtracted-instead", "one-group-off"],
  zeroOne: ["zero-as-identity", "added-instead", "one-as-zero", "one-as-quotient"],
};

/** The slips of one question, rebuilt from the numbers shown (not from operon.ts): [value, tag], earlier slip wins a shared value. */
function slipsOf(q: Q, kind: Kind): { right: number; slips: [number, string][] } {
  const expr = (/"expr":"([^"]+)"/.exec(JSON.stringify((q as Record<string, unknown>)["payload"])) ?? [])[1] ?? "";
  const raw: [number, string][] = [];
  let right: number;
  if (kind === "gap") {
    const m = /^(?:(\d+) × \?|\? × (\d+)) = (\d+)$/.exec(expr);
    if (m === null) throw new Error(`no gap in ${expr}`);
    const a = Number(m[1] ?? m[2]);
    const c = Number(m[3]);
    right = c / a;
    raw.push([c - a, "added-instead"], [right + 1, "one-group-off"], [right - 1, "one-group-off"]);
  } else if (kind === "divide") {
    const m = /^(\d+) ÷ (\d+) = \?$/.exec(expr);
    if (m === null) throw new Error(`no division in ${expr}`);
    const c = Number(m[1]);
    const a = Number(m[2]);
    right = c / a;
    raw.push([c - a, "subtracted-instead"], [right + 1, "one-group-off"], [right - 1, "one-group-off"]);
  } else {
    const m = /^(?:(\d+) × 0|0 × (\d+)|(\d+) × 1|1 × (\d+)|(\d+) ÷ 1|0 ÷ (\d+)) = \?$/.exec(expr);
    if (m === null) throw new Error(`no zero/one fact in ${expr}`);
    const n = Number(m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5] ?? m[6]);
    if (m[1] !== undefined || m[2] !== undefined || m[6] !== undefined) {
      right = 0;
      raw.push([n, "zero-as-identity"]);
    } else if (m[3] !== undefined || m[4] !== undefined) {
      right = n;
      raw.push([n + 1, "added-instead"], [0, "one-as-zero"]);
    } else {
      right = n;
      raw.push([1, "one-as-quotient"]);
    }
  }
  const slips: [number, string][] = [];
  for (const [value, tag] of raw) if (value !== right && value >= 0 && !slips.some(([v]) => v === value)) slips.push([value, tag]);
  return { right, slips };
}

describe("the tagged wrong answers: gap, divide and zero-and-one facts", () => {
  it("name each slip beside the right answer, one tag per answer, and the key does not move", () => {
    for (const [activity, kind] of GAME_KINDS) {
      const seen = new Set<string>();
      for (const tier of activity.manifest.tiers as number[]) {
        for (let seed = 1; seed <= 150; seed++) {
          const id = `${activity.manifest.id} ${tier}/${seed}`;
          const q = activity.generateQuestion(tier, seed);
          const { right, slips } = slipsOf(q, kind);
          const ids = q["optionIds"] as string[];
          const tags = tagsOf(q);
          expect(q.correctId, id).toBe(String(right));
          expect(ids, id).toContain(q.correctId);
          expect(new Set(ids).size, `${id} distinct options`).toBe(ids.length);
          for (const [value, tag] of Object.entries(tags)) {
            seen.add(tag);
            expect(ids, `${id} tagged ${value} is an option`).toContain(value);
            expect(value, `${id} a tag never marks the right answer`).not.toBe(q.correctId);
            expect(slips.some(([v, t]) => String(v) === value && t === tag), `${id} ${tag} is ${value}`).toBe(true);
            expect(checkOutcome(q, value), id).toEqual({ correct: false, misconception: tag });
          }
          // every slip that is a real, different number is offered with its own tag (at most three slips, three decoys)
          for (const [value, tag] of slips) expect(tags[String(value)], `${id} ${tag}`).toBe(tag);
          expect(JSON.stringify(activity.generateQuestion(tier, seed)), id).toBe(JSON.stringify(q));
        }
      }
      expect([...seen].sort(), activity.manifest.id).toEqual([...REASONS_OF[kind]].sort());
    }
  });
});

describe("the strings for the gap, divide and zero-and-one facts", () => {
  it("are short, gentle, number-free, never time or loss, never a negative opener, and French at most 30% longer", () => {
    for (const key of NEW_KEYS) {
      const en = EN_OP_TABLE[key]!;
      const fr = FR_OP_TABLE[key]!;
      expect(en, `en ${key}`).toBeTruthy();
      expect(fr, `fr ${key}`).toBeTruthy();
      expect(en, `en ${key}`).not.toMatch(/\b(time|hurry|quick|fast|lose|lost|score|points?)\b/i);
      expect(fr, `fr ${key}`).not.toMatch(/\b(temps|vite|perdu|perdre|score|points?)\b/i);
      expect(en + fr, key).not.toMatch(/\d/);
    }
  });

  it("climb from a picture, to skip counting or a small case, to a known fact, and each ladder has three different rungs", () => {
    expect(EN_OP_TABLE["hint.tableGap.1"]).toMatch(/groups/i);
    expect(EN_OP_TABLE["hint.tableGap.2"]).toMatch(/skip count/i);
    expect(EN_OP_TABLE["hint.tableGap.3"]).toMatch(/fact you know/i);
    expect(EN_OP_TABLE["hint.tableDivide.1"]).toMatch(/sharing/i);
    expect(EN_OP_TABLE["hint.tableDivide.2"]).toMatch(/skip count/i);
    expect(EN_OP_TABLE["hint.tableDivide.3"]).toMatch(/times fact/i);
    expect(EN_OP_TABLE["hint.tableZeroOne.1"]).toMatch(/picture/i);
    expect(EN_OP_TABLE["hint.tableZeroOne.2"]).toMatch(/small number/i);
    expect(EN_OP_TABLE["hint.tableZeroOne.3"]).toMatch(/zero mean none/i);
    for (const k of ["tableGap", "tableDivide", "tableZeroOne"]) {
      expect(new Set([1, 2, 3].map((n) => EN_OP_TABLE[`hint.${k}.${n}`])).size, k).toBe(3);
      expect(new Set([1, 2, 3].map((n) => FR_OP_TABLE[`hint.${k}.${n}`])).size, `fr ${k}`).toBe(3);
    }
    expect(EN_OP_TABLE["reason.zero-as-identity"]).toMatch(/nothing/i);
    expect(EN_OP_TABLE["reason.one-as-zero"]).toMatch(/^Zero means none, but one keeps the number\./);
    expect(FR_OP_TABLE["reason.one-as-zero"]).toMatch(/^Zéro veut dire rien, mais un/);
    expect(EN_OP_TABLE["reason.one-as-zero"], "fits 1 × n as well as n × 1").not.toMatch(/times one/i);
    expect(EN_OP_TABLE["reason.one-as-quotient"]).toMatch(/one friend/i);
    expect(FR_OP_TABLE["hint.tableGap.2"]).toBe("Compte par sauts.");
    expect(FR_OP_TABLE["hint.tableDivide.2"]).toMatch(/Compte les sauts\.$/);
    expect(FR_OP_TABLE["hint.tableDivide.3"]).toMatch(/table de multiplication/);
    expect(EN_OP_TABLE["hint.tableZeroOneShare.1"]).toMatch(/sharing/i);
    expect(EN_OP_TABLE["hint.tableZeroOneShare.2"]).toMatch(/small number/i);
    expect(EN_OP_TABLE["hint.tableZeroOneShare.3"]).toMatch(/multiply back/i);
    expect(new Set([1, 2, 3].map((n) => EN_OP_TABLE[`hint.tableZeroOneShare.${n}`])).size).toBe(3);
  });
});

describe("the opted-in gap, divide and zero-and-one games", () => {
  it("resolve every ladder rung and every tagged reason in English and French", () => {
    for (const [activity, kind] of GAME_KINDS) {
      const shown = new Set<string>();
      for (let seed = 1; seed <= 150; seed++) {
        const q = activity.generateQuestion(1, seed);
        for (const [lang, strings] of [["en", EN_OP_TABLE], ["fr", FR_OP_TABLE]] as const) {
          const ui = uiOf(activity, q, lang);
          const share = kind === "zeroOne" && JSON.stringify((q as Record<string, unknown>)["payload"]).includes("÷");
          for (const n of [1, 2, 3]) expect(ui[`hint.${n}`], `${activity.manifest.id} ${lang} ${n}`).toBe(strings[`hint.${PROMPT[kind]}${share ? "Share" : ""}.${n}`]);
          expect(ui["help"]).toBeTruthy();
          for (const [value, tag] of Object.entries(tagsOf(q))) {
            expect(reasonForAnswer(ui, value), `${activity.manifest.id} ${lang} ${tag}`).toBe(strings[`reason.${tag}`]);
          }
        }
        for (const tag of Object.values(tagsOf(q))) shown.add(tag);
      }
      expect([...shown].sort(), activity.manifest.id).toEqual([...REASONS_OF[kind]].sort());
    }
  });

  it("give an untagged wrong answer the hint and no reason", () => {
    const q = zeroOne.generateQuestion(1, 3);
    const tags = tagsOf(q);
    let other = Number(q.correctId) + 1;
    while (String(other) in tags) other += 1;
    expect(reasonForAnswer(uiOf(zeroOne, q, "en"), String(other))).toBeUndefined();
  });
});

describe("the opted-in games", () => {
  it("show the reason for each tagged slip and the three-rung hint, in English and French", () => {
    for (const activity of OPTED_IN) {
      const shown = new Set<string>();
      for (let seed = 1; seed <= 60 && shown.size < 2; seed++) {
        const q = activity.generateQuestion(1, seed);
        for (const [lang, strings] of [["en", EN_OP_TABLE], ["fr", FR_OP_TABLE]] as const) {
          const ui = uiOf(activity, q, lang);
          for (const n of [1, 2, 3]) expect(ui[`hint.${n}`], `${activity.manifest.id} ${lang} ${n}`).toBe(strings[`hint.table.${n}`]);
          expect(ui["help"]).toBeTruthy();
          for (const [value, tag] of Object.entries(tagsOf(q))) {
            expect(reasonForAnswer(ui, value), `${activity.manifest.id} ${lang} ${tag}`).toBe(strings[`reason.${tag}`]);
          }
        }
        for (const tag of Object.values(tagsOf(q))) shown.add(tag);
      }
      expect([...shown].sort(), activity.manifest.id).toEqual(["added-instead", "one-group-off"]);
    }
  });

  it("give an untagged wrong answer the hint and no reason", () => {
    const q = tables368.generateQuestion(1, 3);
    const tags = tagsOf(q);
    let other = Number(q.correctId) + 1;
    while (String(other) in tags) other += 1;
    expect(reasonForAnswer(uiOf(tables368, q, "en"), String(other))).toBeUndefined();
  });

  it("leave a table game that did not opt in without hints or reasons", () => {
    const q = g2Tables.generateQuestion(1, 3);
    expect(Object.keys(uiOf(g2Tables, q, "en")).filter((k) => /^(hint|reason)/.test(k))).toEqual([]);
  });
});
