import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { activityDir } from "../scripts/activityDirs.ts";
import { catalogueData } from "../src/catalogue.js";
import { allCompetencies } from "../src/curriculum.js";
import { ALIAS_MAP } from "../src/syllabus/aliasMap.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const EQUALS = "math.algebra.equals-means-the-same-as";

const g1 = catalogueData.levels.find((l) => String(l.level) === "G1")!.skills;
const skill = (id: string) => g1.find((s) => s.id === id)!;
const activityCompetencies = (id: string): string[] =>
  (JSON.parse(readFileSync(join(ROOT, activityDir(id), "activity.json"), "utf8")) as { competencyIds: string[] }).competencyIds;

// F-2026-12-16-2004: G1.ALG.3 (number patterns, growing shape patterns) must not share the equals-sign competency.
describe("G1 pattern skills have their own competency ids", () => {
  const cases = [
    { skill: "G1-ALG-6", activities: ["pattern-detective", "rule-machine-peek"] },
    { skill: "G1-ALG-7", activities: ["growing-tile-staircase", "next-shape-builder"] },
  ];

  it("gives G1-ALG-6 and G1-ALG-7 distinct ids, neither of them the equals-sign one", () => {
    const ids = cases.map((c) => skill(c.skill).competencyId);
    expect(new Set(ids).size).toBe(2);
    for (const id of ids) expect(id).not.toBe(EQUALS);
  });

  for (const c of cases) {
    it(`${c.skill}: registered competency, tagged by its activities, mapped to its skill`, () => {
      const id = skill(c.skill).competencyId!;
      expect(allCompetencies.some((x) => x.id === id)).toBe(true);
      expect(ALIAS_MAP[id]).toEqual([`math.skill.${c.skill.toLowerCase()}`]);
      for (const a of c.activities) {
        expect(activityCompetencies(a), a).toEqual([id]);
      }
    });
  }

  it("the equals-sign competency is still used by G1-ALG-1 and G1-ALG-2 only", () => {
    const users = g1.filter((s) => s.competencyId === EQUALS).map((s) => s.id);
    expect(users).toEqual(["G1-ALG-1", "G1-ALG-2"]);
  });
});
