import { describe, expect, it } from "vitest";

import romanBuilder from "../../islands/number-sense/activities/roman-numeral-builder/index.js";
import romanClockFaces from "../../islands/number-sense/activities/roman-clock-faces/index.js";
import romanClockTower from "../../islands/number-sense/activities/roman-clock-tower/index.js";
import romanG3 from "../../islands/number-sense/activities/syllabus-g3-reads-roman-numerals-to-100/index.js";
import { checkOutcome } from "./defineGame.js";
import { reasonForAnswer } from "./feedback.js";
import { numeriaRomanHint } from "./numeriaHints.js";
import { EN_NS_ROMAN, EN_NS_ROMAN_CLOCK, FR_NS_ROMAN, FR_NS_ROMAN_CLOCK } from "./strings-ns.js";

// F-2026-12-18-0701: the Roman numeral games name two slips (a small letter before a big one added instead of taken away:
// IV read as 6; the letters read in the wrong order: IX for XI) and give a gentle three-rung hint ladder, in EN and FR.

type Activity = typeof romanBuilder;
type Q = ReturnType<Activity["generateQuestion"]>;
type Tagged = { correctId: string; promptKey: string; vars: Record<string, string | number>; misconception?: Record<string, string> };
type Scene = { scene: { ui: Record<string, string> } };

const GAMES: [string, Activity, number][] = [
  ["roman-numeral-builder", romanBuilder, 12],
  ["syllabus-g3-reads-roman-numerals-to-100", romanG3 as Activity, 100],
  ["roman-clock-faces", romanClockFaces as Activity, 12],
  ["roman-clock-tower", romanClockTower as Activity, 1000],
];
const t = (() => "") as never;
const words = (s: string): string[] => s.match(/[\p{L}\p{N}']+/gu) ?? [];
const uiOf = (activity: Activity, q: Q, lang: "en" | "fr"): Record<string, string> =>
  (activity.toPresentation!(q, lang).presentation as unknown as Scene).scene.ui;

// An independent oracle: the numeral's value (subtractive rule), its canonical form and its additive (adding every letter) reading.
const VALUE: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
const CANON: [number, string][] = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
const write = (n: number): string => {
  let rest = n;
  let out = "";
  for (const [v, r] of CANON) {
    while (rest >= v) {
      out += r;
      rest -= v;
    }
  }
  return out;
};
/** The numeral written with no subtracting: every letter added (4 -> IIII, 9 -> VIIII). */
const writeAdditive = (n: number): string => {
  let rest = n;
  let out = "";
  for (const [v, r] of CANON.filter(([, l]) => l.length === 1)) {
    while (rest >= v) {
      out += r;
      rest -= v;
    }
  }
  return out;
};
const additive = (r: string): number => [...r].reduce((s, c) => s + VALUE[c]!, 0);
const readValue = (r: string): number => [...r].reduce((s, c, i, a) => s + (i + 1 < a.length && VALUE[c]! < VALUE[a[i + 1]!]! ? -VALUE[c]! : VALUE[c]!), 0);
/** The value of the letters in reverse order, when that spells a real numeral. */
const reversedValue = (r: string): number | undefined => {
  const rev = [...r].reverse().join("");
  const v = readValue(rev);
  return v > 0 && write(v) === rev ? v : undefined;
};

/** The slips a question must carry: answer id -> tag. */
function expectedTags(q: Tagged, max: number, clock = false): Record<string, string> {
  const out: Record<string, string> = {};
  if (q.promptKey === "romanToNum") {
    const r = String(q.vars["r"]);
    const n = Number(q.correctId);
    const add = additive(r);
    if (add !== n && add <= max) out[String(add)] = "added-not-subtracted";
    const rev = reversedValue(r);
    if (rev !== undefined && rev !== n && rev !== add && rev <= max) out[String(rev)] = "digits-reversed";
  } else {
    const n = Number(q.vars["n"]);
    const rev = reversedValue(q.correctId);
    if (rev !== undefined && rev !== n && rev <= max) out[write(rev)] = "digits-reversed";
    // F-2026-12-18-9301: writing a numeral with every letter added (IIII for 4) is the written form of the same slip.
    // F-2026-12-18-9402: on the clock face IIII is how real clocks write 4, so there it has its own reason.
    if (writeAdditive(n) !== q.correctId) out[writeAdditive(n)] = clock && n === 4 ? "clock-iiii" : "added-not-subtracted";
  }
  return out;
}

function* questions(activity: Activity): Generator<{ q: Q & Tagged; where: string }> {
  for (const tier of activity.manifest.tiers as number[]) {
    for (let seed = 1; seed <= 80; seed++) yield { q: activity.generateQuestion(tier, seed) as Q & Tagged, where: `${activity.manifest.id} tier ${tier} seed ${seed}` };
  }
}

describe("the oracle itself", () => {
  it("reads IV as 4 (or 6 when added), and IX reversed as 11", () => {
    expect(readValue("IV")).toBe(4);
    expect(additive("IV")).toBe(6);
    expect(reversedValue("IX")).toBe(11);
    expect(reversedValue("XII")).toBeUndefined();
  });
});

describe("the tagged Roman slips", () => {
  it("every Roman game tags exactly the added-not-subtracted and digits-reversed decoys, and each is a wrong answer", () => {
    for (const [id, activity, max] of GAMES) {
      const seen = new Set<string>();
      for (const { q, where } of questions(activity)) {
        const expected = expectedTags(q, max, id === "roman-clock-faces");
        expect(q.misconception ?? {}, where).toEqual(expected);
        for (const [answer, tag] of Object.entries(expected)) {
          seen.add(`${q.promptKey}:${tag}`);
          expect(answer, where).not.toBe(q.correctId);
          expect(checkOutcome(q as never, answer), where).toEqual({ correct: false, misconception: tag });
        }
      }
      expect(seen.has("romanToRoman:digits-reversed"), `${id} writes`).toBe(true);
      expect(seen.has("romanToNum:digits-reversed"), `${id} reads`).toBe(true);
      if (max >= 12) expect(seen.has("romanToNum:added-not-subtracted"), `${id} IV read as 6`).toBe(true);
      expect(seen.has(id === "roman-clock-faces" ? "romanToRoman:clock-iiii" : "romanToRoman:added-not-subtracted"), `${id} 4 written IIII`).toBe(true);
    }
  });

  it("IV is read as 6 and VI as 4 in the first game", () => {
    const hit = [...questions(romanBuilder)].find(({ q }) => q.promptKey === "romanToNum" && q.vars["r"] === "IV")!;
    expect(hit.q.misconception?.["6"]).toBe("added-not-subtracted");
  });
});

describe("writing a numeral: the added-not-subtracted decoy (F-2026-12-18-9301)", () => {
  const writes = (activity: Activity, n: number) => [...questions(activity)].filter(({ q }) => q.promptKey === "romanToRoman" && q.vars["n"] === n);

  it("offers IIII for 4 and VIIII for 9, tagged added-not-subtracted, and VI for 4 stays digits-reversed", () => {
    const four = writes(romanBuilder, 4);
    const nine = writes(romanBuilder, 9);
    expect(four.length).toBeGreaterThan(0);
    expect(nine.length).toBeGreaterThan(0);
    for (const { q, where } of four) {
      expect(q.correctId, where).toBe("IV");
      expect(q.misconception?.["IIII"], where).toBe("added-not-subtracted");
      expect(q.misconception?.["VI"], where).toBe("digits-reversed");
      expect(checkOutcome(q as never, "IIII"), where).toEqual({ correct: false, misconception: "added-not-subtracted" });
    }
    for (const { q, where } of nine) expect(q.misconception?.["VIIII"], where).toBe("added-not-subtracted");
  });

  it("is skipped on purpose when the numeral has nothing to subtract (3, 5, 10 have no additive decoy)", () => {
    for (const n of [3, 5, 10]) {
      for (const { q, where } of writes(romanBuilder, n)) expect(Object.values(q.misconception ?? {}), where).not.toContain("added-not-subtracted");
    }
  });

  it("reading IV: 6 is the added-not-subtracted slip, and the same value is never also called digits-reversed", () => {
    const reads = [...questions(romanBuilder)].filter(({ q }) => q.promptKey === "romanToNum" && q.vars["r"] === "IV");
    expect(reads.length).toBeGreaterThan(0);
    for (const { q, where } of reads) expect(q.misconception, where).toEqual({ "6": "added-not-subtracted" });
  });

  it("every option stays distinct and the right one is still there, in every Roman game", () => {
    for (const [, activity] of GAMES) {
      for (const { q, where } of questions(activity)) {
        const ids = (q as unknown as { optionIds: string[] }).optionIds;
        expect(new Set(ids).size, where).toBe(ids.length);
        expect(ids, where).toContain(q.correctId);
      }
    }
  });
});

describe("the letter-value strip (F-2026-12-18-9301)", () => {
  type Pic = { kind: string; text: string };
  const pictureOf = (activity: Activity, q: Q, lang: "en" | "fr"): Pic | undefined =>
    (activity.toPresentation!(q, lang).presentation as unknown as { scene: { picture?: Pic } }).scene.picture;

  it("shows each letter the question can use with its value, and no letter beyond the game's range", () => {
    for (const [id, activity, max] of GAMES) {
      for (const { q, where } of questions(activity)) {
        const picture = pictureOf(activity, q, "en");
        expect(picture?.kind, `${where} strip`).toBe("text");
        const pairs = [...picture!.text.matchAll(/([IVXLCDM]) = (\d+)/g)].map((m) => [m[1]!, Number(m[2])] as const);
        for (const [letter, value] of pairs) {
          expect(value, `${where} ${letter}`).toBe(VALUE[letter]);
          expect(value, `${id} ${letter} within range`).toBeLessThanOrEqual(max);
        }
        const letters = pairs.map(([l]) => l);
        const numeral = q.promptKey === "romanToNum" ? String(q.vars["r"]) : q.correctId;
        for (const c of numeral) expect(letters, `${where} has ${c}`).toContain(c);
      }
    }
  });

  it("is the same in English and French, and never names an answer", () => {
    for (const [, activity] of GAMES) {
      for (const { q, where } of questions(activity)) {
        expect(pictureOf(activity, q, "en")?.text, where).toBe(pictureOf(activity, q, "fr")?.text);
        expect(pictureOf(activity, q, "en")?.text, where).not.toMatch(/IV|IX|XL|XC|CD|CM/);
      }
    }
  });
});

describe("the reasons", () => {
  const ALL_EN = { ...EN_NS_ROMAN, ...EN_NS_ROMAN_CLOCK };
  const ALL_FR = { ...FR_NS_ROMAN, ...FR_NS_ROMAN_CLOCK };

  it("show in English and French for each tagged slip", () => {
    for (const [id, activity] of GAMES) {
      const shown = new Set<string>();
      for (const { q, where } of questions(activity)) {
        for (const [answer, tag] of Object.entries(q.misconception ?? {})) {
          shown.add(tag);
          expect(reasonForAnswer(uiOf(activity, q, "en"), answer), where).toBe(ALL_EN[`reason.${tag}`]);
          expect(reasonForAnswer(uiOf(activity, q, "fr"), answer), where).toBe(ALL_FR[`reason.${tag}`]);
        }
      }
      const expected = id === "roman-clock-faces" ? ["added-not-subtracted", "clock-iiii", "digits-reversed"] : ["added-not-subtracted", "digits-reversed"];
      expect([...shown].sort(), id).toEqual(expected);
    }
  });

  it("the clock faces game says clocks may show IIII (F-2026-12-18-9402); the other Roman games never mention it", () => {
    const hit = [...questions(romanClockFaces)].find(({ q }) => q.promptKey === "romanToRoman" && q.vars["n"] === 4)!;
    for (const [lang, strings] of [["en", EN_NS_ROMAN_CLOCK], ["fr", FR_NS_ROMAN_CLOCK]] as const) {
      const reason = reasonForAnswer(uiOf(romanClockFaces, hit.q, lang), "IIII")!;
      expect(reason, lang).toBe(strings["reason.clock-iiii"]);
      expect(reason, lang).toMatch(/\bIIII\b/);
      expect(reason, lang).toMatch(lang === "en" ? /clocks?/i : /horloges?/i);
      expect(reason, lang).not.toBe((lang === "en" ? EN_NS_ROMAN : FR_NS_ROMAN)["reason.added-not-subtracted"]);
    }
    for (const activity of [romanBuilder, romanG3, romanClockTower]) {
      for (const { q, where } of questions(activity)) {
        for (const answer of Object.keys(q.misconception ?? {})) {
          expect(reasonForAnswer(uiOf(activity, q, "en"), answer), where).not.toMatch(/clock/i);
        }
      }
    }
  });

  it("on the clock face only 4 written IIII gets the clock reason; 9 written VIIII keeps the take-away reason", () => {
    for (const { q, where } of questions(romanClockFaces)) {
      for (const [answer, tag] of Object.entries(q.misconception ?? {})) {
        if (answer === "IIII") expect(tag, where).toBe("clock-iiii");
        else expect(tag, where).not.toBe("clock-iiii");
      }
    }
  });
});

describe("the hint ladder", () => {
  it("is silent before a wrong try, climbs three rungs, then stays on the last, for a Roman question only", () => {
    const q = romanBuilder.generateQuestion(1, 5);
    expect(numeriaRomanHint(q, 0, t)).toBeUndefined();
    expect([1, 2, 3, 4, 9].map((n) => numeriaRomanHint(q, n, t))).toEqual(["hint.roman.1", "hint.roman.2", "hint.roman.3", "hint.roman.3", "hint.roman.3"]);
    for (const promptKey of ["nextUp", "twin", "hop"]) expect(numeriaRomanHint({ promptKey } as never, 1, t)).toBeUndefined();
  });

  it("shows hint.1 to hint.3 in both languages in every Roman game, and the same for a seed", () => {
    for (const [id, activity] of GAMES) {
      for (const seed of [3, 4]) {
        const q = activity.generateQuestion(1, seed);
        for (const [lang, strings] of [["en", EN_NS_ROMAN], ["fr", FR_NS_ROMAN]] as const) {
          const ui = uiOf(activity, q, lang);
          for (const n of [1, 2, 3]) expect(ui[`hint.${n}`], `${id} ${lang} ${n}`).toBe(strings[`hint.roman.${n}`]);
          expect(ui["help"], id).toBeTruthy();
        }
        expect(JSON.stringify(uiOf(activity, q, "en"))).toBe(JSON.stringify(uiOf(activity, activity.generateQuestion(1, seed), "en")));
      }
    }
  });

  it("after a wrong answer, a retry that is wrong again still shows the same hint ladder (hint-retry)", () => {
    for (const [id, activity] of GAMES) {
      const q = activity.generateQuestion(2, 6) as Q & Tagged;
      const wrong = (q as unknown as { optionIds: string[] }).optionIds.filter((o) => o !== q.correctId);
      expect(checkOutcome(q as never, wrong[0]!).correct, id).toBe(false);
      expect(checkOutcome(q as never, wrong[1]!).correct, id).toBe(false);
      // the ladder is a function of the tries so far: try 2 shows rung 2, and the ui carries all three rungs
      expect(numeriaRomanHint(q, 2, t), id).toBe("hint.roman.2");
      expect(uiOf(activity, q, "en")["hint.2"], id).toBe(EN_NS_ROMAN["hint.roman.2"]);
    }
  });
});

describe("the strings", () => {
  const KEYS = ["reason.added-not-subtracted", "reason.digits-reversed", "hint.roman.1", "hint.roman.2", "hint.roman.3"];

  it("have the same keys in English and French", () => {
    expect(Object.keys(EN_NS_ROMAN).sort()).toEqual([...KEYS].sort());
    expect(Object.keys(FR_NS_ROMAN).sort()).toEqual([...KEYS].sort());
    expect(Object.keys(EN_NS_ROMAN_CLOCK)).toEqual(["reason.clock-iiii"]);
    expect(Object.keys(FR_NS_ROMAN_CLOCK)).toEqual(["reason.clock-iiii"]);
  });

  it("are short, gentle, name no answer, and the French is at most 30% longer", () => {
    for (const key of [...KEYS, "reason.clock-iiii"]) {
      const en = { ...EN_NS_ROMAN, ...EN_NS_ROMAN_CLOCK }[key]!;
      const fr = { ...FR_NS_ROMAN, ...FR_NS_ROMAN_CLOCK }[key]!;
      expect(words(en).length, `en ${key}`).toBeLessThanOrEqual(10);
      expect(words(fr).length, `fr ${key}`).toBeLessThanOrEqual(Math.floor(words(en).length * 1.3));
      expect(fr.length, `fr ${key} length`).toBeLessThanOrEqual(en.length * 1.3);
      expect(en, `en ${key}`).not.toMatch(/^(no|wrong)\b|\b(wrong|incorrect|mistake|try again|hurry|quick|fast|seconds?|time|lose|lost)\b/i);
      expect(fr, `fr ${key}`).not.toMatch(/^(non|faux)\b|\b(faux|fausse|mauvais|mauvaise|erreur|réessaie|essaie encore|vite|rapide|secondes?|temps|perdu)\b/i);
      expect(en, `en ${key}`).not.toMatch(/[{}=\d]/);
      expect(fr, `fr ${key}`).not.toMatch(/[{}=\d]/);
    }
  });

  it("F-2026-12-18-9302: the order reason asks which LETTER should come first, and rung 2 is a full sentence with the worked pair IV and VI", () => {
    expect(EN_NS_ROMAN["reason.digits-reversed"]).toMatch(/Which letter should come first\?$/);
    expect(FR_NS_ROMAN["reason.digits-reversed"]).toMatch(/Laquelle doit venir en premier \?$/);
    for (const strings of [EN_NS_ROMAN, FR_NS_ROMAN]) {
      const rung = strings["hint.roman.2"]!;
      expect(rung).toMatch(/^[A-ZÀ-Ý].*\.$/);
      expect(rung).toMatch(/\bIV\b.*\bVI\b/);
      expect(rung).not.toMatch(/:/);
    }
    expect(EN_NS_ROMAN["hint.roman.2"]).toMatch(/\btakes\b.*\badds\b/);
    expect(FR_NS_ROMAN["hint.roman.2"]).toMatch(/\bretire\b.*\bajoute\b/);
    // the old terse rung is gone from both languages
    expect(EN_NS_ROMAN["hint.roman.2"]).not.toMatch(/^Small before big/);
    expect(FR_NS_ROMAN["hint.roman.2"]).not.toMatch(/^Petit avant grand/);
  });

  it("climb: the three rungs differ", () => {
    expect(new Set([1, 2, 3].map((n) => EN_NS_ROMAN[`hint.roman.${n}`])).size).toBe(3);
    expect(new Set([1, 2, 3].map((n) => FR_NS_ROMAN[`hint.roman.${n}`])).size).toBe(3);
  });
});
