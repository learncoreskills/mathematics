import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";

import { activityDirs, gameDirs, islandFolders } from "../scripts/activityDirs.ts";
import { activityCards, cardsModule, islandActivities, islandEntry, islandModules } from "../scripts/islandBundles.ts";
import { discoveredActivities } from "../src/discover.js";

// Walks every activity; the default 5 s is too tight while the whole suite runs.
vi.setConfig({ testTimeout: 60_000 });

const ROOT = resolve(__dirname, "..");
type Hook = (this: unknown, id: string) => string | undefined;

describe("island bundles", () => {
  it("put every activity that asks questions in its island's module, and only there", () => {
    const modules = [...islandActivities(ROOT)];
    // An island made only of standalone games has no module of its own.
    const games = gameDirs(ROOT);
    const asking = [...islandFolders(ROOT)].filter((island) => [...activityDirs(ROOT)].some(([id, dir]) => dir.startsWith(`islands/${island}/`) && !games.has(id)));
    expect(modules.map(([island]) => island).sort()).toEqual(asking.sort());
    expect(modules.every(([island, dirs]) => dirs.every((dir) => dir.startsWith(`islands/${island}/`)))).toBe(true);
    expect(modules.flatMap(([, dirs]) => dirs)).not.toContain("islands/time/activities/chronia-station-clock-g2");
  });

  it("write an island as its scenes and a list of its activities", () => {
    const { resolveId, load } = islandModules(ROOT) as unknown as { resolveId: Hook; load: Hook };
    const id = resolveId.call(null, islandEntry("time"))!;
    const source = load.call(null, id)!;
    expect(source).toMatch(/registerScenes\.ts/);
    expect(source.match(/^import a\d+ from /gm)).toHaveLength(islandActivities(ROOT).get("time")!.length);
    expect(resolveId.call(null, "react")).toBeUndefined();
    expect(load.call(null, "react")).toBeUndefined();
    expect(() => load.call(null, resolveId.call(null, islandEntry("nowhere"))!)).toThrow(/no island/);
  });

  it("tell the core what every activity is, games included, without its code", () => {
    const cards = activityCards(ROOT);
    expect(cards.map((c) => c.manifest.id).sort()).toEqual(discoveredActivities.map((a) => a.id).sort());
    expect(cards.find((c) => c.manifest.id === "chronia-station-clock-g2")).toMatchObject({ island: "time", en: { label: "Station Master" }, fr: { label: "Chef de gare" } });
    const { resolveId, load } = cardsModule(ROOT, { time: "./time-1.js" }) as unknown as { resolveId: Hook; load: Hook };
    const source = load.call({}, resolveId.call(null, "virtual:activity-cards")!)!;
    expect(source).toContain('export const bundles = {"time":"./time-1.js"};');
    expect(resolveId.call(null, "react")).toBeUndefined();
    expect(load.call({}, "react")).toBeUndefined();
  });
});
