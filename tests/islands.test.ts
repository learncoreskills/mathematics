import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { loadSea, main } from "../scripts/checkIslands.ts";
import { main as newIsland } from "../scripts/newIsland.ts";

let root: string;
const good = { id: "aa", order: 1, name: { en: "A", fr: "A" }, emblem: "🔢", colour: "#4c8df0" };
const island = (slug: string, manifest?: object | string) => {
  mkdirSync(join(root, "islands", slug, "activities"), { recursive: true });
  if (manifest !== undefined) writeFileSync(join(root, "islands", slug, "island.json"), typeof manifest === "string" ? manifest : JSON.stringify(manifest));
};

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "islands-"));
  writeFileSync(join(root, "subject.json"), JSON.stringify({ id: "demo", name: { en: "Demo Sea", fr: "Mer démo" } }));
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
  vi.restoreAllMocks();
});

describe("islands of this subject", () => {
  it("are all valid, and sea.json is up to date", () => {
    expect(main([])).toBe(0);
    expect(loadSea().sea.islands).toHaveLength(16);
  });
});

describe("island check", () => {
  it("gathers islands in order, with the creature and the story", () => {
    island("second", { ...good, id: "bb", order: 2, speed: true, creature: { id: "zap", power: "boost" }, quest: { group: "g" } });
    island("first", { ...good, quest: { group: "g", islander: "ana" } });
    const { sea, errors } = loadSea(root);
    expect(errors).toEqual([]);
    expect(sea.islands.map((i) => [i.id, i.slug, i.speed])).toEqual([["aa", "first", undefined], ["bb", "second", true]]);
    expect(sea.creatures).toEqual([{ id: "zap", power: "boost", home: "bb" }]);
    expect(sea.groups).toEqual([{ id: "g", helpers: [{ world: "aa", islander: "ana" }], keyWorld: "bb", creature: "zap" }]);
  });

  it("names every missing, unreadable, invalid or repeated thing", () => {
    island("empty");
    island("broken", "{");
    island("bad", { id: "Bad Id", creature: {}, quest: { islander: "ana" } });
    island("one", good);
    island("two", { ...good, quest: { group: "alone", islander: "ana" } });
    for (const slug of ["one", "two"]) mkdirSync(join(root, "islands", slug, "activities", "same"));
    const all = loadSea(root).errors.join("\n");
    for (const part of ["islands/empty: missing", "islands/broken/island.json", "id must be", "order must", "name needs", "emblem is", "colour must", "creature needs", "quest needs a group", "either an islander", "id aa is already", "order 1 is already", "activity same is already", "quest alone: needs"]) {
      expect(all, part).toContain(part);
    }
    expect(main(["--write"], root)).toBe(1);
  });

  it("fails while sea.json is missing or old, until it is written", () => {
    island("one", good);
    expect(main([], root)).toBe(1);
    expect(main(["--write"], root)).toBe(0);
    expect(main([], root)).toBe(0);
  });

  it("adds an island from the template and lists it", () => {
    cpSync(resolve(__dirname, "../islands/_template"), join(root, "islands/_template"), { recursive: true });
    expect(newIsland(["--", "logic-games", "lg"], root)).toBe(0);
    expect((JSON.parse(readFileSync(join(root, "sea.json"), "utf8")) as { islands: { id: string }[] }).islands.map((i) => i.id)).toEqual(["lg"]);
    expect(newIsland(["logic-games", "xx"], root)).toBe(1);
    expect(newIsland(["other", "lg"], root)).toBe(1);
    expect(newIsland(["Bad"], root)).toBe(1);
  });
});
