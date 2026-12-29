import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it, vi } from "vitest";

import { checkEnrichment } from "../scripts/checkEnrichment.js";
import { allCompetencies, getMathematicsAreaForCompetency } from "../src/curriculum.js";

const scriptPath = (name: string) => fileURLToPath(new URL(`../scripts/${name}`, import.meta.url));

/** Imports a script fresh with process.argv[1] pointing at it, so its "run when executed
 *  directly" guard fires in-process (where v8 coverage can see it). */
async function runAsEntry(name: string, args: string[]): Promise<void> {
  const previous = process.argv;
  process.argv = [previous[0]!, scriptPath(name), ...args];
  vi.resetModules();
  try {
    await import(/* @vite-ignore */ `../scripts/${name}`);
  } finally {
    process.argv = previous;
  }
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetModules();
});

describe("getMathematicsAreaForCompetency", () => {
  const base = allCompetencies[0]!;
  it("returns the area key for a known area", () => {
    expect(getMathematicsAreaForCompetency({ ...base, id: "math.addition.mental" })).toBe("addition");
  });
  it("returns undefined for a non-math subject or an unknown area", () => {
    expect(getMathematicsAreaForCompetency({ ...base, id: "science.addition.x" })).toBeUndefined();
    expect(getMathematicsAreaForCompetency({ ...base, id: "math.not-an-area.x" })).toBeUndefined();
  });
});

describe("checkEnrichment tolerates missing arrays", () => {
  it("reports entries whose examples / commonMistakes are absent", () => {
    const data = {
      en: { K: { "K-1": { meaning: "m" } } },
      fr: {},
    } as unknown as Parameters<typeof checkEnrichment>[0];
    const errors = checkEnrichment(data, new Set(["K-1"]), ["K"]);
    expect(errors.some((e) => e.includes("at least 2 examples"))).toBe(true);
    expect(errors.some((e) => e.includes("at least 1 common mistake"))).toBe(true);
  });
});

describe("script entry-point guards", () => {
  it("buildSubjectsIndex writes the merged index when run directly", async () => {
    const dir = await mkdtemp(join(tmpdir(), "bsi-"));
    try {
      const manifest = join(dir, "m.json");
      const out = join(dir, "out.json");
      await writeFile(manifest, JSON.stringify({ subjectId: "math", displayName: "M", competencyIds: ["a"] }));
      await runAsEntry("buildSubjectsIndex.ts", [join(dir, "none.json"), manifest, out]);
      expect(JSON.parse(await readFile(out, "utf-8")).subjects).toHaveLength(1);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("buildSubjectsIndex rejects when an operand is missing", async () => {
    for (const args of [[], ["a"], ["a", "b"]]) {
      await expect(runAsEntry("buildSubjectsIndex.ts", args)).rejects.toThrow(/usage/);
    }
  });

  it("build-manifest builds when run directly", async () => {
    await runAsEntry("build-manifest.ts", []);
    const raw = await readFile(new URL("../dist/manifest.json", import.meta.url), "utf-8");
    expect(JSON.parse(raw).subjectId).toBe("math");
  });
});
