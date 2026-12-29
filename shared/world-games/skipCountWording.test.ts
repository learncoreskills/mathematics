import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { WORLD_STRINGS_FR } from "./strings.js";
import { EN_NS_COUNT, FR_NS_COUNT } from "./strings-ns.js";
import { FR_NT } from "./strings-nt.js";
import { EN_OP, FR_OP, FR_OP_DIVIDE, FR_OP_TABLE } from "./strings-op.js";

// F-2026-12-18-0501: "skip count" has ONE French rendering, "compter par sauts" (glossary). The letter n
// ("de n en n") is abstract for a G3 child, so no French game text uses it.

const words = (s: string): string[] => s.match(/[\p{L}\p{N}']+/gu) ?? [];

describe("one French rendering of skip count", () => {
  it("is 'compter par sauts' in the syllabus glossary", () => {
    const glossary = readFileSync(new URL("../../src/syllabus/fr/GLOSSARY.md", import.meta.url), "utf8");
    expect(glossary).toMatch(/\| skip count \| compter par sauts \|/);
    expect(glossary).not.toMatch(/de n en n/);
  });

  it("never says 'de n en n' or 'de {k} en {k}' in French game text", () => {
    for (const [name, dict] of Object.entries({ FR_OP, FR_NT, FR_OP_TABLE, FR_OP_DIVIDE, FR_NS_COUNT })) {
      for (const [key, text] of Object.entries(dict)) {
        expect(text, `${name} ${key}`).not.toMatch(/\bde (n|\{k\}) en (n|\{k\})\b/i);
      }
    }
  });

  it("never says 'Compte de {x} en {x}' anywhere in the French world strings", () => {
    for (const [key, text] of Object.entries(WORLD_STRINGS_FR)) {
      expect(text, key).not.toMatch(/\bCompte de \{(\w+)\} en \{\1\}/);
    }
    expect(WORLD_STRINGS_FR["q.tableSkip"]).toMatch(/^Compte par sauts de \{a\}\. /);
    expect(WORLD_STRINGS_FR["q.nextType"]).toMatch(/^Compte par sauts de \{s\}\. /);
  });

  it("asks 'Compte par sauts de {k}' in the skip-count questions, keeping the placeholder", () => {
    expect(FR_OP["q.groupSkip"]).toMatch(/^Compte par sauts de \{k\}\. /);
    expect(FR_NT["q.multNext"]).toMatch(/^Compte par sauts de \{k\}\. /);
    expect(EN_OP["q.groupSkip"]).toMatch(/\{k\}/);
  });
});

describe("counting hints, wording (language editor)", () => {
  it("the first rung asks what changes each time, without a stiff 'saute-t-on'", () => {
    expect(FR_NS_COUNT["hint.nextSkip.1"]).toBe("Regarde deux voisins. Chaque fois, ça change de combien ?");
    expect(FR_NS_COUNT["hint.nextSkip.1"]).not.toMatch(/saute-t-on/);
  });

  it("the counted-by-ones reason opens with praise, in both languages, and stays short", () => {
    expect(EN_NS_COUNT["reason.counted-by-ones"]).toMatch(/^Nice counting!/);
    expect(FR_NS_COUNT["reason.counted-by-ones"]).toMatch(/^Bien compté !/);
    const en = EN_NS_COUNT["reason.counted-by-ones"]!;
    const fr = FR_NS_COUNT["reason.counted-by-ones"]!;
    expect(words(fr).length).toBeLessThanOrEqual(Math.floor(words(en).length * 1.3));
    expect(fr.length).toBeLessThanOrEqual(en.length * 1.3);
  });
});
