import { describe, expect, it } from "vitest";

import { g5Competencies } from "../src/competencies.js";

/**
 * 031-syllabus-activities-coverage T037: quickstart.md's "Coverage check" for tier "G5", plus the
 * gradeCount >= 2 assertion (Constitution Principle III / FR-004). This test only checks this
 * package's own exports against the T008 checklist — the full cross-package coverage check (every
 * `mathematics.G5.<index>` bullet resolves in `allCompetencies`) runs once `g5Competencies` is
 * wired into `curriculum.ts` (T038) and is re-verified by Phase 5's whole-feature run.
 *
 * `mathematics.G5.0` (primes), `mathematics.G5.2` (square numbers), `mathematics.G5.3` (Roman
 * numerals) and `mathematics.G5.6` (multiply/divide by 10/100/1000) are intentionally absent —
 * already covered by pre-existing competencies in `curriculum.ts`, per T008's inventory output.
 */

const UNCOVERED_G5_IDS = [
  "mathematics.G5.1",
  "mathematics.G5.4",
  "mathematics.G5.5",
  "mathematics.G5.7",
  "mathematics.G5.8",
  "mathematics.G5.9",
  "mathematics.G5.10",
  "mathematics.G5.11",
  "mathematics.G5.12",
  "mathematics.G5.13",
  "mathematics.G5.14",
  "mathematics.G5.15",
  "mathematics.G5.16",
  "mathematics.G5.17",
  "mathematics.G5.18",
  "mathematics.G5.19",
  "mathematics.G5.20",
  "mathematics.G5.21",
  "mathematics.G5.22",
  "mathematics.G5.23",
  "mathematics.G5.24",
  "mathematics.G5.25",
  "mathematics.G5.26",
  "mathematics.G5.27",
  "mathematics.G5.28",
  "mathematics.G5.29",
  "mathematics.G5.30",
  "mathematics.G5.31",
  "mathematics.G5.32",
  "mathematics.G5.33",
  "mathematics.G5.34",
  "mathematics.G5.35",
  "mathematics.G5.36",
  "mathematics.G5.37",
  "mathematics.G5.38",
  "mathematics.G5.39",
  "mathematics.G5.40",
  "mathematics.G5.41",
  "mathematics.G5.42",
  "mathematics.G5.43",
  "mathematics.G5.44",
  "mathematics.G5.45",
  "mathematics.G5.46",
];

describe("g5Competencies coverage", () => {
  it("has exactly one competency per T008-listed uncovered mathematics.G5.<index> id", () => {
    const coveredIds = new Set(g5Competencies.map((c) => c.frameworkSkillId));
    for (const id of UNCOVERED_G5_IDS) {
      expect(coveredIds.has(id)).toBe(true);
    }
    expect(g5Competencies).toHaveLength(UNCOVERED_G5_IDS.length);
  });

  it("has no duplicate frameworkSkillId", () => {
    const ids = g5Competencies.map((c) => c.frameworkSkillId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has no duplicate competency id", () => {
    const ids = g5Competencies.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("every competency targets Grade 5 with gradeCount >= 2", () => {
    for (const competency of g5Competencies) {
      expect(competency.targetGrade).toBe(5);
      expect(competency.gradeCount).toBeGreaterThanOrEqual(2);
    }
  });

  it("every competency's scoreInputs self-references its own id", () => {
    for (const competency of g5Competencies) {
      expect(competency.scoreInputs).toEqual([{ kind: "activity", id: competency.id }]);
    }
  });
});
