import { describe, expect, it } from "vitest";

import oddEvenLastDigit from "../../islands/number-sense/activities/last-digit-odd-even-sort/index.js";
import oddEvenParty from "../../islands/number-sense/activities/odd-even-pairing-party/index.js";
import { checkOutcome } from "./defineGame.js";
import { reasonForAnswer } from "./feedback.js";
import { numeriaOddEvenHint } from "./numeriaHints.js";
import { EN_NS_ODDEVEN, FR_NS_ODDEVEN } from "./strings-ns.js";

// F-2026-12-18-0802: the odd / even sorting games name three slips (a two-digit number judged by its first digit; a ten
// called odd; a three-digit number judged by its middle digit) and give a gentle three-rung hint ladder, in EN and FR.
// A decoy is a whole sorting with ONE kind of slip applied to every number it touches, and a slip is tagged only when it
// really flips a number. The old all-odd / all-even decoys named no misconception.

type Activity = typeof oddEvenParty;
type Q = ReturnType<Activity["generateQuestion"]>;
type Tagged = { correctId: string; payload: { items: { id: string }[] }; optionIds: string[]; misconception?: Record<string, string> };
type Scene = { scene: { ui: Record<string, string> } };

const GAMES: [string, Activity][] = [
  ["odd-even-pairing-party", oddEvenParty],
  ["last-digit-odd-even-sort", oddEvenLastDigit as Activity],
];
const t = (() => "") as never;
const words = (s: string): string[] => s.match(/[\p{L}\p{N}']+/gu) ?? [];
const uiOf = (activity: Activity, q: Q, lang: "en" | "fr"): Record<string, string> =>
  (activity.toPresentation!(q, lang).presentation as unknown as Scene).scene.ui;

// An independent oracle. The numbers of a question are its sort items; the right sorting is by the last digit.
const numbersOf = (q: Tagged): number[] => q.payload.items.map((i) => Number(i.id));
const parity = (n: number): "odd" | "even" => (n % 2 === 0 ? "even" : "odd");
const flip = (p: "odd" | "even"): "odd" | "even" => (p === "even" ? "odd" : "even");
const digitsOf = (n: number): number[] => [...String(n)].map(Number);
/** The sorting a child gives who judges the numbers of `slipped` by the wrong thing: those numbers land in the other bin. */
const sortingWith = (nums: number[], slipped: number[]): string => nums.map((n) => `${n}=${slipped.includes(n) ? flip(parity(n)) : parity(n)}`).join(",");
const sortingOf = (nums: number[]): string => sortingWith(nums, []);

/** The numbers each slip really flips: the ones whose wrong judgement differs from the right one. */
function flippedBy(nums: number[]): [string, number[]][] {
  const ends0 = (n: number) => n >= 10 && n % 10 === 0;
  return [
    // a ten, twenty, thirty... called odd
    ["ten-ending-odd", nums.filter(ends0)],
    // two or more digits, judged by the first digit (27 -> 2 -> even); a ten is left to the ten slip
    ["first-digit-judged", nums.filter((n) => n >= 10 && !ends0(n) && digitsOf(n)[0]! % 2 !== n % 2)],
    // three digits, judged by the middle digit (a ten is left to the ten slip)
    ["middle-digit-judged", nums.filter((n) => n >= 100 && !ends0(n) && digitsOf(n)[1]! % 2 !== n % 2)],
  ];
}

/** The slips a question must carry: answer id -> tag. A slip that flips nothing is not tagged; the first of two equal answers wins. */
function expectedTags(q: Tagged): Record<string, string> {
  const nums = numbersOf(q);
  const out: Record<string, string> = {};
  for (const [tag, flipped] of flippedBy(nums)) {
    if (flipped.length === 0) continue;
    const answer = sortingWith(nums, flipped);
    if (out[answer] === undefined) out[answer] = tag;
  }
  return out;
}

function* questions(activity: Activity): Generator<{ q: Q & Tagged; where: string }> {
  for (const tier of activity.manifest.tiers as number[]) {
    for (let seed = 1; seed <= 80; seed++) yield { q: activity.generateQuestion(tier, seed) as Q & Tagged, where: `${activity.manifest.id} tier ${tier} seed ${seed}` };
  }
}

describe("the oracle itself", () => {
  it("flips 27 by its first digit, 30 as a ten, 452 by its middle digit", () => {
    expect(flippedBy([27, 30, 452, 8])).toEqual([["ten-ending-odd", [30]], ["first-digit-judged", [27]], ["middle-digit-judged", [452]]]);
    expect(flippedBy([1, 2, 3, 4])).toEqual([["ten-ending-odd", []], ["first-digit-judged", []], ["middle-digit-judged", []]]);
    expect(sortingWith([27, 8], [27])).toBe("27=even,8=even");
  });
});

describe("the tagged odd / even slips", () => {
  it("every game tags exactly the slips that flip a number, and each is a wrong sorting", () => {
    for (const [id, activity] of GAMES) {
      const seen = new Set<string>();
      for (const { q, where } of questions(activity)) {
        const expected = expectedTags(q);
        expect(q.misconception ?? {}, where).toEqual(expected);
        for (const [answer, tag] of Object.entries(expected)) {
          seen.add(tag);
          expect(answer, where).not.toBe(q.correctId);
          expect(q.optionIds, where).toContain(answer);
          expect(checkOutcome(q as never, answer), where).toEqual({ correct: false, misconception: tag });
        }
      }
      expect([...seen].sort(), id).toEqual(["first-digit-judged", "middle-digit-judged", "ten-ending-odd"]);
    }
  });

  it("the right sorting is by the last digit, and has both an odd and an even number", () => {
    for (const [, activity] of GAMES) {
      for (const { q, where } of questions(activity)) {
        expect(q.correctId, where).toBe(sortingOf(numbersOf(q)));
        expect(q.correctId, where).toMatch(/=odd/);
        expect(q.correctId, where).toMatch(/=even/);
      }
    }
  });

  it("27 beside a ten: 27 called even is first-digit-judged and 30 called odd is ten-ending-odd", () => {
    const hit = [...questions(oddEvenParty)].find(({ q }) => {
      const nums = numbersOf(q);
      return nums.some((n) => n >= 10 && n % 10 !== 0 && digitsOf(n)[0]! % 2 !== n % 2) && nums.some((n) => n >= 10 && n % 10 === 0);
    })!;
    expect(Object.values(hit.q.misconception ?? {})).toEqual(expect.arrayContaining(["first-digit-judged", "ten-ending-odd"]));
  });

  it("an untagged filler decoy is a single number flipped, never everything odd or everything even", () => {
    for (const [, activity] of GAMES) {
      for (const { q, where } of questions(activity)) {
        const tags = q.misconception ?? {};
        const nums = numbersOf(q);
        for (const answer of q.optionIds.filter((o) => o !== q.correctId && tags[o] === undefined)) {
          const single = nums.some((n) => answer === sortingWith(nums, [n]));
          expect(single, `${where}: ${answer}`).toBe(true);
        }
      }
    }
  });

  it("every option stays distinct, the right one is there, and there are three or four of them", () => {
    for (const [, activity] of GAMES) {
      for (const { q, where } of questions(activity)) {
        expect(new Set(q.optionIds).size, where).toBe(q.optionIds.length);
        expect(q.optionIds, where).toContain(q.correctId);
        expect(q.optionIds.length, where).toBeGreaterThanOrEqual(3);
        expect(q.optionIds.length, where).toBeLessThanOrEqual(4);
      }
    }
  });

  it("is the same for the same seed", () => {
    for (const [, activity] of GAMES) expect(JSON.stringify(activity.generateQuestion(2, 9))).toBe(JSON.stringify(activity.generateQuestion(2, 9)));
  });
});

describe("the reasons", () => {
  it("show in English and French for each tagged slip, in both games", () => {
    for (const [id, activity] of GAMES) {
      const shown = new Set<string>();
      for (const { q, where } of questions(activity)) {
        for (const [answer, tag] of Object.entries(q.misconception ?? {})) {
          shown.add(tag);
          expect(reasonForAnswer(uiOf(activity, q, "en"), answer), where).toBe(EN_NS_ODDEVEN[`reason.${tag}`]);
          expect(reasonForAnswer(uiOf(activity, q, "fr"), answer), where).toBe(FR_NS_ODDEVEN[`reason.${tag}`]);
        }
      }
      expect([...shown].sort(), id).toEqual(["first-digit-judged", "middle-digit-judged", "ten-ending-odd"]);
    }
  });
});

describe("the hint ladder", () => {
  it("is silent before a wrong try, climbs three rungs, then stays on the last, for an odd / even question only", () => {
    const q = oddEvenParty.generateQuestion(1, 5);
    expect(numeriaOddEvenHint(q, 0, t)).toBeUndefined();
    expect([1, 2, 3, 4, 9].map((n) => numeriaOddEvenHint(q, n, t))).toEqual(["hint.oddEven.1", "hint.oddEven.2", "hint.oddEven.3", "hint.oddEven.3", "hint.oddEven.3"]);
    for (const promptKey of ["nextUp", "romanToNum", "hop"]) expect(numeriaOddEvenHint({ promptKey } as never, 1, t)).toBeUndefined();
  });

  it("shows hint.1 to hint.3 in both languages in both games, and the same for a seed", () => {
    for (const [id, activity] of GAMES) {
      for (const seed of [3, 4]) {
        const q = activity.generateQuestion(1, seed);
        for (const [lang, strings] of [["en", EN_NS_ODDEVEN], ["fr", FR_NS_ODDEVEN]] as const) {
          const ui = uiOf(activity, q, lang);
          for (const n of [1, 2, 3]) expect(ui[`hint.${n}`], `${id} ${lang} ${n}`).toBe(strings[`hint.oddEven.${n}`]);
          expect(ui["help"], id).toBeTruthy();
        }
        expect(JSON.stringify(uiOf(activity, q, "en"))).toBe(JSON.stringify(uiOf(activity, activity.generateQuestion(1, seed), "en")));
      }
    }
  });

  it("after a wrong sorting, a second wrong sorting still shows the same ladder (hint-retry)", () => {
    for (const [id, activity] of GAMES) {
      const q = activity.generateQuestion(2, 6) as Q & Tagged;
      const wrong = q.optionIds.filter((o) => o !== q.correctId);
      expect(checkOutcome(q as never, wrong[0]!).correct, id).toBe(false);
      expect(checkOutcome(q as never, wrong[1]!).correct, id).toBe(false);
      expect(numeriaOddEvenHint(q, 2, t), id).toBe("hint.oddEven.2");
      expect(uiOf(activity, q, "en")["hint.2"], id).toBe(EN_NS_ODDEVEN["hint.oddEven.2"]);
    }
  });
});

describe("the strings", () => {
  const KEYS = ["reason.ten-ending-odd", "reason.first-digit-judged", "reason.middle-digit-judged", "hint.oddEven.1", "hint.oddEven.2", "hint.oddEven.3"];

  it("have the same keys in English and French", () => {
    expect(Object.keys(EN_NS_ODDEVEN).sort()).toEqual([...KEYS].sort());
    expect(Object.keys(FR_NS_ODDEVEN).sort()).toEqual([...KEYS].sort());
  });

  it("are short, gentle, and the French is at most 30% longer", () => {
    for (const key of KEYS) {
      const en = EN_NS_ODDEVEN[key]!;
      const fr = FR_NS_ODDEVEN[key]!;
      expect(words(en).length, `en ${key}`).toBeLessThanOrEqual(15);
      expect(words(fr).length, `fr ${key}`).toBeLessThanOrEqual(Math.floor(words(en).length * 1.3));
      expect(fr.length, `fr ${key} length`).toBeLessThanOrEqual(en.length * 1.3);
      expect(en, `en ${key}`).not.toMatch(/^(no|wrong)\b|\b(wrong|incorrect|mistake|try again|hurry|quick|fast|seconds?|time|lose|lost)\b/i);
      expect(fr, `fr ${key}`).not.toMatch(/^(non|faux)\b|\b(faux|fausse|mauvais|mauvaise|erreur|réessaie|essaie encore|vite|rapide|secondes?|temps|perdu)\b/i);
      expect(en, `en ${key}`).not.toMatch(/[{}=]/);
      expect(fr, `fr ${key}`).not.toMatch(/[{}=]/);
    }
  });

  it("the three rungs differ, and the first two never name a digit rule or a number", () => {
    expect(new Set([1, 2, 3].map((n) => EN_NS_ODDEVEN[`hint.oddEven.${n}`])).size).toBe(3);
    expect(new Set([1, 2, 3].map((n) => FR_NS_ODDEVEN[`hint.oddEven.${n}`])).size).toBe(3);
    for (const n of [1, 2]) {
      expect(EN_NS_ODDEVEN[`hint.oddEven.${n}`], `en ${n}`).not.toMatch(/\d|odd|even|digit/i);
      expect(FR_NS_ODDEVEN[`hint.oddEven.${n}`], `fr ${n}`).not.toMatch(/\d|\bpairs?\b|impairs?|chiffre/i);
    }
  });

  it("climb from counters, to two columns of dots, to the last digit, with the same pair / paire wording in both languages", () => {
    expect(EN_NS_ODDEVEN["hint.oddEven.1"]).toMatch(/counters in pairs/i);
    expect(FR_NS_ODDEVEN["hint.oddEven.1"]).toMatch(/\bpaires\b/);
    expect(EN_NS_ODDEVEN["hint.oddEven.2"]).toMatch(/two columns/i);
    expect(FR_NS_ODDEVEN["hint.oddEven.2"]).toMatch(/deux colonnes/);
    expect(EN_NS_ODDEVEN["hint.oddEven.3"]).toMatch(/last digit/i);
    expect(EN_NS_ODDEVEN["hint.oddEven.3"]).toMatch(/0, 2, 4, 6 or 8/);
    expect(FR_NS_ODDEVEN["hint.oddEven.3"]).toMatch(/dernier chiffre/);
    expect(FR_NS_ODDEVEN["hint.oddEven.3"]).toMatch(/0, 2, 4, 6 ou 8/);
  });

  // F-2026-12-18-0802 polish: reviewer wording notes, each pinned in both languages (an assertion fails on the old wording).
  it("the middle-digit reason says the middle digit does not matter, then points to the last digit", () => {
    expect(EN_NS_ODDEVEN["reason.middle-digit-judged"]).toBe("The middle digit doesn't matter here. Look at the last digit.");
    // not "Ne regarde pas ...": the slip contract forbids a reason that opens with a negative word
    expect(FR_NS_ODDEVEN["reason.middle-digit-judged"]).toBe("Le chiffre du milieu ne compte pas ici. Regarde le dernier chiffre.");
    expect(FR_NS_ODDEVEN["reason.middle-digit-judged"]).not.toMatch(/\bLaisse\b/);
  });

  it("rung 1 is not tied to counters on the table: big numbers are pictured, and French names no pronoun-only question", () => {
    expect(EN_NS_ODDEVEN["hint.oddEven.1"]).toBe("Picture that many counters in pairs. Is one left over?");
    expect(FR_NS_ODDEVEN["hint.oddEven.1"]).toBe("Imagine ce nombre de jetons en paires. Est-ce qu'il en reste un ?");
    expect(FR_NS_ODDEVEN["hint.oddEven.1"]).not.toMatch(/reste-t-il/);
  });

  it("rung 2 asks about the columns by name in French (no bare 'Sont-elles')", () => {
    expect(FR_NS_ODDEVEN["hint.oddEven.2"]).toBe("Dessine les points en deux colonnes. Les colonnes sont pareilles ?");
    expect(FR_NS_ODDEVEN["hint.oddEven.2"]).not.toMatch(/Sont-elles/);
  });

  it("rung 3 bridges from pairing to the last digit: tens pair up, so only the last digit is left to decide", () => {
    expect(EN_NS_ODDEVEN["hint.oddEven.3"]).toMatch(/^Tens pair up\. The last digit decides/);
    expect(FR_NS_ODDEVEN["hint.oddEven.3"]).toMatch(/^Les dizaines font des paires\. Le dernier chiffre décide/);
  });
});
