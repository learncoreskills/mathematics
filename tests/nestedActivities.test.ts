import { describe, expect, it } from "vitest";

import { activityDir } from "../scripts/activityDirs.ts";
import { activityDirOf, folderOfPath, withDuplicateIdProblems, type DiscoveredActivity } from "../src/discoverCore.ts";

describe("activity folder paths (spec 096: islands/<island>/activities/<id>)", () => {
  it("resolves the folder and the id of a file, with any prefix and separator", () => {
    const path = "../islands/number-sense/activities/count-on-hop-chart/activity.json";
    expect(activityDirOf(path)).toBe("islands/number-sense/activities/count-on-hop-chart");
    expect(folderOfPath(path)).toBe("count-on-hop-chart");
    expect(folderOfPath("islands\\time\\activities\\read-it\\sub\\x.ts")).toBe("read-it");
  });

  it("ignores everything that is not inside an activity", () => {
    for (const path of ["../src/index.ts", "islands/time/island.json", "islands/time/activities/README.md", "activities/old/index.ts"]) expect(activityDirOf(path), path).toBeUndefined();
  });

  it("finds an activity of this subject by its id", () => {
    expect(activityDir("count-on-hop-chart")).toBe("islands/number-sense/activities/count-on-hop-chart");
    expect(() => activityDir("no-such-activity")).toThrow(/no activity "no-such-activity"/);
  });
});

describe("duplicate activity ids", () => {
  const valid = (folder: string): DiscoveredActivity => ({ folder, id: folder, status: "valid", problems: [] });

  it("leaves unique ids valid and records their folder", () => {
    const out = withDuplicateIdProblems([{ dir: "islands/x/activities/a", activity: valid("a") }]);
    expect(out.map((a) => [a.folder, a.status, a.path])).toEqual([["a", "valid", "islands/x/activities/a"]]);
  });

  it("marks both copies invalid when two islands use the same id", () => {
    const out = withDuplicateIdProblems([
      { dir: "islands/x/activities/dup", activity: valid("dup") },
      { dir: "islands/y/activities/dup", activity: valid("dup") },
    ]);
    expect(out.map((a) => a.status)).toEqual(["invalid", "invalid"]);
    expect(out[0]!.problems[0]).toBe('duplicate activity id "dup" also at islands/y/activities/dup');
  });
});
