import { describe, expect, it } from "vitest";

import { g1Competencies } from "../src/competencies.js";

/**
 * 031-syllabus-activities-coverage T017: quickstart.md's "Coverage check" for tier "G1", plus the
 * gradeCount >= 2 assertion (Constitution Principle III / FR-004). This test only checks this
 * package's own exports against the T008 checklist — the full cross-package coverage check (every
 * `mathematics.G1.<index>` bullet resolves in `allCompetencies`) runs once `g1Competencies` is
 * wired into `curriculum.ts` (T018) and is re-verified by Phase 5's T042 whole-feature run.
 */

const UNCOVERED_G1_IDS = [
  "mathematics.G1.1",
  "mathematics.G1.6",
  "mathematics.G1.11",
  "mathematics.G1.12",
  "mathematics.G1.13",
  "mathematics.G1.14",
  "mathematics.G1.15",
  "mathematics.G1.16",
  "mathematics.G1.17",
  "mathematics.G1.18",
  "mathematics.G1.19",
  "mathematics.G1.20",
  "mathematics.G1.21",
  "mathematics.G1.22",
  "mathematics.G1.23",
];

describe("g1Competencies coverage", () => {
  it("has exactly one competency per T008-listed uncovered mathematics.G1.<index> id", () => {
    const coveredIds = new Set(g1Competencies.map((c) => c.frameworkSkillId));
    for (const id of UNCOVERED_G1_IDS) {
      expect(coveredIds.has(id)).toBe(true);
    }
    expect(g1Competencies).toHaveLength(UNCOVERED_G1_IDS.length);
  });

  it("has no duplicate frameworkSkillId", () => {
    const ids = g1Competencies.map((c) => c.frameworkSkillId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has no duplicate competency id", () => {
    const ids = g1Competencies.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("every competency targets Grade 1 with gradeCount >= 2", () => {
    for (const competency of g1Competencies) {
      expect(competency.targetGrade).toBe(1);
      expect(competency.gradeCount).toBeGreaterThanOrEqual(2);
    }
  });

  it("every competency's scoreInputs self-references its own id", () => {
    for (const competency of g1Competencies) {
      expect(competency.scoreInputs).toEqual([{ kind: "activity", id: competency.id }]);
    }
  });
});
