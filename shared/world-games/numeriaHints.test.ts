import { describe, expect, it } from "vitest";

import countBack from "../../islands/number-sense/activities/count-back-bridge-the-hundred/index.js";
import doubleCount from "../../islands/number-sense/activities/double-the-double-count/index.js";
import fiftyCoin from "../../islands/number-sense/activities/fifty-coin-count/index.js";
import fourAndEight from "../../islands/number-sense/activities/four-and-eight-train/index.js";
import hopRocket from "../../islands/number-sense/activities/hundred-hop-rocket/index.js";
import odometer from "../../islands/number-sense/activities/hundreds-odometer-count/index.js";
import rhythmTrack from "../../islands/number-sense/activities/skip-count-rhythm-track/index.js";
import steppingStones from "../../islands/number-sense/activities/skip-count-stepping-stones/index.js";
import countsInSteps from "../../islands/number-sense/activities/syllabus-g2-counts-in-steps-of-2-3-5-10/index.js";
import ordersTo1000 from "../../islands/number-sense/activities/syllabus-g2-orders-numbers-to-1000/index.js";
import readsWrites from "../../islands/number-sense/activities/syllabus-g2-reads-writes-numbers-digits-words-expanded/index.js";
import { checkOutcome } from "./defineGame.js";
import { defineWorldGame } from "./numeria.js";
import { reasonForAnswer } from "./feedback.js";
import { numeriaCountHint } from "./numeriaHints.js";
import { EN_NS_COUNT, EN_NS_NAME, EN_NS_ORDER, FR_NS_COUNT, FR_NS_NAME, FR_NS_ORDER } from "./strings-ns.js";

// F-2026-12-18-0204: Numeria counting games give a three-rung hint ladder and, for the "counted by ones" slip, a reason.

const KEYS = ["reason.counted-by-ones", "reason.counted-by-tens", "reason.rollover-tens-kept", "reason.rollover-ones-kept", "reason.rollover-by-ten", ...[1, 2, 3].map((n) => `hint.nextSkip.${n}`)];
const words = (s: string): string[] => s.match(/[\p{L}\p{N}']+/gu) ?? [];
const t = (() => "") as never;

type Activity = typeof fourAndEight;
const OPTED_IN: [string, Activity][] = [
  ["hundreds-odometer-count", odometer],
  ["count-back-bridge-the-hundred", countBack],
  ["four-and-eight-train", fourAndEight],
  ["double-the-double-count", doubleCount],
  ["hundred-hop-rocket", hopRocket],
  ["fifty-coin-count", fiftyCoin],
];
// The games that skip count (a step above 1) have a "counted by ones" decoy.
const SKIPPING = OPTED_IN.filter(([id]) => !["hundreds-odometer-count", "count-back-bridge-the-hundred"].includes(id));

type Scene = { scene: { ui: Record<string, string> } };
const uiOf = (activity: Activity, q: ReturnType<Activity["generateQuestion"]>, lang: "en" | "fr"): Record<string, string> =>
  (activity.toPresentation!(q, lang).presentation as unknown as Scene).scene.ui;

describe("the hint hook", () => {
  it("says nothing before a wrong try, then a key for each of the three rungs", () => {
    const q = fourAndEight.generateQuestion(1, 5);
    expect(numeriaCountHint(q, 0, t)).toBeUndefined();
    expect(numeriaCountHint(q, 1, t)).toBe("hint.nextSkip.1");
    expect([1, 2, 3, 4, 9].map((n) => numeriaCountHint(q, n, t))).toEqual(["hint.nextSkip.1", "hint.nextSkip.2", "hint.nextSkip.3", "hint.nextSkip.3", "hint.nextSkip.3"]);
  });

  it("says nothing for a question that is not a count-on / count-back one", () => {
    for (const promptKey of ["twin", "oneMore", "moreBig"]) expect(numeriaCountHint({ promptKey } as never, 1, t)).toBeUndefined();
  });
});

describe("the byOnes decoy", () => {
  it("is tagged counted-by-ones in every skip-counting game, and is the term before plus one (plus ten at step 100)", () => {
    let seenHundred = 0;
    for (const [id, activity] of SKIPPING) {
      for (const tier of activity.manifest.tiers as number[]) {
        for (let seed = 1; seed <= 40; seed++) {
          const q = activity.generateQuestion(tier, seed) as unknown as {
            payload: { picture: { text: string } };
            correctId: string;
            misconception?: Record<string, string>;
          };
          const where = `${id} tier ${tier} seed ${seed}`;
          const row = q.payload.picture.text.split(", ");
          const hole = row.indexOf("?");
          const before = Number(row[hole - 1]);
          const i = row.findIndex((v, k) => v !== "?" && row[k + 1] !== undefined && row[k + 1] !== "?");
          const hop = Number(row[i + 1]) - Number(row[i]);
          // F-2026-12-18-0502: at step 100 the realistic slip is ten, not one.
          const bigStep = Math.abs(hop) === 100;
          const slip = Math.sign(hop) * (bigStep ? 10 : 1);
          const tag = bigStep ? "counted-by-tens" : "counted-by-ones";
          if (bigStep) seenHundred++;
          expect(q.misconception?.[String(before + slip)], where).toBe(tag);
          expect(checkOutcome(q as never, String(before + slip)), where).toEqual({ correct: false, misconception: tag });
        }
      }
    }
    expect(seenHundred).toBeGreaterThan(10);
  });
});

describe("the strings", () => {
  it("define every rung and the reason in English and French, with the same keys", () => {
    for (const key of KEYS) {
      expect(EN_NS_COUNT[key], `en ${key}`).toBeTruthy();
      expect(FR_NS_COUNT[key], `fr ${key}`).toBeTruthy();
    }
    expect(Object.keys(EN_NS_COUNT).sort()).toEqual([...KEYS].sort());
    expect(Object.keys(FR_NS_COUNT).sort()).toEqual([...KEYS].sort());
  });

  it("are gentle and short: at most 10 words, no blame or timer words, no answer, French at most 30% longer", () => {
    for (const key of KEYS) {
      const en = EN_NS_COUNT[key]!;
      const fr = FR_NS_COUNT[key]!;
      expect(words(en).length, `en ${key}`).toBeLessThanOrEqual(10);
      expect(words(fr).length, `fr ${key}`).toBeLessThanOrEqual(Math.floor(words(en).length * 1.3));
      expect(fr.length, `fr ${key} length`).toBeLessThanOrEqual(en.length * 1.3);
      expect(en, `en ${key}`).not.toMatch(/\b(wrong|incorrect|mistake|try again|hurry|quick|fast|seconds?|time|lose|lost)\b/i);
      expect(fr, `fr ${key}`).not.toMatch(/\b(faux|fausse|mauvais|mauvaise|erreur|réessaie|essaie encore|vite|rapide|secondes?|temps|perdu)\b/i);
      expect(en, `en ${key}`).not.toMatch(/[{}=\d]/);
      expect(fr, `fr ${key}`).not.toMatch(/[{}=]/);
    }
  });

  it("French wording is concrete for G2 (F-2026-12-18-0402)", () => {
    // F-2026-12-18-0501: warmer reason, and a first rung that also reads right when counting back.
    expect(FR_NS_COUNT["reason.counted-by-ones"]).toBe("Bien compté ! Fais maintenant un grand saut d'un coup.");
    expect(FR_NS_COUNT["hint.nextSkip.1"]).toBe("Regarde deux voisins. Chaque fois, ça change de combien ?");
    // F-2026-12-18-0703: the French hundred-hop reason names the hundred, like the English one.
    expect(FR_NS_COUNT["reason.counted-by-tens"]).toBe("Tu as compté par 10. Saute de 100 d'un coup.");
    expect(FR_NS_COUNT["reason.counted-by-ones"]).not.toMatch(/tout le saut/);
    expect(FR_NS_COUNT["hint.nextSkip.1"]).not.toMatch(/écart/);
  });

  it("say 'the blank', not '?.', in the third rung (language editor, round 2)", () => {
    expect(EN_NS_COUNT["hint.nextSkip.3"]).not.toMatch(/\?\./);
    expect(FR_NS_COUNT["hint.nextSkip.3"]).not.toMatch(/\?\./);
    expect(EN_NS_COUNT["hint.nextSkip.3"]).toMatch(/the blank/);
    expect(FR_NS_COUNT["hint.nextSkip.3"]).toMatch(/le vide/);
  });

  it("climb: rungs differ from each other", () => {
    expect(new Set([1, 2, 3].map((n) => EN_NS_COUNT[`hint.nextSkip.${n}`])).size).toBe(3);
    expect(new Set([1, 2, 3].map((n) => FR_NS_COUNT[`hint.nextSkip.${n}`])).size).toBe(3);
  });
});

describe("the opted-in games", () => {
  it("show the three-rung ladder in both languages", () => {
    for (const [id, activity] of OPTED_IN) {
      const q = activity.generateQuestion(1, 5);
      for (const [lang, strings] of [["en", EN_NS_COUNT], ["fr", FR_NS_COUNT]] as const) {
        const ui = uiOf(activity, q, lang);
        for (const n of [1, 2, 3]) expect(ui[`hint.${n}`], `${id} ${lang} ${n}`).toBe(strings[`hint.nextSkip.${n}`]);
        expect(ui["help"], id).toBeTruthy();
      }
    }
  });

  it("show the counted-by-ones (or counted-by-tens) reason for the decoy, in both languages", () => {
    for (const [id, activity] of SKIPPING) {
      const q = activity.generateQuestion(1, 7);
      const tags = (q as unknown as { misconception: Record<string, string> }).misconception;
      const [answer, tag] = Object.entries(tags).find(([, tg]) => tg.startsWith("counted-by-"))!;
      expect(reasonForAnswer(uiOf(activity, q, "en"), answer), id).toBe(EN_NS_COUNT[`reason.${tag}`]);
      expect(reasonForAnswer(uiOf(activity, q, "fr"), answer), id).toBe(FR_NS_COUNT[`reason.${tag}`]);
    }
  });

  it("the step-100 game names the tens slip, not the ones slip (F-2026-12-18-0502)", () => {
    const q = hopRocket.generateQuestion(1, 7) as unknown as { misconception: Record<string, string> };
    expect(Object.values(q.misconception)).toContain("counted-by-tens");
    expect(Object.values(q.misconception)).not.toContain("counted-by-ones");
    const [answer] = Object.entries(q.misconception).find(([, tg]) => tg === "counted-by-tens")!;
    expect(reasonForAnswer(uiOf(hopRocket, q as never, "en"), answer)).toBe(EN_NS_COUNT["reason.counted-by-tens"]);
    expect(EN_NS_COUNT["reason.counted-by-tens"]).toMatch(/tens/);
  });

  it("are the same for a seed (pure)", () => {
    const q = fourAndEight.generateQuestion(1, 11);
    expect(JSON.stringify(uiOf(fourAndEight, q, "en"))).toBe(JSON.stringify(uiOf(fourAndEight, fourAndEight.generateQuestion(1, 11), "en")));
  });

  it("leave a skip-counting game that did not opt in without hints or reasons", () => {
    const plain = defineWorldGame({ manifest: { ...fourAndEight.manifest }, label: { en: "x", fr: "x" }, land: "K", spec: { world: "ns", family: "next", steps: [2, 5, 10] } });
    const q = plain.generateQuestion(1, 7);
    expect(Object.keys(uiOf(plain, q, "en")).filter((k) => /^(hint|reason|help)/.test(k))).toEqual([]);
  });
});

// F-2026-12-18-0401: the Numeria G2 skip-count, ordering and number-name games opt in too (each keeps its own logic).
const G2_COUNT: [string, Activity][] = [
  ["skip-count-rhythm-track", rhythmTrack],
  ["skip-count-stepping-stones", steppingStones],
  ["syllabus-g2-counts-in-steps-of-2-3-5-10", countsInSteps],
];
/** The first answer carrying `tag` over a few seeds and tiers, with the question it belongs to. */
const taggedAnswer = (activity: Activity, tag: string): { q: ReturnType<Activity["generateQuestion"]>; answer: string } => {
  for (const tier of activity.manifest.tiers as number[]) {
    for (let seed = 1; seed <= 40; seed++) {
      const q = activity.generateQuestion(tier, seed);
      const hit = Object.entries((q as unknown as { misconception?: Record<string, string> }).misconception ?? {}).find(([, t2]) => t2 === tag);
      if (hit) return { q, answer: hit[0] };
    }
  }
  throw new Error(`no ${tag} decoy found`);
};

describe("the G2 games that opt in (F-2026-12-18-0401)", () => {
  it("skip-count games show the three-rung ladder and the counted-by-ones reason, in both languages", () => {
    for (const [id, activity] of G2_COUNT) {
      const { q, answer } = taggedAnswer(activity, "counted-by-ones");
      for (const [lang, strings] of [["en", EN_NS_COUNT], ["fr", FR_NS_COUNT]] as const) {
        const ui = uiOf(activity, q, lang);
        for (const n of [1, 2, 3]) expect(ui[`hint.${n}`], `${id} ${lang} ${n}`).toBe(strings[`hint.nextSkip.${n}`]);
        expect(reasonForAnswer(ui, answer), `${id} ${lang}`).toBe(strings["reason.counted-by-ones"]);
      }
    }
  });

  it("the ordering game shows the order-reversed reason, in both languages", () => {
    const { q, answer } = taggedAnswer(ordersTo1000, "order-reversed-asc");
    expect(reasonForAnswer(uiOf(ordersTo1000, q, "en"), answer)).toBe(EN_NS_ORDER["reason.order-reversed-asc"]);
    expect(reasonForAnswer(uiOf(ordersTo1000, q, "fr"), answer)).toBe(FR_NS_ORDER["reason.order-reversed-asc"]);
  });

  it("the number-name game tags its swapped-digits decoy and shows the reason, in both languages", () => {
    const seen = new Set<string>();
    for (const tier of readsWrites.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = readsWrites.generateQuestion(tier, seed) as unknown as { prompt?: string; promptKey?: string; misconception?: Record<string, string> };
        const swapped = Object.entries(q.misconception ?? {}).filter(([, tag]) => tag === "digits-swapped" || tag === "place-swapped");
        if (swapped.length === 0) continue;
        seen.add(String(q.promptKey ?? q.prompt));
        // F-2026-12-18-0502: the expanded-form questions point to the place, the word question to the digit order.
        const tag = swapped[0]![1];
        expect(tag).toBe(["expandedPick", "expandedOf"].includes(String(q.promptKey)) ? "place-swapped" : "digits-swapped");
        expect(reasonForAnswer(uiOf(readsWrites, q as never, "en"), swapped[0]![0])).toBe(EN_NS_NAME[`reason.${tag}`]);
        expect(reasonForAnswer(uiOf(readsWrites, q as never, "fr"), swapped[0]![0])).toBe(FR_NS_NAME[`reason.${tag}`]);
      }
    }
    expect(seen.size).toBeGreaterThanOrEqual(2);
  });

  it("the tagged digit swap is a wrong answer and never the right one", () => {
    for (const tier of readsWrites.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = readsWrites.generateQuestion(tier, seed) as unknown as { correctId: string; misconception?: Record<string, string> };
        for (const [id, tag] of Object.entries(q.misconception ?? {})) {
          expect(id, `tier ${tier} seed ${seed}`).not.toBe(q.correctId);
          expect(checkOutcome(q as never, id), `tier ${tier} seed ${seed}`).toEqual({ correct: false, misconception: tag });
        }
      }
    }
  });
});
