/**
 * Per-skill enrichment (058-adsense-compliance, FR-027, data-model.md "Enrichment record"): original
 * parent-facing text for a syllabus skill, written separately in each language, so generated skill
 * pages carry real content instead of a title and one line.
 */
export type Lang = "en" | "fr";

export interface SkillEnrichment {
  /** What the competency means, in plain words. */
  meaning: string;
  /** At least two worked tasks or things to try. */
  examples: string[];
  /** Typical mistakes and what they tell you. */
  commonMistakes: string[];
}

/** One file per language and level: `enrichment/<lang>/<level>.json`, keyed by skill id. */
export type EnrichmentFile = Record<string, SkillEnrichment>;

const HEADINGS: Record<Lang, { meaning: string; examples: string; mistakes: string }> = {
  en: { meaning: "What this skill means", examples: "Things to try", mistakes: "Common mistakes" },
  fr: { meaning: "Ce que signifie cette compétence", examples: "À essayer", mistakes: "Erreurs fréquentes" },
};

/** The enrichment as markdown, the form the app renders and counts. */
export function enrichmentMarkdown(enrichment: SkillEnrichment, lang: Lang): string {
  const h = HEADINGS[lang];
  return [
    `## ${h.meaning}`,
    enrichment.meaning,
    `## ${h.examples}`,
    ...enrichment.examples.map((example) => `- ${example}`),
    `## ${h.mistakes}`,
    ...enrichment.commonMistakes.map((mistake) => `- ${mistake}`),
  ].join("\n\n");
}

/**
 * Readable-word count (same algorithm as app/apps/web/src/ads/readableWords.ts and
 * blog/scripts/readableWords.ts - KEEP IDENTICAL): code, HTML, link targets, markers and bare URLs
 * stripped, then whitespace-separated tokens containing a letter or digit.
 */
export function readableWordCount(markdown: string): number {
  const text = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/~~~[\s\S]*?~~~/g, " ")
    .replace(/`[^`\n]*`/g, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^[ \t]{0,3}#{1,6}[ \t]+/gm, "")
    .replace(/^[ \t]*(?:[-*+]|\d+[.)])[ \t]+/gm, "")
    .replace(/^[ \t]*>+[ \t]?/gm, "")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[*_~|]+/g, " ");
  return text.split(/\s+/).filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
}

/** Readable words the enrichment adds to its page. */
export function enrichmentWordCount(enrichment: SkillEnrichment, lang: Lang): number {
  return readableWordCount(enrichmentMarkdown(enrichment, lang));
}
