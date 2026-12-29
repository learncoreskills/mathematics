/**
 * Gate for the per-skill enrichment text (058-adsense-compliance, FR-027): structure, no
 * placeholders, and no paragraph shared between rows (shared boilerplate would make "enriched"
 * pages near-duplicates, which is exactly what AdSense treats as low-value content).
 */
import { enrichmentWordCount, type EnrichmentFile, type Lang } from "../src/syllabus/enrichment.ts";

/** An enriched page must carry at least this many readable words of enrichment, so the page
 *  (title + description + enrichment) clears the 300-word thin-page threshold. */
export const MIN_ENRICHMENT_WORDS = 250;
/** A paragraph this long or longer that appears under two rows is boilerplate. */
const MIN_DUPLICATE_WORDS = 8;
const PLACEHOLDER = /\bTODO\b|lorem ipsum|\[…\]|\[\.\.\.\]/i;

export type EnrichmentByLang = Record<Lang, Record<string, EnrichmentFile>>;

function normalise(paragraph: string): string {
  return paragraph.toLowerCase().replace(/\s+/g, " ").trim();
}

export function checkEnrichment(data: EnrichmentByLang, knownSkillIds: ReadonlySet<string>, knownLevels: readonly string[]): string[] {
  const errors: string[] = [];
  for (const lang of ["en", "fr"] as const) {
    const seen = new Map<string, string>();
    for (const [level, file] of Object.entries(data[lang])) {
      if (!knownLevels.includes(level)) errors.push(`${lang}/${level}: unknown level`);
      for (const [id, entry] of Object.entries(file)) {
        const where = `${lang}/${id}`;
        if (!knownSkillIds.has(id)) errors.push(`${where}: unknown skill id`);
        else if (!id.startsWith(`${level}-`)) errors.push(`${where}: listed under level ${level}`);
        if (typeof entry.meaning !== "string" || entry.meaning.trim() === "") errors.push(`${where}: meaning is empty`);
        if (!Array.isArray(entry.examples) || entry.examples.length < 2) errors.push(`${where}: needs at least 2 examples`);
        if (!Array.isArray(entry.commonMistakes) || entry.commonMistakes.length < 1) errors.push(`${where}: needs at least 1 common mistake`);
        const paragraphs = [entry.meaning, ...(entry.examples ?? []), ...(entry.commonMistakes ?? [])].filter(
          (p): p is string => typeof p === "string",
        );
        if (paragraphs.some((p) => p.trim() === "")) errors.push(`${where}: has an empty paragraph`);
        if (paragraphs.some((p) => PLACEHOLDER.test(p))) errors.push(`${where}: contains a placeholder marker`);
        for (const paragraph of paragraphs) {
          const key = normalise(paragraph);
          if (key.split(" ").length < MIN_DUPLICATE_WORDS) continue;
          const first = seen.get(key);
          if (first !== undefined && first !== id) errors.push(`${where}: paragraph repeated from ${first} ("${paragraph.slice(0, 40)}...")`);
          else seen.set(key, id);
        }
        if (errors.every((e) => !e.startsWith(where))) {
          const words = enrichmentWordCount(entry, lang);
          if (words < MIN_ENRICHMENT_WORDS) errors.push(`${where}: ${words} words of enrichment (< ${MIN_ENRICHMENT_WORDS})`);
        }
      }
    }
  }
  return errors;
}

/** Skills enriched in one language but not the other (reported, not an error: batches may land per language). */
export function missingCounterparts(data: EnrichmentByLang): string[] {
  const ids = (lang: Lang): Set<string> => new Set(Object.values(data[lang]).flatMap((file) => Object.keys(file)));
  const en = ids("en");
  const fr = ids("fr");
  return [...[...en].filter((id) => !fr.has(id)).map((id) => `${id}: en only`), ...[...fr].filter((id) => !en.has(id)).map((id) => `${id}: fr only`)];
}
