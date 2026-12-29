import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("syllabus-g2-reads-writes-numbers-digits-words-expanded", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g2-reads-writes-numbers-digits-words-expanded" }).failures).toEqual([]);
  });

  it("accepts its own correct answer and refuses a wrong one", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 12; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { correctAnswer } = activity.toPresentation!(q, "en");
        expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
        expect(activity.validateAnswer(q, "not-an-answer").correct).toBe(false);
      }
    }
  });

  // F-2026-12-16-0301: G2-NS-2 also needs expanded form (305 = 300 + 5), with 3-digit numbers only.
  it("reads 3-digit numbers from words and from expanded form, with 3-digit options", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      const seen = new Set<string>();
      let zeros = 0;
      let expandedForms = 0;
      let zerosOf = 0;
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const at = `tier ${tier} seed ${seed}`;
        const key = q["promptKey"] as string;
        seen.add(key);
        const n = q.correctId!;
        expect(new Set(q.optionIds).size, at).toBe(4);
        expect(q.optionIds!.filter((o) => o === n), at).toHaveLength(1);
        if (key === "expandedOf") {
          // F-2026-12-16-0320: the number is shown and the child picks its expanded form (352 = 300 + 50 + 2).
          const shownN = (q["vars"] as { n: number }).n;
          expect(String(shownN), at).toMatch(/^[1-9]\d{2}$/);
          expandedForms++;
          const value = (opt: string): number => opt.split(" + ").reduce((sum, part) => sum + Number(part), 0);
          for (const option of q.optionIds!) {
            expect(option, at).toMatch(/^[1-9]0{0,2}( \+ [1-9]0{0,2})*$/);
            // Every option is 3-digit-sized, so only the place values tell them apart.
            expect(value(option), at).toBeGreaterThanOrEqual(100);
            expect(value(option), at).toBeLessThanOrEqual(999);
          }
          expect(value(n), at).toBe(shownN);
          expect(n.split(" + ").length, at).toBeGreaterThan(1);
          for (const option of q.optionIds!.filter((o) => o !== n)) expect(value(option), at).not.toBe(shownN);
          if (shownN % 100 === 0 || String(shownN).includes("0")) zerosOf++;
          for (const lang of ["en", "fr"] as const) {
            const { prompt } = activity.toPresentation!(q, lang).presentation as { prompt: string };
            expect(prompt, `${at} ${lang}`).toContain(String(shownN));
            expect(prompt, `${at} ${lang}`).not.toMatch(/q\.|⟦|undefined/);
          }
          continue;
        }
        expect(n, at).toMatch(/^[1-9]\d{2}$/);
        for (const option of q.optionIds!) expect(option, at).toMatch(/^[1-9]\d{2}$/);
        if (key === "expandedPick") {
          const parts = (q["payload"] as { picture: { text: string } }).picture.text.split(" + ");
          expect(parts.length, at).toBeGreaterThan(1);
          for (const part of parts) expect(part, at).toMatch(/^[1-9]0{0,2}$/);
          expect(parts.reduce((sum, part) => sum + Number(part), 0), at).toBe(Number(n));
          if (n.includes("0")) zeros++;
        } else {
          expect((q["vars"] as { w: string }).w, at).toBe(`⟦w:${n}⟧`);
        }
        for (const lang of ["en", "fr"] as const) {
          const { prompt } = activity.toPresentation!(q, lang).presentation as { prompt: string };
          expect(prompt, `${at} ${lang}`).not.toMatch(/q\.|⟦|undefined/);
        }
      }
      expect([...seen].sort(), `tier ${tier}`).toEqual(["expandedOf", "expandedPick", "whichWord"]);
      expect(zeros, `tier ${tier}`).toBeGreaterThan(0);
      expect(expandedForms, `tier ${tier}`).toBeGreaterThan(20);
      expect(zerosOf, `tier ${tier}`).toBeGreaterThan(0);
    }
  });

  // F-2026-12-16-0321: the zero-placeholder / digit-order slip (305 read as 350) is always offered when it differs from the key.
  it("always offers the tens-and-ones swap as a distractor when it differs from the key", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      let checked = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const at = `tier ${tier} seed ${seed}`;
        const expandedOf = q["promptKey"] === "expandedOf";
        const n = expandedOf ? (q["vars"] as { n: number }).n : Number(q.correctId);
        const [h, t, o] = String(n).split("").map(Number) as [number, number, number];
        const swapped = h * 100 + o * 10 + t;
        if (swapped === n) continue;
        const expected = expandedOf ? [h * 100, o * 10, t].filter((part) => part > 0).join(" + ") : String(swapped);
        expect(q.optionIds, at).toContain(expected);
        checked++;
      }
      expect(checked, `tier ${tier}`).toBeGreaterThan(100);
    }
  });

  // F-2026-12-17-0010: expanded-form distractors are place-value slips of the same digits, never near-number (n +- 1/10/100) fallbacks.
  it("builds every expanded-form distractor from the same digits in the wrong places", () => {
    const digitsOf = (opt: string): string => opt.split(" + ").join("").replace(/0/g, "").split("").sort().join("");
    for (const tier of activity.manifest.tiers as number[]) {
      let checked = 0;
      for (let seed = 1; seed <= 3000; seed++) {
        const q = activity.generateQuestion(tier, seed);
        if (q["promptKey"] !== "expandedOf") continue;
        const at = `tier ${tier} seed ${seed}`;
        const shownN = (q["vars"] as { n: number }).n;
        const values = q.optionIds!.map((o) => o.split(" + ").reduce((sum, part) => sum + Number(part), 0));
        expect(new Set(values).size, at).toBe(4);
        for (const option of q.optionIds!) expect(digitsOf(option), `${at} ${shownN} ${option}`).toBe(digitsOf(q.correctId!));
        checked++;
      }
      expect(checked, `tier ${tier}`).toBeGreaterThan(500);
    }
  });

  it("speaks English and French and rolls new numbers for new seeds", () => {
    const shown = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const q = activity.generateQuestion(1, seed);
      const { presentation } = activity.toPresentation!(q, "en");
      shown.add(JSON.stringify(presentation));
      const fr = activity.toPresentation!(q, "fr").presentation;
      expect(JSON.stringify(fr)).not.toContain("undefined");
    }
    expect(shown.size).toBeGreaterThan(1);
  });
});
