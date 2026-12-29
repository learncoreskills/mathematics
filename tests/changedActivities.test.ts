import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { classifyChanged, gitChangedPaths, main as changedMain } from "../scripts/changedActivities.js";
import { main as versionsMain, versionOf, versionWarnings } from "../scripts/checkActivityVersions.js";

describe("classifyChanged", () => {
  it("maps paths to activity ids and the catalogue flag", () => {
    expect(classifyChanged(["islands\\x\\activities\\b\\index.ts", "islands/x/activities/a/strings.en.json", "islands/y/activities/a/x.ts", "src/other.ts"])).toEqual({
      activities: ["a", "b"],
      catalogue: false,
    });
    expect(classifyChanged(["catalogue/g1.json"]).catalogue).toBe(true);
    expect(classifyChanged(["src/catalogue.ts"]).catalogue).toBe(true);
  });

  it("ignores _ folders and loose files in activities/", () => {
    expect(classifyChanged(["islands/_template/activities/_starter/index.ts", "islands/x/island.json", "islands/README.md"])).toEqual({ activities: [], catalogue: false });
  });
});

describe("versionWarnings", () => {
  const json = (version: string) => JSON.stringify({ version });
  it("warns only when a changed activity keeps its version", () => {
    const base: Record<string, string | undefined> = { same: json("1.0.0"), bumped: json("1.0.0"), fresh: undefined, bad: "{" };
    const now: Record<string, string | undefined> = { same: json("1.0.0"), bumped: json("1.1.0"), fresh: json("1.0.0"), bad: "{" };
    const out = versionWarnings(["same", "bumped", "fresh", "bad"], (id) => base[id], (id) => now[id]);
    expect(out).toEqual(["activity same changed but version 1.0.0 in activity.json was not bumped"]);
  });

  it("reads versions defensively", () => {
    expect(versionOf(undefined)).toBeUndefined();
    expect(versionOf("{")).toBeUndefined();
    expect(versionOf('{"version":2}')).toBeUndefined();
    expect(versionOf('{"version":"1.2.3"}')).toBe("1.2.3");
  });
});

const hasGit = (() => {
  try {
    execFileSync("git", ["--version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();

describe.skipIf(!hasGit)("git integration", () => {
  let dir: string;
  const git = (...args: string[]) => execFileSync("git", args, { cwd: dir, stdio: "ignore" });
  const put = (rel: string, text: string) => {
    mkdirSync(dirname(join(dir, rel)), { recursive: true });
    writeFileSync(join(dir, rel), text);
  };
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "changed-"));
    git("init", "-q");
    git("config", "user.email", "t@t");
    git("config", "user.name", "t");
    put("islands/x/activities/a/activity.json", '{"version":"1.0.0"}');
    put("islands/x/activities/b/activity.json", '{"version":"1.0.0"}');
    git("add", ".");
    git("commit", "-qm", "init");
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it("finds modified and untracked files, and warns about a missing bump", () => {
    put("islands/x/activities/a/index.ts", "x");
    put("islands/x/activities/b/index.ts", "x");
    put("islands/x/activities/b/activity.json", '{"version":"1.1.0"}');
    put("islands/x/activities/c/activity.json", '{"version":"1.0.0"}');
    expect(classifyChanged(gitChangedPaths("HEAD", dir)).activities).toEqual(["a", "b", "c"]);
    expect(versionsMain(["HEAD"], dir)).toBe(0);
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("activity a changed"));
  });

  it("prints the changed set as JSON", () => {
    expect(changedMain(["HEAD"])).toBe(0);
    expect(console.log).toHaveBeenCalledWith(expect.stringMatching(/^\{"activities":\[.*\],"catalogue":(true|false)\}$/));
  });
});
