import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { EN_AL, FR_AL } from "./strings-al.js";

// F-2026-12-16-1006: the equation prompts read as one short sentence with no undefined "equation", and the
// keypad shows the sum as large and as dark as the typed answer.

const PROMPTS = ["q.eqTf", "q.eqBalance", "q.eqSorter"] as const;

describe("equation prompts at G1 reading level", () => {
  for (const [lang, table] of [["en", EN_AL], ["fr", FR_AL]] as const) {
    for (const key of PROMPTS) {
      it(`${lang} ${key} is one short sentence without the word equation`, () => {
        const text = table[key]!;
        expect(text.split(/\s+/).length, text).toBeLessThanOrEqual(6); // French puts a space before ? and :, which counts as a token
        expect(text.match(/[.?!]/g)?.length, text).toBe(1);
        expect(text.endsWith("?") || text.endsWith("."), text).toBe(true);
        expect(text, text).not.toMatch(/equation|égalité/i);
      });
    }
  }
});

describe("keypad sum on the screen", () => {
  const css = readFileSync(new URL("../scenes/world/BuildGames.tsx", import.meta.url), "utf8");
  const rule = (name: string): string => new RegExp(`\\.${name}\\{([^}]*)\\}`).exec(css)![1]!;

  it("is at least as big as the typed answer and fully opaque", () => {
    const size = (r: string): number => Number(/font-size:([\d.]+)rem/.exec(r)![1]);
    expect(size(rule("kp-expr"))).toBeGreaterThanOrEqual(size(rule("kp-val")));
    expect(rule("kp-expr")).not.toMatch(/opacity/);
  });
});
