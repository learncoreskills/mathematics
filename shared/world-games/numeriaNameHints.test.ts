import { describe, expect, it } from "vitest";

import digitCards from "../../islands/number-sense/activities/digit-card-biggest-number/index.js";
import readsWrites from "../../islands/number-sense/activities/syllabus-g2-reads-writes-numbers-digits-words-expanded/index.js";
import numberNameMatch from "../../islands/number-sense/activities/number-name-match/index.js";
import g3Reads from "../../islands/number-sense/activities/syllabus-g3-reads-writes-orders-to-10000/index.js";
import populationLineup from "../../islands/number-sense/activities/population-lineup/index.js";
import { checkOutcome } from "./defineGame.js";
import { reasonForAnswer } from "./feedback.js";
import { EN_NS_NAME, EN_NS_ORDER, FR_NS_NAME, FR_NS_ORDER } from "./strings-ns.js";

// F-2026-12-18-0205: the digit-swap decoy of the number-name games and the reversed row of the ordering games carry a
// misconception tag, and an activity that opts in shows a gentle reason for it (en + fr).

type Activity = typeof numberNameMatch;
type Q = ReturnType<Activity["generateQuestion"]>;
type Tagged = { correctId: string; payload: { picture?: { text: string }; items?: { id: string }[] }; misconception?: Record<string, string> };
type Scene = { scene: { ui: Record<string, string> } };
const uiOf = (activity: Activity, q: Q, lang: "en" | "fr"): Record<string, string> =>
  (activity.toPresentation!(q, lang).presentation as unknown as Scene).scene.ui;
const swapDigits = (v: number): number => Number(String(v).slice(1) + String(v)[0]);
const words = (s: string): string[] => s.match(/[\p{L}\p{N}']+/gu) ?? [];

describe("number-name-match: the swapped-digits decoy", () => {
  it("is tagged digits-swapped, whenever the number has a swap that differs from it", () => {
    let seen = 0;
    for (const tier of numberNameMatch.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = numberNameMatch.generateQuestion(tier, seed) as unknown as Tagged;
        const n = Number(q.payload.picture!.text);
        const swapped = `⟦w:${swapDigits(n)}⟧`;
        if (n < 10 || swapDigits(n) === n) {
          expect(Object.values(q.misconception ?? {}), `tier ${tier} seed ${seed}`).not.toContain("digits-swapped");
          continue;
        }
        seen++;
        const where = `tier ${tier} seed ${seed} n ${n}`;
        expect(q.misconception?.[swapped], where).toBe("digits-swapped");
        expect(checkOutcome(q as never, swapped), where).toEqual({ correct: false, misconception: "digits-swapped" });
      }
    }
    expect(seen).toBeGreaterThan(20);
  });

  it("has a reason in English and French when the activity opts in", () => {
    const q = numberNameMatch.generateQuestion(2, 7) as unknown as Tagged;
    const [answer] = Object.entries(q.misconception!).find(([, tag]) => tag === "digits-swapped")!;
    expect(reasonForAnswer(uiOf(numberNameMatch, q as never, "en"), answer)).toBe(EN_NS_NAME["reason.digits-swapped"]);
    expect(reasonForAnswer(uiOf(numberNameMatch, q as never, "fr"), answer)).toBe(FR_NS_NAME["reason.digits-swapped"]);
  });

  it("has no reason for the same ask without the tag", () => {
    const q = numberNameMatch.generateQuestion(2, 7) as unknown as Tagged;
    const [answer] = Object.entries(q.misconception!).find(([, tag]) => tag === "digits-swapped")!;
    const untagged = { ...q, misconception: undefined } as unknown as Q;
    expect(reasonForAnswer(uiOf(numberNameMatch, untagged, "en"), answer)).toBeUndefined();
  });

  it("has no reason in a game that did not opt in", () => {
    const q = g3Reads.generateQuestion(2, 7);
    expect(Object.keys(uiOf(g3Reads as Activity, q as never, "en")).filter((k) => /^(reason|help)/.test(k))).toEqual([]);
  });
});

describe("ordering games: the reversed row", () => {
  it("is tagged order-reversed, and is the correct row read the other way", () => {
    for (const activity of [digitCards, populationLineup]) {
      for (const tier of activity.manifest.tiers as number[]) {
        for (let seed = 1; seed <= 40; seed++) {
          const q = activity.generateQuestion(tier, seed) as unknown as Tagged;
          const reversed = q.correctId.split(",").reverse().join(",");
          const where = `${activity.manifest.id} tier ${tier} seed ${seed}`;
          // F-2026-12-18-0502: the tag names the direction (smallest or biggest first).
          const tag = `order-reversed-${(q.payload as unknown as { dir: string }).dir}`;
          expect(["order-reversed-asc", "order-reversed-desc"], where).toContain(tag);
          expect(q.misconception?.[reversed], where).toBe(tag);
          expect(checkOutcome(q as never, reversed), where).toEqual({ correct: false, misconception: tag });
        }
      }
    }
  });

  it("has a reason in English and French when the activity opts in, and none without the tag or the opt-in", () => {
    const q = digitCards.generateQuestion(1, 5) as unknown as Tagged;
    const reversed = q.correctId.split(",").reverse().join(",");
    const key = `reason.order-reversed-${(q.payload as unknown as { dir: string }).dir}`;
    expect(reasonForAnswer(uiOf(digitCards as Activity, q as never, "en"), reversed)).toBe(EN_NS_ORDER[key]);
    expect(reasonForAnswer(uiOf(digitCards as Activity, q as never, "fr"), reversed)).toBe(FR_NS_ORDER[key]);
    const untagged = { ...q, misconception: undefined } as unknown as Q;
    expect(reasonForAnswer(uiOf(digitCards as Activity, untagged, "en"), reversed)).toBeUndefined();
    const notOptedIn = populationLineup.generateQuestion(1, 5);
    expect(Object.keys(uiOf(populationLineup as Activity,notOptedIn as never, "en")).filter((k) => /^(reason|help)/.test(k))).toEqual([]);
  });
});

describe("ordering games: smallest or biggest first (F-2026-12-18-0502)", () => {
  it("names the direction in the reason, one for each", () => {
    expect(EN_NS_ORDER["reason.order-reversed-asc"]).toMatch(/smallest/);
    expect(EN_NS_ORDER["reason.order-reversed-desc"]).toMatch(/biggest/);
    expect(FR_NS_ORDER["reason.order-reversed-asc"]).toMatch(/plus petit/);
    expect(FR_NS_ORDER["reason.order-reversed-desc"]).toMatch(/plus grand/);
  });
});

describe("expanded-form questions: the place, not the digit order (F-2026-12-18-0502)", () => {
  it("tag the tens-and-ones swap place-swapped, and point to the place in both languages", () => {
    const seen = new Set<string>();
    let tagged = 0;
    for (const tier of readsWrites.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 80; seed++) {
        const q = readsWrites.generateQuestion(tier, seed) as unknown as { promptKey?: string; misconception?: Record<string, string> };
        if (!["expandedPick", "expandedOf"].includes(String(q.promptKey))) continue;
        seen.add(String(q.promptKey));
        const tags = Object.values(q.misconception ?? {});
        expect(tags, `tier ${tier} seed ${seed}`).not.toContain("digits-swapped");
        // No swap decoy exists when the tens and ones digits are the same (a number like 244).
        if (tags.length === 0) continue;
        tagged++;
        expect(tags, `tier ${tier} seed ${seed}`).toContain("place-swapped");
      }
    }
    expect(tagged).toBeGreaterThan(20);
    expect([...seen].sort()).toEqual(["expandedOf", "expandedPick"]);
    expect(EN_NS_NAME["reason.place-swapped"]).toMatch(/tens place/);
    expect(FR_NS_NAME["reason.place-swapped"]).toMatch(/dizaines/);
  });
});

describe("the strings", () => {
  it("are short, gentle, the same cue in English and French, and name no answer", () => {
    const pairs: [Record<string, string>, Record<string, string>, string][] = [
      [EN_NS_NAME, FR_NS_NAME, "reason.digits-swapped"],
      [EN_NS_NAME, FR_NS_NAME, "reason.place-swapped"],
      [EN_NS_NAME, FR_NS_NAME, "reason.zero-missing"],
      [EN_NS_ORDER, FR_NS_ORDER, "reason.order-reversed-asc"],
      [EN_NS_ORDER, FR_NS_ORDER, "reason.order-reversed-desc"],
    ];
    expect(Object.keys(EN_NS_NAME)).toEqual(["reason.digits-swapped", "reason.place-swapped", "reason.zero-missing"]);
    expect(Object.keys(FR_NS_NAME)).toEqual(["reason.digits-swapped", "reason.place-swapped", "reason.zero-missing"]);
    expect(Object.keys(EN_NS_ORDER)).toEqual(["reason.order-reversed-asc", "reason.order-reversed-desc"]);
    expect(Object.keys(FR_NS_ORDER)).toEqual(["reason.order-reversed-asc", "reason.order-reversed-desc"]);
    for (const [en_, fr_, key] of pairs) {
      expect(words(en_[key]!).length, `en ${key}`).toBeLessThanOrEqual(12);
      expect(words(fr_[key]!).length, `fr ${key}`).toBeLessThanOrEqual(Math.floor(words(en_[key]!).length * 1.3));
      expect(en_[key], `en ${key}`).not.toMatch(/\b(wrong|incorrect|mistake|try again|hurry|quick|fast|seconds?|time|lose|lost)\b/i);
      expect(fr_[key], `fr ${key}`).not.toMatch(/\b(faux|fausse|mauvais|mauvaise|erreur|réessaie|essaie encore|vite|rapide|secondes?|temps|perdu)\b/i);
      expect(en_[key], `en ${key}`).not.toMatch(/[{}=\d]/);
      expect(fr_[key], `fr ${key}`).not.toMatch(/[{}=\d]/);
    }
  });
});
