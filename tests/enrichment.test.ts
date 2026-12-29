import { describe, expect, it } from "vitest";

import { MIN_ENRICHMENT_WORDS, checkEnrichment, missingCounterparts, type EnrichmentByLang } from "../scripts/checkEnrichment.ts";
import { enrichmentMarkdown, enrichmentWordCount, readableWordCount, type SkillEnrichment } from "../src/syllabus/enrichment.ts";
import { skillById, syllabus } from "../src/syllabus/index.js";
import en_K from "../src/syllabus/enrichment/en/K.json" with { type: "json" };
import fr_K from "../src/syllabus/enrichment/fr/K.json" with { type: "json" };

const LEVELS = ["K", "G1", "G2", "G3", "G4", "G5", "G6"];
const IDS = new Set(syllabus.skills.map((skill) => skill.id));
const words = (n: number, tag = "w"): string => Array.from({ length: n }, (_, i) => `${tag}${i}`).join(" ");

function entry(tag: string, n = 90): SkillEnrichment {
  return { meaning: words(n, `${tag}m`), examples: [words(n, `${tag}a`), words(n, `${tag}b`)], commonMistakes: [words(n, `${tag}c`)] };
}

const ok = (): EnrichmentByLang => ({ en: { K: { "K-NS-1": entry("x") } }, fr: { K: { "K-NS-1": entry("y") } } });

describe("enrichment text", () => {
  it("renders headings and bullets per language", () => {
    const text = enrichmentMarkdown({ meaning: "M", examples: ["E1", "E2"], commonMistakes: ["C1"] }, "fr");
    expect(text).toContain("## Ce que signifie cette compétence");
    expect(text).toContain("- E2");
    expect(enrichmentMarkdown({ meaning: "M", examples: ["E"], commonMistakes: ["C"] }, "en")).toContain("## Common mistakes");
  });

  it("counts readable words the same way the app and the blog do (parity table)", () => {
    const n = (count: number): string => Array.from({ length: count }, (_, i) => `w${i}`).join(" ");
    expect(readableWordCount(n(299))).toBe(299);
    expect(readableWordCount("moss glass assess")).toBe(3);
    expect(readableWordCount("Les élèves comptent à l'école très vite")).toBe(7);
    expect(readableWordCount(`\`\`\`\n${n(400)}\n\`\`\``)).toBe(0);
    expect(readableWordCount("[read the guide](https://example.com/very/long/path)")).toBe(3);
    expect(readableWordCount("")).toBe(0);
    expect(readableWordCount("## Title here\n\n- first item\n1. second item\n<b>bold</b> text")).toBe(8);
  });

  it("counts the headings and bullets text of an enrichment, not the markers", () => {
    const e = { meaning: "one two", examples: ["three", "four"], commonMistakes: ["five"] };
    // Headings 4 + 3 + 2, body 2 + 1 + 1 + 1.
    expect(enrichmentWordCount(e, "en")).toBe(14);
  });
});

describe("checkEnrichment", () => {
  it("accepts well-formed, distinct, long-enough enrichment", () => {
    expect(checkEnrichment(ok(), IDS, LEVELS)).toEqual([]);
  });

  it("flags an unknown skill id and a skill listed under the wrong level", () => {
    const data = ok();
    data.en.K = { "K-NS-1": entry("x"), "K-ZZ-99": entry("q") };
    expect(checkEnrichment(data, IDS, LEVELS).join()).toMatch(/K-ZZ-99: unknown skill id/);
    const wrong: EnrichmentByLang = { en: { G1: { "K-NS-1": entry("x") } }, fr: {} };
    expect(checkEnrichment(wrong, IDS, LEVELS).join()).toMatch(/listed under level G1/);
  });

  it("flags too few examples, no mistakes, an empty meaning and an unknown level", () => {
    const data = ok();
    data.en.K = { "K-NS-1": { meaning: " ", examples: ["only one"], commonMistakes: [] } };
    const errors = checkEnrichment(data, IDS, LEVELS).join();
    expect(errors).toMatch(/meaning is empty/);
    expect(errors).toMatch(/at least 2 examples/);
    expect(errors).toMatch(/at least 1 common mistake/);
    expect(checkEnrichment({ en: { Z9: {} }, fr: {} }, IDS, LEVELS).join()).toMatch(/unknown level/);
  });

  it("flags placeholder text and empty paragraphs", () => {
    const data = ok();
    data.en.K = { "K-NS-1": { ...entry("x"), meaning: `${words(90)} TODO fill in` } };
    expect(checkEnrichment(data, IDS, LEVELS).join()).toMatch(/placeholder/);
    data.en.K = { "K-NS-1": { ...entry("x"), examples: [words(90), ""] } };
    expect(checkEnrichment(data, IDS, LEVELS).join()).toMatch(/empty paragraph/);
  });

  it("flags a paragraph shared between two rows (shared boilerplate)", () => {
    const shared = words(30, "shared");
    const data = ok();
    data.en.K = {
      "K-NS-1": { ...entry("x"), commonMistakes: [shared] },
      "K-NS-2": { ...entry("z"), commonMistakes: [shared] },
    };
    expect(checkEnrichment(data, IDS, LEVELS).join()).toMatch(/K-NS-2: paragraph repeated from K-NS-1/);
  });

  it("does not treat the same short phrase under two rows as boilerplate", () => {
    const data = ok();
    data.en.K = {
      "K-NS-1": { ...entry("x"), commonMistakes: ["Skipping a number.", words(100, "p")] },
      "K-NS-2": { ...entry("z"), commonMistakes: ["Skipping a number.", words(100, "q")] },
    };
    expect(checkEnrichment(data, IDS, LEVELS)).toEqual([]);
  });

  it("requires enough enrichment words for the page to clear the thin threshold", () => {
    const data = ok();
    data.en.K = { "K-NS-1": entry("x", 20) };
    expect(checkEnrichment(data, IDS, LEVELS).join()).toMatch(new RegExp(`< ${MIN_ENRICHMENT_WORDS}`));
  });

  it("reports a language that has a skill the other lacks", () => {
    const data = ok();
    data.fr.K = {};
    expect(missingCounterparts(data)).toEqual(["K-NS-1: en only"]);
  });
});

describe("the real enrichment data", () => {
  const real: EnrichmentByLang = { en: { K: en_K as never }, fr: { K: fr_K as never } };

  it("passes the gate", () => {
    expect(checkEnrichment(real, IDS, LEVELS)).toEqual([]);
  });

  it("is available in both languages for every enriched skill", () => {
    expect(missingCounterparts(real)).toEqual([]);
  });

  it("is merged onto the skills of the syllabus", () => {
    const skill = skillById("K-NS-2");
    expect(skill?.enrichment?.en?.meaning).toBe(en_K["K-NS-2"].meaning);
    expect(skill?.enrichment?.fr?.examples).toHaveLength(3);
    expect(skillById("K-NS-3")?.enrichment).toBeUndefined();
  });

  it("gives every enriched page enough text to clear the 300-word threshold", () => {
    for (const [id, e] of Object.entries(en_K)) {
      expect(enrichmentWordCount(e, "en") + readableWordCount(skillById(id)!.title.en + " " + skillById(id)!.description.en), id).toBeGreaterThanOrEqual(300);
    }
    for (const [id, e] of Object.entries(fr_K)) {
      expect(enrichmentWordCount(e, "fr") + readableWordCount(skillById(id)!.title.fr + " " + skillById(id)!.description.fr), id).toBeGreaterThanOrEqual(300);
    }
  });
});
