import { cpSync, mkdtempSync, readFileSync, rmSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { main } from "../scripts/newActivity.js";
import { discoverActivityFolders } from "../scripts/discoverActivities.js";
import { validateGamePackage } from "../engine/validateGame.js";

let root: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "newact-"));
  mkdirSync(join(root, "islands/isle"), { recursive: true });
  cpSync(resolve(__dirname, "../islands/_template"), join(root, "islands/_template"), { recursive: true });
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
  vi.restoreAllMocks();
});

describe("new:activity", () => {
  it("copies the starter, sets id and format, and skips _starter in discovery", () => {
    expect(main(["--", "isle", "demo-x", "--format", "choice"], root)).toBe(0);
    const m = JSON.parse(readFileSync(join(root, "islands/isle/activities/demo-x/activity.json"), "utf-8")) as { id: string; format: string };
    expect([m.id, m.format]).toEqual(["demo-x", "choice"]);
    expect(discoverActivityFolders(root).map((a) => a.folder)).toEqual(["demo-x"]);
  });

  it("supports numeric and scene, rejects bad input and duplicates", () => {
    expect(main(["isle", "a-one"], root)).toBe(0);
    expect(main(["isle", "a-two", "--format", "scene"], root)).toBe(0);
    expect(main(["isle", "a-one"], root)).toBe(1);
    expect(main(["nowhere", "x"], root)).toBe(1);
    expect(main(["isle"], root)).toBe(1);
    expect(main(["isle", "Bad_Id"], root)).toBe(1);
    expect(main(["isle", "x", "--format", "zzz"], root)).toBe(1);
  });

  it("fills in the grade and the competency, and refuses values that make the manifest invalid", () => {
    expect(main(["isle", "graded", "--grade", "G3", "--competency", "math.x", "--format", "choice"], root)).toBe(0);
    expect(JSON.parse(readFileSync(join(root, "islands/isle/activities/graded/activity.json"), "utf-8"))).toMatchObject({ grade: "G3", competencyIds: ["math.x"], format: "choice" });
    expect(main(["isle", "wrong", "--grade", "third"], root)).toBe(1);
    expect(discoverActivityFolders(root).map((a) => a.folder)).toEqual(["graded"]);
  });

  it("creates a standalone game with the same command, ready to pass the game checks", () => {
    expect(main(["isle", "tap-it", "--format", "game", "--grade", "G1", "--competency", "math.x", "--world", "chronia"], root)).toBe(0);
    expect(discoverActivityFolders(root).map((a) => [a.folder, a.status])).toEqual([["tap-it", "valid"]]);
    const dir = join(root, "islands/isle/activities/tap-it");
    expect(JSON.parse(readFileSync(join(dir, "activity.json"), "utf-8"))).toMatchObject({ id: "tap-it", format: "game", grade: "G1", game: { world: "chronia", variant: expect.any(String) } });
    expect(validateGamePackage(dir, new Set(["math.x"]))).toEqual([]);
    expect(main(["isle", "lost", "--format", "game", "--world", "atlantis"], root)).toBe(1);
    expect(discoverActivityFolders(root)).toHaveLength(1);
  });
});
