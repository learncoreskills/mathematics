import { fileURLToPath } from "node:url";

// Same rationale as scripts/build-manifest.ts: this script is run directly via plain
// `node --experimental-strip-types`, which does not rewrite a ".js" specifier to its sibling
// ".ts" source, so both in-repo imports below use the real ".ts" extension.
import { skillsReference, type SkillsFrameworkTier } from "../src/skillsReference.ts";
import { allCompetencies } from "../src/curriculum.ts";

/**
 * 031-syllabus-activities-coverage T008 (Phase 2 — Foundational): one-off coverage-gap inventory.
 *
 * Diffs `skillsReference.ts`'s bullets per tier against `curriculum.ts`'s `allCompetencies[]
 * .frameworkSkillId` values and prints, per tier, the ordered list of `mathematics.<tier>.<index>`
 * ids with no matching competency. This is the authoritative per-item checklist every Phase 3 tier
 * sub-phase (3.P, 3.G1–3.G5) works from — it is not itself part of the coverage check each tier's
 * own `tests/coverage.test.ts` will assert (quickstart.md's "Coverage check").
 *
 * Usage: node --experimental-strip-types scripts/list-uncovered-syllabus-items.ts
 */

const TIERS: SkillsFrameworkTier[] = ["K", "G1", "G2", "G3", "G4", "G5", "G6"];

export interface UncoveredItem {
  id: string;
  text: string;
}

export type UncoveredByTier = Record<SkillsFrameworkTier, UncoveredItem[]>;

/** Pure function (no I/O) so it can be imported and asserted against directly by a test, and
 *  reused by Phase 5's T042 re-run, without re-parsing stdout. */
export function findUncoveredSyllabusItems(): UncoveredByTier {
  const coveredFrameworkSkillIds = new Set(
    allCompetencies.map((c) => c.frameworkSkillId).filter((id): id is string => Boolean(id)),
  );

  const result = {} as UncoveredByTier;
  for (const tier of TIERS) {
    const bullets = skillsReference.en[tier] ?? [];
    result[tier] = bullets
      .map((text, index) => ({ id: `mathematics.${tier}.${index}`, text }))
      .filter((item) => !coveredFrameworkSkillIds.has(item.id));
  }
  return result;
}

function printReport(uncoveredByTier: UncoveredByTier): void {
  let totalUncovered = 0;
  let totalBullets = 0;

  for (const tier of TIERS) {
    const uncovered = uncoveredByTier[tier];
    const tierTotal = skillsReference.en[tier]?.length ?? 0;
    totalBullets += tierTotal;
    totalUncovered += uncovered.length;

    console.log(`\n${tier}: ${uncovered.length} uncovered of ${tierTotal} total`);
    for (const item of uncovered) {
      console.log(`  ${item.id}  ${item.text}`);
    }
  }

  console.log(
    `\nTotal: ${totalUncovered} uncovered of ${totalBullets} syllabus items across all seven tiers.`,
  );
}

// Only run when executed directly (node --experimental-strip-types
// scripts/list-uncovered-syllabus-items.ts), not when imported by a test.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  printReport(findUncoveredSyllabusItems());
}
