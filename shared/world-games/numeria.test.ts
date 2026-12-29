import { describe, expect, it } from "vitest";

import fourAndEight from "../../islands/number-sense/activities/four-and-eight-train/index.js";

// F-2026-12-16-0200: with the hole inside the row, "what comes next?" names the wrong number.
describe("numeria missing number inside the row", () => {
  it("asks which number is missing, in English and French", () => {
    for (const tier of fourAndEight.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = fourAndEight.generateQuestion(tier, seed);
        const prompt = (lang: "en" | "fr"): string => {
          const { presentation } = fourAndEight.toPresentation!(q, lang);
          return presentation.kind === "choice" ? presentation.prompt : "";
        };
        expect(prompt("en"), `tier ${tier} seed ${seed}`).toBe("Which number is missing? Pop it!");
        expect(prompt("fr"), `tier ${tier} seed ${seed}`).toBe("Quel nombre manque ? Éclate-le !");
      }
    }
  });
});

// F-2026-12-16-0210: a child who counts by ones instead of by the step lands on the term before + 1.
describe("numeria skip-count distractors", () => {
  it("always offers 'the number before, plus one', with one right answer and distinct options", () => {
    for (const tier of fourAndEight.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = fourAndEight.generateQuestion(tier, seed) as unknown as {
          payload: { picture: { text: string } };
          opts: { id: string; label: string }[];
          correctId: string;
          vars: { s: number };
        };
        const row = q.payload.picture.text.split(", ");
        const hole = row.indexOf("?");
        const before = Number(row[hole - 1]);
        const labels = q.opts.map((o) => Number(o.label));
        const where = `tier ${tier} seed ${seed}`;
        expect(labels, where).toContain(before + 1);
        expect(new Set(labels).size, where).toBe(labels.length);
        expect(labels.filter((n) => String(n) === q.correctId).length, where).toBe(1);
        expect(before + 1 === Number(q.correctId), where).toBe(false);
        expect(Math.min(...labels), where).toBeGreaterThanOrEqual(0);
      }
    }
  });
});
