import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { findUnknownCompetencies, loadManifests } from "../scripts/checkWorldCompetencies.js";
import { allCompetencies } from "../src/curriculum.js";

const known = new Set(["math.a.one", "math.a.two"]);

describe("findUnknownCompetencies", () => {
  it("accepts manifests whose competencyIds are all known", () => {
    expect(findUnknownCompetencies([{ id: "ok", competencyIds: ["math.a.one"] }, { id: "ok2", competencyIds: ["math.a.one", "math.a.two"] }], known)).toEqual([]);
  });

  it("rejects an unknown competencyId and names the activity and the id", () => {
    const problems = findUnknownCompetencies([{ id: "good", competencyIds: ["math.a.one"] }, { id: "bad-game", competencyIds: ["math.a.one", "math.nope.missing"] }], known);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("bad-game");
    expect(problems[0]).toContain("math.nope.missing");
    expect(problems[0]).not.toContain("good");
  });

  it("reports every unknown id, and ignores a manifest without competencyIds", () => {
    const problems = findUnknownCompetencies([{ id: "x", competencyIds: ["u1", "u2"] }, { id: "none" }, { id: "weird", competencyIds: "u3" }], known);
    expect(problems).toHaveLength(2);
  });
});

describe("loadManifests", () => {
  let dir = "";
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it("reads the activities of every island and skips _ folders", () => {
    dir = mkdtempSync(join(tmpdir(), "world-comp-"));
    for (const [folder, id] of [["one/activities/flat", "flat"], ["two/activities/nested", "nested"], ["_template/activities/_starter", "_starter"]] as const) {
      mkdirSync(join(dir, "islands", folder), { recursive: true });
      writeFileSync(join(dir, "islands", folder, "activity.json"), JSON.stringify({ id, competencyIds: ["c"] }));
    }
    expect(loadManifests(dir).map((m) => m.id).sort()).toEqual(["flat", "nested"]);
  });

  it("returns nothing when the folder is missing", () => {
    dir = mkdtempSync(join(tmpdir(), "world-comp-"));
    expect(loadManifests(join(dir, "absent"))).toEqual([]);
  });
});

describe("the shipped activities", () => {
  it("only use competencyIds that exist in the subject's pool", () => {
    const manifests = loadManifests();
    expect(manifests.length).toBeGreaterThan(1000);
    expect(findUnknownCompetencies(manifests, new Set(allCompetencies.map((c) => c.id)))).toEqual([]);
  });
});
