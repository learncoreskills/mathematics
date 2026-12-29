import type { Activity } from "@learncoreskills/activity-kit";
import { describe, expect, it, vi } from "vitest";

import { validActivities } from "../../src/discover.js";
import { checkOutcome } from "./defineGame.js";
import { parseNumber, reasonForAnswer } from "./feedback.js";

// Walks every activity; the default 5 s is too tight while the whole suite runs.
vi.setConfig({ testTimeout: 60_000 });

// F-2026-12-18-0406 (T3 package P-2026-12-18-02, task 6): the slip contract, checked for every activity that opted in to
// named-slip feedback. An activity is opted in when its own strings carry a `reason.*` or `hint.*` key (the opt-in is
// spreading a `*Feedback` object into `defineWorldGame`), so a newly opted-in activity is covered with no list to edit.
// For each tagged wrong answer: it differs from the right answer, and a child sees a reason in English AND French that
// does not open with a negative word. Everything is seeded, so the test is deterministic.

const SEEDS = 40;
const LANGS = ["en", "fr"] as const;
type Lang = (typeof LANGS)[number];
type Scene = { scene: { ui: Record<string, string> } };

const NEGATIVE: Record<Lang, ReadonlySet<string>> = {
  en: new Set(["no", "not", "never", "nope", "wrong", "incorrect", "nothing", "none", "stop", "cannot", "dont", "isn't", "don't", "doesn't", "didn't", "can't", "won't", "wasn't", "shouldn't"]),
  fr: new Set(["ne", "n", "non", "pas", "jamais", "faux", "fausse", "incorrect", "incorrecte", "mauvais", "mauvaise", "erreur", "aucun", "aucune", "rien", "stop", "arrête", "arrete"]),
};
/** Words that only open a negative when a negation follows ("do not", "is not"). */
const NEEDS_NOT = new Set(["do", "does", "did", "is"]);

/** The first (up to three) words of a line, lower case, without punctuation, splitting "n'est" into "n" + "est". */
const opening = (text: string): string[] =>
  text.trim().toLowerCase().replace(/[’']/g, "' ").split(/\s+/).slice(0, 4).map((w) => w.replace(/[^\p{L}']/gu, "")).filter((w) => w !== "");

/** True when a reason opens with a negative word or a negated verb in its first words ("No", "Pas de", "Do not", "Don't", "Ne ... pas"). */
function opensNegative(text: string, lang: Lang): boolean {
  const words = opening(text);
  const [first = ""] = words;
  const negative = NEGATIVE[lang];
  if (negative.has(first) && !NEEDS_NOT.has(first)) return true;
  if (first.endsWith("n't") || first.endsWith("n'")) return true;
  if (NEEDS_NOT.has(first)) return words[1] === "not" || words[1] === "never";
  return words.slice(1, 3).some((w) => w === "not" || w === "never" || w.endsWith("n't") || w === "pas" || w === "jamais");
}

const optedIn = (activity: Activity): boolean =>
  LANGS.some((lang) => Object.keys(activity.strings[lang]).some((key) => key.startsWith("reason.") || key.startsWith("hint.")));

const OPTED_IN = validActivities()
  .map((d) => d.activity!)
  .filter(optedIn)
  .sort((a, b) => a.manifest.id.localeCompare(b.manifest.id));

const uiOf = (activity: Activity, question: ReturnType<Activity["generateQuestion"]>, lang: Lang): Record<string, string> =>
  (activity.toPresentation!(question, lang).presentation as unknown as Scene).scene.ui;

/** Every tagged question the activity rolls over its tiers and seeds. */
function* taggedQuestions(activity: Activity): Generator<{ q: ReturnType<Activity["generateQuestion"]>; where: string; tags: [string, string][] }> {
  for (const tier of activity.manifest.tiers) {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const q = activity.generateQuestion(tier, seed);
      const tags = Object.entries((q["misconception"] as Record<string, string> | undefined) ?? {});
      if (tags.length > 0) yield { q, where: `${activity.manifest.id} ${String(tier)}/${seed}`, tags };
    }
  }
}

describe("the negative-opening check", () => {
  it("flags a reason that opens with a negative word, in English and French", () => {
    for (const text of ["No tens to trade.", "Not that one.", "Don't add them.", "Do not copy the total.", "Never swap the order.", "Wrong way round.", "Incorrect. Try again."]) expect(opensNegative(text, "en"), text).toBe(true);
    for (const text of ["Pas de dizaine à échanger.", "Non, regarde à gauche.", "Ne copie pas le total.", "N'oublie pas l'échange.", "Jamais dans ce sens.", "Faux : change l'ordre."]) expect(opensNegative(text, "fr"), text).toBe(true);
  });

  it("lets a reason that opens with what to do (or what is true) through", () => {
    for (const text of ["Keep the order. Trade 1 ten for 10 ones.", "Keep the order. Zero has no tens. Look left.", "That is what is left. Now count the full groups.", "Counting by ones works. Now hop the whole step.", "Both sides are the same. Keep each side on its own."]) expect(opensNegative(text, "en"), text).toBe(false);
    for (const text of ["Garde l'ordre. Échange 1 dizaine contre 10 unités.", "Garde l'ordre. Zéro n'a pas de dizaine. Regarde à gauche.", "C'est le reste. Compte les groupes complets.", "Les deux côtés sont pareils. Garde chaque côté à part."]) expect(opensNegative(text, "fr"), text).toBe(false);
  });
});

describe("the slip contract for every activity that names its slips", () => {
  it("finds the opted-in activities from their strings, not a hand-kept list", () => {
    expect(OPTED_IN.length, "opted-in activities discovered").toBeGreaterThanOrEqual(10);
    for (const activity of OPTED_IN) {
      expect(Object.keys(activity.strings.en).filter((k) => k.startsWith("reason.")).sort(), `${activity.manifest.id}: en and fr reasons`).toEqual(
        Object.keys(activity.strings.fr).filter((k) => k.startsWith("reason.")).sort(),
      );
    }
    const withTags = OPTED_IN.filter((a) => !taggedQuestions(a).next().done);
    expect(withTags.length, "opted-in activities that roll a tagged slip").toBeGreaterThanOrEqual(10);
  });

  for (const activity of OPTED_IN) {
    describe(activity.manifest.id, () => {
      it("tags only wrong answers, each one a real option", () => {
        for (const { q, where, tags } of taggedQuestions(activity)) {
          const ids = q["optionIds"] as string[];
          for (const [value, tag] of tags) {
            expect(value, `${where}: tag ${tag} sits on the right answer`).not.toBe(q.correctId);
            const given = parseNumber(value);
            const right = parseNumber(q.correctId ?? "");
            if (given !== undefined && right !== undefined) expect(given, `${where}: tag ${tag} has the right answer's value`).not.toBeCloseTo(right, 9);
            expect(ids, `${where}: tagged ${value} is not an option`).toContain(value);
            expect(checkOutcome(q, value), `${where}: ${value} should be wrong and carry its tag`).toEqual({ correct: false, misconception: tag });
          }
        }
      });

      for (const lang of LANGS) {
        it(`shows a ${lang} reason for every tagged slip, and the reason does not open with a negative word`, () => {
          const checked = new Set<string>();
          for (const { q, where, tags } of taggedQuestions(activity)) {
            const ui = uiOf(activity, q, lang);
            for (const [value, tag] of tags) {
              // one check per slip and prompt: the text depends on the tag and the question kind, not on the numbers
              const kind = `${tag}|${String(q["promptKey"])}`;
              if (checked.has(kind)) continue;
              checked.add(kind);
              const reason = reasonForAnswer(ui, value);
              expect(reason, `${where}: no ${lang} reason for slip "${tag}" (answer ${value})`).toBeTruthy();
              expect(reason, `${where}: ${lang} reason for "${tag}" has an unfilled placeholder`).not.toMatch(/[{}]|undefined|NaN/);
              expect(opensNegative(reason!, lang), `${where}: ${lang} reason for "${tag}" opens with a negative word: "${reason}"`).toBe(false);
            }
          }
        });
      }

      it("says each slip differently in French and English (not an untranslated copy)", () => {
        const checked = new Set<string>();
        for (const { q, where, tags } of taggedQuestions(activity)) {
          const en = uiOf(activity, q, "en");
          const fr = uiOf(activity, q, "fr");
          for (const [value, tag] of tags) {
            const kind = `${tag}|${String(q["promptKey"])}`;
            if (checked.has(kind)) continue;
            checked.add(kind);
            expect(reasonForAnswer(fr, value), `${where}: fr reason for "${tag}" is the English text`).not.toBe(reasonForAnswer(en, value));
          }
        }
      });
    });
  }
});

// F-2026-12-18-0604: the exact-division stack and the two swap games (order ignored, check by subtracting) opted in.
describe("the division and inverse-check games are covered by the contract", () => {
  const ids = ["short-division-stack", "syllabus-g3-multiplication-commutative-division-not", "syllabus-g3-checks-subtraction-with-inverse-addition"];
  it("are opted in and roll at least one tagged slip", () => {
    for (const id of ids) {
      const activity = OPTED_IN.find((a) => a.manifest.id === id);
      expect(activity, `${id} is opted in`).toBeDefined();
      expect(taggedQuestions(activity!).next().done, `${id} rolls a tagged slip`).toBe(false);
    }
  });
});
