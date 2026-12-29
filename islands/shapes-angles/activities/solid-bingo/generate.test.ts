import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { SOLID_NAMES, type Exhibit, type SolidName } from "../../../../shared/world-games/nametags";
import { judgeCatch, POND_TIERS } from "../../../../shared/world-games/solidpond";

import activity from "./index";

describe("solid-bingo", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "solid-bingo" }).failures).toEqual([]);
  });

  it("can always answer every call, and never leaves the last call to what remains", () => {
    const called = new Set<SolidName>();
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { solids, calls } = q["payload"] as { solids: Exhibit[]; calls: SolidName[] };
        expect(solids).toHaveLength(POND_TIERS[tier]!.afloat);
        expect(calls).toHaveLength(POND_TIERS[tier]!.calls);
        expect(new Set(solids.map((s) => s.solid)).size).toBe(SOLID_NAMES.length);
        expect(new Set(calls).size).toBeGreaterThanOrEqual(3);
        const left = [...solids];
        for (const name of calls) {
          called.add(name);
          expect(new Set(left.map((s) => s.solid)).size).toBeGreaterThan(1);
          const i = left.findIndex((s) => s.solid === name);
          expect(i).toBeGreaterThanOrEqual(0);
          left.splice(i, 1);
        }
        expect(left.length).toBeGreaterThanOrEqual(3);
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        expect(activity.validateAnswer(q, "mix_cone_cube").correct).toBe(false);
      }
    }
    expect([...called].sort()).toEqual([...SOLID_NAMES].sort());
  });

  it("is right only when the caught solid has the called name", () => {
    for (const asked of SOLID_NAMES) {
      for (const caught of SOLID_NAMES) expect(judgeCatch(asked, caught) === "right").toBe(asked === caught);
    }
  });
});
