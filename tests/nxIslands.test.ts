import { join, resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";

import { activityDirs, islandFolders } from "../scripts/activityDirs.ts";
import { createNodes, reachedFrom } from "../scripts/nx/islands.mjs";

// Walks every activity; the default 5 s is too tight while the whole suite runs.
vi.setConfig({ testTimeout: 60_000 });

const ROOT = resolve(__dirname, "..");
/** Each world's own rules file. */
const RULES = ["numeria", "chronia", "mintopia", "blockopolis", "primoria", "operon", "proportia", "chancery", "zoomia", "patternia", "metrovia", "geomeria", "wayfinder", "chartlands", "puzzleton"];

describe("Nx finds the plugins by their manifests (096)", () => {
  it("makes a project of an island and of an activity, and none of a template", () => {
    const [pattern, find] = createNodes;
    expect(pattern).toContain("island.json");
    const files = ["islands/chance/island.json", "islands/chance/activities/spinner-guess/activity.json", "islands/_template/island.json", "islands/_template/activities/_starter/activity.json"];
    const projects = Object.assign({}, ...find(files, undefined, { workspaceRoot: ROOT }).map(([, found]) => found.projects)) as Record<string, { name: string; targets: object }>;
    expect(Object.values(projects).map((p) => [p.name, Object.keys(p.targets)])).toEqual([
      ["island-chance", ["test"]],
      ["spinner-guess", ["test-activity"]],
    ]);
  });
});

describe("a change to one world leaves the others alone (096, W5)", () => {
  it("lets an activity reach the rules of at most one world", () => {
    const known = new Map();
    const several = [...activityDirs()].flatMap(([id, dir]) => {
      const worlds = reachedFrom(join(ROOT, dir), ROOT, known).filter((f) => RULES.some((w) => f === `shared/world-games/${w}.ts`));
      return worlds.length > 1 ? [`${id}: ${worlds.join(", ")}`] : [];
    });
    expect(several).toEqual([]);
  });

  it("covers every island", () => {
    expect(islandFolders()).toHaveLength(16);
  });
});
