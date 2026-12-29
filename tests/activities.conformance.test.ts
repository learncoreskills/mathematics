import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { discoveredActivities } from "../src/discover.js";
import { isGame } from "../src/discoverCore.js";

// One describe per discovered activity, so a failure names the activity (spec 072, T015).
describe("activity conformance", () => {
  it("discovers at least the pilot activities", () => {
    const ids = discoveredActivities.map((a) => a.id);
    expect(ids).toEqual(expect.arrayContaining(["mental-addition", "count-on-hop-chart"]));
  });

  for (const found of discoveredActivities) {
    describe(found.folder, () => {
      it("passes discovery validation", () => {
        expect(found.problems).toEqual([]);
      });

      // A standalone game is played by engine/gameConformance.test.ts.
      it.skipIf(isGame(found))("passes runConformance", () => {
        expect(found.activity, `${found.folder} has no loaded module`).toBeDefined();
        const result = runConformance(found.activity!, { folderName: found.folder });
        expect(result.failures).toEqual([]);
      });
    });
  }
});
