import { describe, expect, it } from "vitest";

import crate from "../../islands/operations/activities/carry-the-crate/index.js";
import bridge from "../../islands/operations/activities/sum-bridge-puzzle/index.js";
import broken from "../../islands/operations/activities/broken-column-hunt/index.js";
import slipHunt from "../../islands/operations/activities/column-slip-hunt/index.js";
import station from "../../islands/operations/activities/exchange-station/index.js";
import drawBlocks from "../../islands/operations/activities/draw-the-blocks-subtract/index.js";
import regroup from "../../islands/operations/activities/regroup-the-blocks/index.js";
import g3Columns from "../../islands/operations/activities/syllabus-g3-add-subtract-three-digit-columns/index.js";
import { checkOutcome } from "./defineGame.js";
import { reasonForAnswer } from "./feedback.js";
import { columnHint } from "./operonHints.js";
import { EN_OP_COLUMN, FR_OP_COLUMN } from "./strings-op.js";

// F-2026-12-17-0104: Operon column addition and subtraction give a reason for a tagged wrong answer and a three-step hint.

const KEYS = ["reason.smaller-from-larger", "reason.colZeros.smaller-from-larger", "reason.forgot-carry", ...["colSub", "colAdd", "colError", "colZeros"].flatMap((k) => [1, 2, 3].map((n) => `hint.${k}.${n}`))];
const words = (s: string): string[] => s.match(/[\p{L}\p{N}']+/gu) ?? [];

type Scene = { scene: { ui: Record<string, string> } };
const uiOf = (activity: typeof crate, q: ReturnType<typeof crate.generateQuestion>, lang: "en" | "fr"): Record<string, string> =>
  (activity.toPresentation!(q, lang).presentation as unknown as Scene).scene.ui;

/** A seed whose question carries a misconception tag (the trap answer differs from the right one). */
function trapSeed(activity: typeof crate): { q: ReturnType<typeof crate.generateQuestion>; tagged: string; tag: string } {
  for (let seed = 1; seed < 400; seed++) {
    const q = activity.generateQuestion(1, seed);
    const tags = q["misconception"] as Record<string, string> | undefined;
    const first = Object.entries(tags ?? {})[0];
    if (first !== undefined) return { q, tagged: first[0], tag: first[1] };
  }
  throw new Error("no tagged question found");
}

describe("the strings", () => {
  it("define every ladder rung and reason in English and French", () => {
    for (const key of KEYS) {
      expect(EN_OP_COLUMN[key], `en ${key}`).toBeTruthy();
      expect(FR_OP_COLUMN[key], `fr ${key}`).toBeTruthy();
    }
    expect(Object.keys(FR_OP_COLUMN).sort()).toEqual(Object.keys(EN_OP_COLUMN).sort());
    expect(Object.keys(EN_OP_COLUMN).sort()).toEqual([...KEYS].sort());
  });

  it("follow the wording rubric: at most 10 words (the Grade 2 limit), no blame or banned words, French at most 30% longer", () => {
    for (const key of KEYS) {
      const en = EN_OP_COLUMN[key]!;
      const fr = FR_OP_COLUMN[key]!;
      expect(words(en).length, `en ${key}`).toBeLessThanOrEqual(10);
      expect(words(fr).length, `fr ${key}`).toBeLessThanOrEqual(Math.floor(words(en).length * 1.3));
      expect(fr.length, `fr ${key} length`).toBeLessThanOrEqual(en.length * 1.3);
      expect(en, `en ${key}`).not.toMatch(/\b(wrong|total|try again|incorrect|mistake)\b/i);
      expect(fr, `fr ${key}`).not.toMatch(/\b(faux|fausse|mauvais|mauvaise|erreur|total|réessaie|essaie encore)\b/i);
      expect(en, `en ${key}`).not.toContain("{");
      expect(fr, `fr ${key}`).not.toContain("{");
    }
  });

  it("climb from the ones column, to a ten-block cue, to a first column that never names an answer", () => {
    for (const k of ["colSub", "colAdd"]) expect(EN_OP_COLUMN[`hint.${k}.1`], k).toMatch(/^Start with the ones\. Check each column\.$/);
    expect(EN_OP_COLUMN["hint.colSub.2"]).toMatch(/trade 1 ten block for 10 ones/i);
    expect(EN_OP_COLUMN["hint.colAdd.2"]).toMatch(/10 ones make 1 ten block/i);
    // rung 3 escalates (never repeats rung 1) and is place-generic so it also fits G4-G6 columns
    for (const k of ["colSub", "colAdd"]) {
      expect(EN_OP_COLUMN[`hint.${k}.3`], k).not.toBe(EN_OP_COLUMN[`hint.${k}.1`]);
      expect(EN_OP_COLUMN[`hint.${k}.3`], k).not.toMatch(/\bten\b/i);
      expect((EN_OP_COLUMN[`hint.${k}.3`] ?? "").split(/\s+/).length, k).toBeLessThanOrEqual(10);
    }
    // the trade is unit-neutral (the left column may be tens, hundreds...) and says it gives 10 here (so a child doesn't add 1)
    expect(EN_OP_COLUMN["hint.colSub.3"]).toBe("Trade 1 from the left column for 10 here.");
    expect(FR_OP_COLUMN["hint.colSub.3"]).toBe("Échange 1 de la colonne de gauche contre 10 ici.");
    expect(EN_OP_COLUMN["hint.colAdd.3"]).toMatch(/^Write one digit in this column\. Carry the rest left\.$/);
    for (const key of KEYS.filter((x) => x.startsWith("hint."))) expect(EN_OP_COLUMN[key], key).not.toContain("=");
  });

  it("explain why the smaller-from-larger move is not allowed, without sounding like the right move", () => {
    // F-2026-12-18-0402: opens with what to do ("Keep the order"), not a "Don't".
    expect(EN_OP_COLUMN["reason.smaller-from-larger"]).toBe("Keep the order. Trade 1 ten for 10 ones.");
    expect(EN_OP_COLUMN["reason.smaller-from-larger"]).not.toMatch(/^Don't/);
    expect(FR_OP_COLUMN["reason.smaller-from-larger"]).toBe("Garde l'ordre. Échange 1 dizaine contre 10 unités.");
    expect(FR_OP_COLUMN["reason.smaller-from-larger"]).not.toMatch(/petit du grand|^Ne /i);
  });
});


describe("the hint hook", () => {
  it("maps a column question and the number of tries to hint.<kind>.<1..3>", () => {
    const add = { promptKey: "colAdd" } as never;
    const sub = { promptKey: "colSub" } as never;
    expect([1, 2, 3, 4, 9].map((n) => columnHint(add, n, (() => "") as never))).toEqual(["hint.colAdd.1", "hint.colAdd.2", "hint.colAdd.3", "hint.colAdd.3", "hint.colAdd.3"]);
    expect([1, 2, 3].map((n) => columnHint(sub, n, (() => "") as never))).toEqual(["hint.colSub.1", "hint.colSub.2", "hint.colSub.3"]);
  });

  it("maps the find-the-slip question to hint.colError.<1..3>", () => {
    const err = { promptKey: "colError" } as never;
    expect([1, 2, 3, 5].map((n) => columnHint(err, n, (() => "") as never))).toEqual(["hint.colError.1", "hint.colError.2", "hint.colError.3", "hint.colError.3"]);
  });

  it("says nothing for any other question or before a wrong try", () => {
    const t = (() => "") as never;
    for (const promptKey of ["colCarry", "colTrade", "storyJoin", "lawSplit"]) expect(columnHint({ promptKey } as never, 1, t)).toBeUndefined();
    expect(columnHint({ promptKey: "colAdd" } as never, 0, t)).toBeUndefined();
  });
});

describe("the pilot activities", () => {
  it("show a three-step ladder for column subtraction, in both languages", () => {
    const q = station.generateQuestion(1, 5);
    for (const [lang, strings] of [["en", EN_OP_COLUMN], ["fr", FR_OP_COLUMN]] as const) {
      const ui = uiOf(station, q, lang);
      for (const n of [1, 2, 3]) expect(ui[`hint.${n}`], `${lang} ${n}`).toBe(strings[`hint.colSub.${n}`]);
      expect(ui["help"]).toBeTruthy();
    }
  });

  it("show the ladder for column addition too", () => {
    const q = crate.generateQuestion(1, 5);
    const ui = uiOf(crate, q, "en");
    for (const n of [1, 2, 3]) expect(ui[`hint.${n}`]).toBe(EN_OP_COLUMN[`hint.colAdd.${n}`]);
  });

  it("show the reason for the smaller-from-larger trap in subtraction, in both languages", () => {
    const { q, tagged, tag } = trapSeed(station);
    expect(tag).toBe("smaller-from-larger");
    expect(checkOutcome(q, tagged)).toEqual({ correct: false, misconception: "smaller-from-larger" });
    expect(reasonForAnswer(uiOf(station, q, "en"), tagged)).toBe(EN_OP_COLUMN["reason.smaller-from-larger"]);
    expect(reasonForAnswer(uiOf(station, q, "fr"), tagged)).toBe(FR_OP_COLUMN["reason.smaller-from-larger"]);
  });

  it("show the reason for the forgot-carry trap in addition", () => {
    const { q, tagged, tag } = trapSeed(crate);
    expect(tag).toBe("forgot-carry");
    expect(reasonForAnswer(uiOf(crate, q, "en"), tagged)).toBe(EN_OP_COLUMN["reason.forgot-carry"]);
  });

  it("show the find-the-slip ladder in both languages, never naming a line", () => {
    for (const activity of [broken, slipHunt]) {
      const q = activity.generateQuestion(1, 5);
      for (const [lang, strings] of [["en", EN_OP_COLUMN], ["fr", FR_OP_COLUMN]] as const) {
        const ui = uiOf(activity, q, lang);
        for (const n of [1, 2, 3]) expect(ui[`hint.${n}`], `${lang} ${n}`).toBe(strings[`hint.colError.${n}`]);
      }
    }
  });

  it("give an untagged wrong answer a hint, not a reason", () => {
    for (const [activity, family] of [[station, "colSub"], [crate, "colAdd"]] as const) {
      const { q } = trapSeed(activity);
      const ui = uiOf(activity, q, "en");
      const tags = q["misconception"] as Record<string, string>;
      let other = String(Number(q.correctId) + 1);
      while (other in tags) other = String(Number(other) + 1);
      expect(checkOutcome(q, other)).toEqual({ correct: false });
      expect(reasonForAnswer(ui, other)).toBeUndefined();
      expect(ui["hint.1"]).toBe(EN_OP_COLUMN[`hint.${family}.1`]);
    }
  });

  it("are the same for a seed, whatever the wrong answers given (pure)", () => {
    const q = station.generateQuestion(1, 11);
    expect(JSON.stringify(uiOf(station, q, "en"))).toBe(JSON.stringify(uiOf(station, station.generateQuestion(1, 11), "en")));
  });

  it("leave an activity that did not opt in without hints or reasons", () => {
    const { q } = trapSeed(bridge);
    expect(Object.keys(uiOf(bridge, q, "en")).filter((k) => /^(hint|reason)/.test(k))).toEqual([]);
  });
});

// F-2026-12-18-0206: three more column games opt in, and the forgot-carry reason no longer reads as blame.
describe("the T3 column games", () => {
  it("give hint rung 1 after one wrong answer, in both languages", () => {
    for (const [activity, family] of [[g3Columns, "colAdd"], [regroup, "colSub"], [drawBlocks, "colSub"]] as const) {
      const q = activity.generateQuestion(1, 5);
      for (const [lang, strings] of [["en", EN_OP_COLUMN], ["fr", FR_OP_COLUMN]] as const) {
        expect(uiOf(activity, q, lang)["hint.1"], `${activity.manifest.id} ${lang}`).toBe(strings[`hint.${family}.1`]);
      }
    }
  });

  it("word reason.forgot-carry without blame, with the same ten-moved-over cue in English and French", () => {
    const en = EN_OP_COLUMN["reason.forgot-carry"]!;
    const fr = FR_OP_COLUMN["reason.forgot-carry"]!;
    expect(en).not.toMatch(/you added/i);
    expect(fr).not.toMatch(/tu as additionn/i);
    expect(en).toMatch(/10 ones make 1 ten/i);
    expect(fr).toMatch(/10 unités font 1 dizaine/i);
  });
});
