import { mkdtempSync, existsSync, readFileSync, rmSync, mkdirSync, cpSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, describe, expect, it } from "vitest";

import { copyGames } from "../scripts/copyGames.ts";

const ROOT = join(import.meta.dirname, "..");
const GAME = "islands/time/activities/chronia-station-clock-g2";
const tmp = mkdtempSync(join(tmpdir(), "copygames-"));

describe("copyGames", () => {
  afterAll(() => rmSync(tmp, { recursive: true, force: true }));

  function fakeRoot(name: string): string {
    const root = join(tmp, name);
    mkdirSync(join(root, "src"), { recursive: true });
    cpSync(join(ROOT, "src", "competencies.json"), join(root, "src", "competencies.json"));
    cpSync(join(ROOT, GAME), join(root, GAME), { recursive: true });
    return root;
  }

  it("copies every valid game as a static file and lists them", () => {
    const root = fakeRoot("ok");
    expect(copyGames(root)).toEqual(["chronia-station-clock-g2"]);
    expect(readFileSync(join(root, "dist", "games", "chronia-station-clock-g2", "game.html"), "utf8")).toContain("postMessage");
    expect(JSON.parse(readFileSync(join(root, "dist", "games", "index.json"), "utf8"))).toEqual(["chronia-station-clock-g2"]);
  });

  it("refuses to ship a game that fails validation", () => {
    const root = fakeRoot("bad");
    const f = join(root, GAME, "game.html");
    writeFileSync(f, readFileSync(f, "utf8").replace("(function () {", "(function () { fetch('/x');"));
    expect(() => copyGames(root)).toThrow(/no-network/);
    expect(existsSync(join(root, "dist", "games", "chronia-station-clock-g2", "game.html"))).toBe(false);
  });

  it("does nothing when there are no games", () => {
    expect(copyGames(join(tmp, "empty"))).toEqual([]);
  });
});
