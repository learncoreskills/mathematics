import { describe, expect, it } from "vitest";

import { allCompetencies } from "../src/curriculum.js";
import { ALIAS_MAP } from "../src/syllabus/aliasMap.js";

const isSkill = (id: string): boolean => id.startsWith("math.skill.");
const allIds = new Set(allCompetencies.map((c) => c.id));

describe("progress alias map (057 T032)", () => {
  it("covers every old competency id", () => {
    const unmapped = allCompetencies.filter((c) => !isSkill(c.id) && ALIAS_MAP[c.id] === undefined).map((c) => c.id);
    expect(unmapped).toEqual([]);
  });

  it("maps each old id to at least one existing skill competency", () => {
    for (const [oldId, targets] of Object.entries(ALIAS_MAP)) {
      expect(targets.length, oldId).toBeGreaterThan(0);
      for (const target of targets) {
        expect(isSkill(target), `${oldId} -> ${target}`).toBe(true);
        expect(allIds.has(target), `${oldId} -> ${target}`).toBe(true);
      }
    }
  });

  it("only keys old ids (new skill ids pass through unmapped)", () => {
    for (const key of Object.keys(ALIAS_MAP)) expect(isSkill(key)).toBe(false);
  });
});
