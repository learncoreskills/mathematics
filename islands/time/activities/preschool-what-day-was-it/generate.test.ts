import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Page = { id: string; name: string };

const next = (d: number, step: number): number => (d + step + 7) % 7;

/** Reads one question back as the child sees it: the pages, the scraps and the right filling. */
function read(tier: number, seed: number) {
  const q = activity.generateQuestion(tier, seed);
  const payload = q["payload"] as { pages: Page[]; scraps: Page[] };
  const pages = payload.pages.map((p) => (p.id === "" ? null : Number(p.id)));
  return {
    q,
    pages,
    scraps: payload.scraps.map((s) => Number(s.id)),
    answer: q.correctId!.split(",").map(Number),
  };
}

const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);

describe("preschool-what-day-was-it", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-what-day-was-it" }).failures).toEqual([]);
  });

  it("fills every hole with the day before or after its neighbour", () => {
    for (const tier of [1, 2, 3]) {
      for (const seed of SEEDS) {
        const { q, pages, scraps, answer } = read(tier, seed);
        const filled = [...pages];
        let k = 0;
        filled.forEach((d, i) => {
          if (d === null) filled[i] = answer[k++]!;
        });
        expect(k).toBe(answer.length);
        for (let i = 1; i < filled.length; i++) expect(filled[i]).toBe(next(filled[i - 1]!, 1));
        for (const d of answer) expect(scraps).toContain(d);
        // no scrap repeats a day that is still on the calendar
        for (const d of scraps) expect(pages).not.toContain(d);
        expect(new Set(scraps).size).toBe(scraps.length);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
      }
    }
  });

  it("gets harder: two neighbours, then one, then a hole on each side", () => {
    for (const seed of SEEDS) {
      const one = read(1, seed);
      expect(one.pages.map((d) => d === null)).toEqual([false, true, false]);
      expect(one.pages[0]! + 2).toBe(one.pages[2]); // never over the end of the week
      expect(read(2, seed).pages).toHaveLength(2);
      expect(read(3, seed).pages.map((d) => d === null)).toEqual([true, false, true]);
    }
  });

  it("asks both before and after, over every day of the week and the end of the week", () => {
    const two = SEEDS.map((seed) => read(2, seed));
    for (const prompt of ["tpAfter", "tpBefore"]) {
      const days = two.filter((r) => r.q["promptKey"] === prompt).map((r) => r.answer[0]);
      expect(new Set(days).size).toBe(7);
    }
    expect(new Set(SEEDS.map((seed) => read(3, seed).pages[1])).size).toBe(7);
  });

  it("does not give the answer away by its place in the pile", () => {
    for (const tier of [1, 2, 3]) {
      const spots = new Set(SEEDS.map((seed) => {
        const { scraps, answer } = read(tier, seed);
        return scraps.indexOf(answer[0]!);
      }));
      expect(spots.size).toBe(4);
    }
  });

  it("names a slip for every wrong filling", () => {
    for (const tier of [1, 2, 3]) {
      for (const seed of SEEDS) {
        const { q } = read(tier, seed);
        const tags = q["misconception"] as Record<string, string>;
        for (const id of q["optionIds"] as string[]) {
          if (id === q.correctId) expect(tags[id]).toBeUndefined();
          else {
            expect(tags[id]).toBeDefined();
            expect(activity.validateAnswer(q, id).correct).toBe(false);
          }
        }
      }
    }
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (const seed of SEEDS.slice(0, 30)) {
        const { q } = read(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toMatch(/undefined|§|\{day\}/);
        }
      }
    }
  });
});
