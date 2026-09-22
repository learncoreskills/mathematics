import { describe, expect, it } from "vitest";

import { g2Competencies } from "../src/competencies.js";

/**
 * 031-syllabus-activities-coverage T022: quickstart.md's "Coverage check" for tier "G2", plus the
 * gradeCount >= 2 assertion (Constitution Principle III / FR-004). This test only checks this
 * package's own exports against the T008 checklist — the full cross-package coverage check (every
 * `mathematics.G2.<index>` bullet resolves in `allCompetencies`) runs once `g2Competencies` is
 * wired into `curriculum.ts` (T023) and is re-verified by Phase 5's T042 whole-feature run.
 */

const UNCOVERED_G2_IDS = [
  "mathematics.G2.0",
  "mathematics.G2.1",
  "mathematics.G2.2",
  "mathematics.G2.3",
  "mathematics.G2.4",
  "mathematics.G2.5",
  "mathematics.G2.6",
  "mathematics.G2.7",
  "mathematics.G2.8",
  "mathematics.G2.9",
  "mathematics.G2.10",
  "mathematics.G2.11",
  "mathematics.G2.12",
  "mathematics.G2.13",
  "mathematics.G2.14",
  "mathematics.G2.15",
  "mathematics.G2.16",
  "mathematics.G2.17",
  "mathematics.G2.18",
  "mathematics.G2.19",
  "mathematics.G2.20",
  "mathematics.G2.21",
];

describe("g2Competencies coverage", () => {
  it("has exactly one competency per T008-listed uncovered mathematics.G2.<index> id", () => {
    const coveredIds = new Set(g2Competencies.map((c) => c.frameworkSkillId));
    for (const id of UNCOVERED_G2_IDS) {
      expect(coveredIds.has(id)).toBe(true);
    }
    expect(g2Competencies).toHaveLength(UNCOVERED_G2_IDS.length);
  });

  it("has no duplicate frameworkSkillId", () => {
    const ids = g2Competencies.map((c) => c.frameworkSkillId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has no duplicate competency id", () => {
    const ids = g2Competencies.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("every competency targets Grade 2 with gradeCount >= 2", () => {
    for (const competency of g2Competencies) {
      expect(competency.targetGrade).toBe(2);
      expect(competency.gradeCount).toBeGreaterThanOrEqual(2);
    }
  });

  it("every competency's scoreInputs self-references its own id", () => {
    for (const competency of g2Competencies) {
      expect(competency.scoreInputs).toEqual([{ kind: "activity", id: competency.id }]);
    }
  });
});
