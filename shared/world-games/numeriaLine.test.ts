import { describe, expect, it } from "vitest";

import bigNumberSlide from "../../islands/number-sense/activities/big-number-slide-reader/index.js";
import numberDictation from "../../islands/number-sense/activities/number-dictation-cheque/index.js";
import lineDarts from "../../islands/number-sense/activities/number-line-darts/index.js";
import mysteryPoint from "../../islands/number-sense/activities/mystery-point-on-line/index.js";
import countsReadsWrites from "../../islands/number-sense/activities/syllabus-g2-counts-reads-writes-to-1000/index.js";
import placesOnLine from "../../islands/number-sense/activities/syllabus-g2-places-numbers-on-number-line-0-1000/index.js";
import { checkOutcome } from "./defineGame.js";
import { reasonForAnswer } from "./feedback.js";
import { EN_NS_LINE, EN_NS_NAME, EN_NS_ORDER, FR_NS_LINE, FR_NS_NAME, FR_NS_ORDER } from "./strings-ns.js";

// F-2026-12-18-0605: the last Numeria G2 games opt in: number dictation (a missing placeholder zero), the big-number
// ordering game (the reversed row) and the number-line games (a neighbouring tick), each with an EN + FR reason.

type Activity = typeof lineDarts;
type Q = ReturnType<Activity["generateQuestion"]>;
type Tagged = { correctId: string; payload: Record<string, unknown>; misconception?: Record<string, string> };
type Scene = { scene: { ui: Record<string, string> } };
const uiOf = (activity: Activity, q: Q, lang: "en" | "fr"): Record<string, string> =>
  (activity.toPresentation!(q, lang).presentation as unknown as Scene).scene.ui;
const words = (s: string): string[] => s.match(/[\p{L}\p{N}']+/gu) ?? [];
const tiersOf = (a: Activity): number[] => a.manifest.tiers as number[];

const DICTATION: [string, Activity][] = [
  ["number-dictation-cheque", numberDictation as Activity],
  ["syllabus-g2-counts-reads-writes-to-1000", countsReadsWrites as Activity],
];
const LINES: [string, Activity][] = [
  ["number-line-darts", lineDarts],
  ["mystery-point-on-line", mysteryPoint as Activity],
  ["syllabus-g2-places-numbers-on-number-line-0-1000", placesOnLine as Activity],
];

describe("number dictation: the missing placeholder zero", () => {
  it("tags the number with one zero dropped (305 typed as 35), shows the reason in both languages", () => {
    let seen = 0;
    for (const [id, activity] of DICTATION) {
      for (const tier of tiersOf(activity)) {
        for (let seed = 1; seed <= 80; seed++) {
          const q = activity.generateQuestion(tier, seed) as unknown as Tagged;
          const where = `${id} tier ${tier} seed ${seed}`;
          const tags = Object.entries(q.misconception ?? {}).filter(([, tag]) => tag === "zero-missing");
          if (!q.correctId.includes("0") || q.correctId.length < 2) {
            expect(tags, where).toEqual([]);
            continue;
          }
          seen++;
          const slip = String(Number(q.correctId.replace("0", "")));
          expect(tags.map(([v]) => v), where).toEqual([slip]);
          expect(slip, where).not.toBe(q.correctId);
          expect(checkOutcome(q as never, slip), where).toEqual({ correct: false, misconception: "zero-missing" });
          expect(reasonForAnswer(uiOf(activity, q as never, "en"), slip), where).toBe(EN_NS_NAME["reason.zero-missing"]);
          expect(reasonForAnswer(uiOf(activity, q as never, "fr"), slip), where).toBe(FR_NS_NAME["reason.zero-missing"]);
        }
      }
    }
    expect(seen).toBeGreaterThan(10);
  });
});

describe("big-number-slide-reader: the reversed row", () => {
  it("shows the smallest-first reason, in both languages", () => {
    let seen = 0;
    for (const tier of tiersOf(bigNumberSlide as Activity)) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = bigNumberSlide.generateQuestion(tier, seed) as unknown as Tagged;
        const [answer] = Object.entries(q.misconception ?? {}).find(([, tag]) => tag === "order-reversed-asc") ?? [];
        if (answer === undefined) continue;
        seen++;
        expect(reasonForAnswer(uiOf(bigNumberSlide as Activity, q as never, "en"), answer)).toBe(EN_NS_ORDER["reason.order-reversed-asc"]);
        expect(reasonForAnswer(uiOf(bigNumberSlide as Activity, q as never, "fr"), answer)).toBe(FR_NS_ORDER["reason.order-reversed-asc"]);
      }
    }
    expect(seen).toBeGreaterThan(10);
  });
});

describe("number-line games: the neighbouring tick", () => {
  // The step of the line: the hop line lists every tick id; the reading lines label the first and the last tick.
  const stepOf = (q: Tagged): number => {
    const picture = q.payload["picture"] as { ticks: { label: string }[] } | undefined;
    const ticks = (picture?.ticks ?? (q.payload["ticks"] as { label: string }[])).map((t) => t.label);
    return (Number(ticks[ticks.length - 1]) - Number(ticks[0])) / (ticks.length - 1);
  };

  it("tags the tick one step either side of the answer, in every line game", () => {
    for (const [id, activity] of LINES) {
      let seen = 0;
      for (const tier of tiersOf(activity)) {
        for (let seed = 1; seed <= 40; seed++) {
          const q = activity.generateQuestion(tier, seed) as unknown as Tagged;
          const where = `${id} tier ${tier} seed ${seed}`;
          const answer = Number(q.correctId);
          const step = stepOf(q);
          const tagged = Object.entries(q.misconception ?? {}).filter(([, tag]) => tag === "tick-neighbour").map(([v]) => Number(v)).sort((a, b) => a - b);
          expect(tagged, where).toEqual([answer - step, answer + step]);
          for (const v of tagged) expect(checkOutcome(q as never, String(v)), where).toEqual({ correct: false, misconception: "tick-neighbour" });
          expect(Object.keys(q.misconception ?? {}), where).not.toContain(q.correctId);
          seen++;
        }
      }
      expect(seen, id).toBeGreaterThan(0);
    }
  });

  it("shows the reason for a neighbouring tick in both languages", () => {
    for (const [id, activity] of LINES) {
      const q = activity.generateQuestion(1, 3) as unknown as Tagged;
      const [answer] = Object.entries(q.misconception ?? {}).find(([, tag]) => tag === "tick-neighbour")!;
      expect(reasonForAnswer(uiOf(activity, q as never, "en"), answer), id).toBe(EN_NS_LINE["reason.tick-neighbour"]);
      expect(reasonForAnswer(uiOf(activity, q as never, "fr"), answer), id).toBe(FR_NS_LINE["reason.tick-neighbour"]);
    }
  });
});

describe("the strings", () => {
  it("are short, gentle, name no answer, and the French is at most 30% longer", () => {
    const pairs: [string, string][] = [
      [EN_NS_NAME["reason.zero-missing"]!, FR_NS_NAME["reason.zero-missing"]!],
      [EN_NS_LINE["reason.tick-neighbour"]!, FR_NS_LINE["reason.tick-neighbour"]!],
    ];
    for (const [en, fr] of pairs) {
      expect(words(en).length, en).toBeLessThanOrEqual(10);
      expect(words(fr).length, fr).toBeLessThanOrEqual(Math.floor(words(en).length * 1.3));
      expect(fr.length, fr).toBeLessThanOrEqual(en.length * 1.3);
      expect(en, en).not.toMatch(/^(no|wrong)\b|\b(wrong|incorrect|mistake|try again|hurry|quick|fast|seconds?|time|lose|lost)\b/i);
      expect(fr, fr).not.toMatch(/^(non|faux)\b|\b(faux|fausse|mauvais|mauvaise|erreur|réessaie|essaie encore|vite|rapide|secondes?|temps|perdu)\b/i);
      expect(en, en).not.toMatch(/[{}=\d]/);
      expect(fr, fr).not.toMatch(/[{}=\d]/);
    }
  });

  it("have the same keys in English and French", () => {
    expect(Object.keys(EN_NS_LINE)).toEqual(["reason.tick-neighbour"]);
    expect(Object.keys(FR_NS_LINE)).toEqual(["reason.tick-neighbour"]);
  });
});
