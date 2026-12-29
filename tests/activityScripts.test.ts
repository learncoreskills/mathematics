import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { checkBoundaries, main as boundariesMain } from "../scripts/checkActivityBoundaries.js";
import { discoverActivityFolders, main as discoverMain } from "../scripts/discoverActivities.js";

const manifest = (id: string) =>
  JSON.stringify({ id, version: "1.0.0", interfaceVersion: 1, format: "numeric", competencyIds: ["m.x"], tiers: [1], icon: "x" });

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "activities-"));
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
  vi.restoreAllMocks();
});

function activity(folder: string, files: Record<string, string>) {
  const at = join(dir, "islands", "isle", "activities", folder);
  mkdirSync(at, { recursive: true });
  for (const [name, text] of Object.entries(files)) writeFileSync(join(at, name), text);
}

describe("discoverActivities script", () => {
  it("lists valid and invalid folders, skipping _ folders", () => {
    activity("good", { "activity.json": manifest("good"), "index.ts": "export default 1;" });
    activity("wrong", { "activity.json": manifest("other"), "index.ts": "" });
    activity("noindex", { "activity.json": manifest("noindex") });
    activity("nomanifest", { "index.ts": "" });
    activity("broken", { "activity.json": "{ nope", "index.ts": "" });
    activity("_starter", { "activity.json": manifest("_starter") });
    const found = discoverActivityFolders(dir);
    expect(found.map((a) => [a.folder, a.status])).toEqual([
      ["broken", "invalid"],
      ["good", "valid"],
      ["noindex", "invalid"],
      ["nomanifest", "invalid"],
      ["wrong", "invalid"],
    ]);
    expect(discoverMain([], dir)).toBe(1);
    expect(discoverMain(["good"], dir)).toBe(0);
    expect(discoverMain(["missing"], dir)).toBe(1);
  });

  it("returns nothing when there is no activities folder, and reads the real one", () => {
    expect(discoverActivityFolders(join(dir, "none"))).toEqual([]);
    expect(discoverActivityFolders().map((a) => a.folder)).toContain("mental-addition");
    expect(discoverMain(["mental-addition"])).toBe(0);
  }, 60_000); // scans all activity folders; default 5s is too tight under full-suite load
});

describe("checkActivityBoundaries script", () => {
  it("does not let one activity of an island use another", () => {
    activity("one", { "index.ts": 'import x from "../two/index";\nexport default x;' });
    activity("two", { "index.ts": "export default 1;" });
    expect(checkBoundaries(dir).map((v) => v.specifier)).toEqual(["../two/index"]);
    expect(checkBoundaries(dir, "two")).toEqual([]);
  });

  it("accepts kit, engine and in-folder imports, and test imports of vitest", () => {
    activity("ok", {
      "index.ts": 'import { a } from "@learncoreskills/activity-kit";\nimport s from "./strings.en.json";\nexport default [a, s];',
      "x.test.ts": 'import { it } from "vitest";\nimport "./index";',
    });
    activity("ok/sub", { "helper.ts": 'import x from "../index";\nexport default x;', "notes.md": "not code" });
    activity("_starter", { "index.ts": 'import x from "react";' });
    expect(checkBoundaries(dir)).toEqual([]);
    expect(boundariesMain([], dir)).toBe(0);
  });

  it("flags imports that leave the folder, other packages and vitest outside tests", () => {
    activity("bad", {
      "index.ts": 'import a from "../other/index";\nimport r from "react";\nimport v from "vitest";\nconst l = await import("../../x");',
    });
    const found = checkBoundaries(dir);
    expect(found.map((v) => v.specifier)).toEqual(["../other/index", "react", "vitest", "../../x"]);
    expect(boundariesMain([], dir)).toBe(1);
    expect(boundariesMain(["good"], dir)).toBe(0);
  });

  it("is quiet when there is no activities folder and passes on the real activities", () => {
    expect(checkBoundaries(join(dir, "none"))).toEqual([]);
    expect(boundariesMain([])).toBe(0);
  }, 60_000); // scans all activity folders; default 5s is too tight under full-suite load
});
