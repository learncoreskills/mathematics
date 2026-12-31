import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { beforeAll, describe, expect, it } from "vitest";

import mathSubjectEntry, { type MathSubjectModule } from "../src/index.js";
import { skillsForLevel } from "../src/syllabus/index.js";

/** 070-maternelle-pk-core-activities T42: every K skill carrying a PK.* reference row (the 27 PK-core skills)
 *  links at least 3 built activities, each one a registered plugin or a standalone game. */
/** A standalone game (spec 094) has no plugin: its page is what is built. */
const islands = fileURLToPath(new URL("../islands", import.meta.url));
const isGamePage = (id: string) => readdirSync(islands).some((island) => existsSync(join(islands, island, "activities", id, "game.html")));

describe("PK-core skills have >= 3 activities", () => {
  const core = skillsForLevel("K").filter((s) => s.referenceRows.some((r) => r.startsWith("PK.")));
  let registered = new Set<string>();
  beforeAll(async () => {
    registered = new Set(((await mathSubjectEntry()) as MathSubjectModule).plugins.map((p) => p.id));
  });

  it("finds the 27 PK-core skills", () => {
    expect(core).toHaveLength(27);
  });

  it.each(core.map((s) => [s.id, s] as const))("%s", (_id, skill) => {
    const built = skill.activities.filter((a) => a.status === "built" && a.exerciseKey !== undefined);
    expect(built.length).toBeGreaterThanOrEqual(3);
    for (const a of built) expect(registered.has(a.exerciseKey!) || registered.has(a.slug) || isGamePage(a.slug)).toBe(true);
  });
});
