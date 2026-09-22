import { describe, expect, it } from "vitest";

import { g4Competencies } from "../src/competencies.js";

/**
 * 031-syllabus-activities-coverage T032: quickstart.md's "Coverage check" for tier "G4", plus the
 * gradeCount >= 2 assertion (Constitution Principle III / FR-004). This test only checks this
 * package's own exports against the T008 checklist — the full cross-package coverage check (every
 * `mathematics.G4.<index>` bullet resolves in `allCompetencies`) runs once `g4Competencies` is
 * wired into `curriculum.ts` (T033) and is re-verified by Phase 5's whole-feature run.
 *
 * `mathematics.G4.1` (negative numbers) and `mathematics.G4.3` (rounding to nearest 10/100/1000)
 * are intentionally absent — already covered by pre-existing competencies in `curriculum.ts`, per
 * T008's inventory output.
 */

const UNCOVERED_G4_IDS = [
  "mathematics.G4.0",
  "mathematics.G4.2",
  "mathematics.G4.4",
  "mathematics.G4.5",
  "mathematics.G4.6",
  "mathematics.G4.7",
  "mathematics.G4.8",
  "mathematics.G4.9",
  "mathematics.G4.10",
  "mathematics.G4.11",
  "mathematics.G4.12",
  "mathematics.G4.13",
  "mathematics.G4.14",
  "mathematics.G4.15",
  "mathematics.G4.16",
  "mathematics.G4.17",
  "mathematics.G4.18",
  "mathematics.G4.19",
  "mathematics.G4.20",
  "mathematics.G4.21",
  "mathematics.G4.22",
  "mathematics.G4.23",
  "mathematics.G4.24",
  "mathematics.G4.25",
  "mathematics.G4.26",
  "mathematics.G4.27",
  "mathematics.G4.28",
  "mathematics.G4.29",
  "mathematics.G4.30",
  "mathematics.G4.31",
  "mathematics.G4.32",
];

describe("g4Competencies coverage", () => {
  it("has exactly one competency per T008-listed uncovered mathematics.G4.<index> id", () => {
    const coveredIds = new Set(g4Competencies.map((c) => c.frameworkSkillId));
    for (const id of UNCOVERED_G4_IDS) {
      expect(coveredIds.has(id)).toBe(true);
    }
    expect(g4Competencies).toHaveLength(UNCOVERED_G4_IDS.length);
  });

  it("has no duplicate frameworkSkillId", () => {
    const ids = g4Competencies.map((c) => c.frameworkSkillId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has no duplicate competency id", () => {
    const ids = g4Competencies.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("every competency targets Grade 4 with gradeCount >= 2", () => {
    for (const competency of g4Competencies) {
      expect(competency.targetGrade).toBe(4);
      expect(competency.gradeCount).toBeGreaterThanOrEqual(2);
    }
  });

  it("every competency's scoreInputs self-references its own id", () => {
    for (const competency of g4Competencies) {
      expect(competency.scoreInputs).toEqual([{ kind: "activity", id: competency.id }]);
    }
  });
});
