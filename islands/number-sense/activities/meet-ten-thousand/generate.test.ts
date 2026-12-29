import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { numberWords } from "../../../../shared/world-games/text";

import activity from "./index";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

const tiers = activity.manifest.tiers as number[];
const roll = (tier: number, seed: number) => activity.generateQuestion(tier, seed);
const promptOf = (q: ReturnType<typeof roll>, lang: "en" | "fr"): string => {
  const { presentation } = activity.toPresentation!(q, lang);
  return presentation.kind === "choice" ? presentation.prompt : "";
};

describe("meet-ten-thousand", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "meet-ten-thousand" }).failures).toEqual([]);
  });

  // F-2026-12-16-0311: G2-NS-8 reads numbers to 10,000; the right pool entry is the G3.NUM.1 one.
  it("cites the numbers-to-10,000 competency, not the to-1000 one", () => {
    expect(activity.manifest.competencyIds).toEqual(["math.number-sense.reads-writes-orders-to-10000"]);
  });

  it("accepts its own correct answer and refuses a wrong one", () => {
    for (const tier of tiers) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = roll(tier, seed);
        const { correctAnswer } = activity.toPresentation!(q, "en");
        expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
        expect(activity.validateAnswer(q, "not-an-answer").correct).toBe(false);
      }
    }
  });

  // F-2026-12-16-0300: G2-NS-8 is numbers to 10,000, so the digits must reach the thousands.
  it("asks about the value of a digit in a four-digit number, up to the thousands digit", () => {
    for (const tier of tiers) {
      let thousands = 0;
      let places = 0;
      for (let seed = 1; seed <= 120; seed++) {
        const q = roll(tier, seed);
        if (q["kind"] !== "place") continue;
        places++;
        const { n, d } = q["vars"] as { n: string; d: number };
        expect(n, `tier ${tier} seed ${seed}`).toMatch(/^[1-9]{4}$/);
        expect(Number(q.correctId)).toBe(d * 10 ** (3 - n.indexOf(String(d))));
        if (Number(q.correctId) >= 1000) thousands++;
      }
      expect(places, `tier ${tier}`).toBeGreaterThan(10);
      expect(thousands, `tier ${tier}`).toBeGreaterThan(0);
    }
  });

  it("never offers an option above 9999, and always four different ones", () => {
    for (const tier of tiers) {
      for (let seed = 1; seed <= 300; seed++) {
        const { optionIds, correctId } = roll(tier, seed);
        expect(new Set(optionIds).size, `tier ${tier} seed ${seed}`).toBe(4);
        expect(optionIds).toContain(correctId);
        for (const id of optionIds!.filter((o) => /^\d+$/.test(o))) expect(Number(id), `tier ${tier} seed ${seed}`).toBeLessThanOrEqual(9999);
      }
    }
  });

  // F-2026-12-16-0311: "ten hundreds make a thousand" must be practised, not just 4-digit place values.
  it("practises that ten hundreds make a thousand at every tier", () => {
    for (const tier of tiers) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 120; seed++) {
        const q = roll(tier, seed);
        if (q["kind"] !== "regroup") continue;
        const variant = q["variant"] as string;
        seen.add(variant);
        if (variant === "count") expect(q.correctId).toBe("10");
        if (variant === "name") expect(q.correctId).toBe("thousand");
        if (variant === "add") {
          const t = q["t"] as number;
          expect(Number(q.correctId), `tier ${tier} seed ${seed}`).toBe(t * 1000 + 10 * 100);
        }
      }
      expect(seen.has("count") && seen.has("name"), `tier ${tier}`).toBe(true);
    }
    const harder = new Set<string>();
    for (let seed = 1; seed <= 120; seed++) {
      const q = roll(2, seed);
      if (q["kind"] === "regroup") harder.add(q["variant"] as string);
    }
    expect(harder.has("add")).toBe(true);
  });

  // F-2026-12-16-0311: digits were 1-9 only; a zero place must be read as a 0 in the number, not dropped.
  it("builds numbers with a zero placeholder, offering the dropped-zero slip", () => {
    for (const tier of tiers) {
      let twoZeros = 0;
      let zeros = 0;
      for (let seed = 1; seed <= 200; seed++) {
        const q = roll(tier, seed);
        if (q["kind"] !== "zero") continue;
        zeros++;
        const { th, h, te, o } = q["parts"] as { th: number; h: number; te: number; o: number };
        const zeroCount = [h, te, o].filter((v) => v === 0).length;
        expect(th, `tier ${tier} seed ${seed}`).toBeGreaterThan(0);
        expect(zeroCount, `tier ${tier} seed ${seed}`).toBeGreaterThanOrEqual(1);
        if (zeroCount === 2) twoZeros++;
        const answer = th * 1000 + h * 100 + te * 10 + o;
        expect(Number(q.correctId)).toBe(answer);
        const dropped = Number([th, h, te, o].filter((v) => v !== 0).join(""));
        expect(q.optionIds, `tier ${tier} seed ${seed}`).toContain(String(dropped));
        expect(promptOf(q, "en")).toContain("0");
      }
      expect(zeros, `tier ${tier}`).toBeGreaterThan(10);
      if (tier === 1) expect(twoZeros).toBe(0);
      else expect(twoZeros).toBeGreaterThan(0);
    }
  });

  // F-2026-12-17-0012: reads-writes-orders-to-10000 needs ordering and words, not only place value.
  it("asks which of four numbers is greatest or smallest, with one clear answer", () => {
    for (const tier of tiers) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = roll(tier, seed);
        if (q["kind"] !== "order") continue;
        const at = `tier ${tier} seed ${seed}`;
        const variant = q["variant"] as string;
        seen.add(variant);
        const values = q.optionIds!.map(Number);
        expect(new Set(values).size, at).toBe(4);
        for (const v of values) expect(v, at).toBeGreaterThanOrEqual(1000);
        expect(Number(q.correctId), at).toBe(variant === "greatest" ? Math.max(...values) : Math.min(...values));
        const digits = (v: number) => String(v).split("").sort().join("");
        const lead = (v: number) => String(v)[0];
        if (tier === 1) expect(new Set(values.map(lead)).size, at).toBe(4);
        // Tier 2: the same digits in four orders and the same thousands digit, so each place must be compared.
        else {
          expect(new Set(values.map(digits)).size, at).toBe(1);
          expect(new Set(values.map(lead)).size, at).toBe(1);
        }
        expect(promptOf(q, "en"), at).toContain(variant === "greatest" ? "greatest" : "smallest");
        expect(promptOf(q, "fr"), at).toContain(variant === "greatest" ? "grand" : "petit");
      }
      expect(seen, `tier ${tier}`).toEqual(new Set(["greatest", "smallest"]));
    }
  });

  it("reads a number in words, and says which words write a number, in both languages", () => {
    for (const tier of tiers) {
      const dirs = new Set<string>();
      for (let seed = 1; seed <= 300; seed++) {
        const q = roll(tier, seed);
        if (q["kind"] !== "words") continue;
        const at = `tier ${tier} seed ${seed}`;
        const n = Number(q.correctId);
        expect(n, at).toBeGreaterThanOrEqual(1000);
        expect(n, at).toBeLessThanOrEqual(9999);
        dirs.add(q["variant"] as string);
        for (const lang of ["en", "fr"] as const) {
          const { presentation } = activity.toPresentation!(q, lang);
          if (presentation.kind !== "choice") throw new Error("expected a choice");
          const toNumber = q["variant"] === "toNumber";
          expect(presentation.prompt, at).toContain(toNumber ? numberWords(n, lang) : String(n));
          // One option is right: the labels all differ and only the keyed one says the number.
          expect(new Set(presentation.options.map((o) => o.label)).size, at).toBe(4);
          for (const o of presentation.options) {
            const says = o.label === (toNumber ? String(n) : numberWords(n, lang));
            expect(says, at).toBe(o.id === q.correctId);
          }
        }
        // A slip is offered: two digits swapped, or a zero dropped.
        const digits = String(n).split("");
        const swaps = [0, 1, 2].map((i) => {
          const s = [...digits];
          [s[i], s[i + 1]] = [s[i + 1]!, s[i]!];
          return s.join("");
        });
        const dropped = digits.filter((d) => d !== "0").join("");
        const slips = q.optionIds!.filter((id) => id !== q.correctId);
        expect(slips.some((id) => swaps.includes(id) || id === dropped), at).toBe(true);
      }
      expect(dirs.has("toNumber"), `tier ${tier}`).toBe(true);
      if (tier === 2) expect(dirs.has("toWords")).toBe(true);
    }
  });

  it("reads numbers with a zero inside in words at tier 2 only", () => {
    const zeroIn = (tier: number) => {
      let n = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const q = roll(tier, seed);
        if (q["kind"] === "words" && String(q.correctId).includes("0")) n++;
      }
      return n;
    };
    expect(zeroIn(1)).toBe(0);
    expect(zeroIn(2)).toBeGreaterThan(0);
  });

  it("speaks English and French and rolls new numbers for new seeds", () => {
    for (const tier of tiers) {
      const shown = new Set<string>();
      for (let seed = 1; seed <= 60; seed++) {
        const q = roll(tier, seed);
        const { presentation } = activity.toPresentation!(q, "en");
        shown.add(JSON.stringify(presentation));
        const frPresentation = activity.toPresentation!(q, "fr").presentation;
        expect(JSON.stringify(frPresentation)).not.toContain("undefined");
        expect(promptOf(q, "fr")).not.toBe(promptOf(q, "en"));
      }
      expect(shown.size, `tier ${tier}`).toBeGreaterThan(20);
    }
  });

  it("ships the same string keys in English and French", () => {
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
  });
});
