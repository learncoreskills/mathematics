import { describe, expect, it } from "vitest";

import { g3Competencies } from "../src/competencies.js";

/**
 * 031-syllabus-activities-coverage T027: quickstart.md's "Coverage check" for tier "G3", plus the
 * gradeCount >= 2 assertion (Constitution Principle III / FR-004). This test only checks this
 * package's own exports against the T008 checklist — the full cross-package coverage check (every
 * `mathematics.G3.<index>` bullet resolves in `allCompetencies`) runs once `g3Competencies` is
 * wired into `curriculum.ts` (T028) and is re-verified by Phase 5's T042 whole-feature run.
 *
 * `mathematics.G3.1` is intentionally absent — it is already covered by a pre-existing competency
 * (`math.place-value.powers-of-ten`) in `curriculum.ts`, per T008's inventory output.
 */

const UNCOVERED_G3_IDS = [
  "mathematics.G3.0",
  "mathematics.G3.2",
  "mathematics.G3.3",
  "mathematics.G3.4",
  "mathematics.G3.5",
  "mathematics.G3.6",
  "mathematics.G3.7",
  "mathematics.G3.8",
  "mathematics.G3.9",
  "mathematics.G3.10",
  "mathematics.G3.11",
  "mathematics.G3.12",
  "mathematics.G3.13",
  "mathematics.G3.14",
  "mathematics.G3.15",
  "mathematics.G3.16",
  "mathematics.G3.17",
  "mathematics.G3.18",
  "mathematics.G3.19",
  "mathematics.G3.20",
  "mathematics.G3.21",
  "mathematics.G3.22",
  "mathematics.G3.23",
  "mathematics.G3.24",
  "mathematics.G3.25",
];

describe("g3Competencies coverage", () => {
  it("has exactly one competency per T008-listed uncovered mathematics.G3.<index> id", () => {
    const coveredIds = new Set(g3Competencies.map((c) => c.frameworkSkillId));
    for (const id of UNCOVERED_G3_IDS) {
      expect(coveredIds.has(id)).toBe(true);
    }
    expect(g3Competencies).toHaveLength(UNCOVERED_G3_IDS.length);
  });

  it("has no duplicate frameworkSkillId", () => {
    const ids = g3Competencies.map((c) => c.frameworkSkillId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has no duplicate competency id", () => {
    const ids = g3Competencies.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("every competency targets Grade 3 with gradeCount >= 2", () => {
    for (const competency of g3Competencies) {
      expect(competency.targetGrade).toBe(3);
      expect(competency.gradeCount).toBeGreaterThanOrEqual(2);
    }
  });

  it("every competency's scoreInputs self-references its own id", () => {
    for (const competency of g3Competencies) {
      expect(competency.scoreInputs).toEqual([{ kind: "activity", id: competency.id }]);
    }
  });
});
