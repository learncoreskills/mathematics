import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { catalogueData, catalogueSyllabus, deriveSyllabus, type CatalogueData } from "../src/catalogue.js";
import { syllabus } from "../src/syllabus/index.js";
import { checkCatalogue, loadActivityInfo, loadCatalogueData, loadUnlistedIds, parseReferenceRows, validateSchema, type CheckContext } from "../scripts/checkCatalogue.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const schema = JSON.parse(readFileSync(join(ROOT, "catalogue/catalogue.schema.json"), "utf8")) as Record<string, unknown>;

const ctx: CheckContext = {
  activities: new Map([
    ["croc-compare", { tiers: [1, 2], grade: "G1", settings: { type: "object", properties: { range: { type: "integer", minimum: 1 } }, additionalProperties: false } }],
  ]),
  legacyActivityIds: new Set(["old-one"]),
  competencyIds: new Set(["math.c1"]),
  referenceRows: new Set(["G1.NUM.4"]),
};

function small(): CatalogueData {
  const subject = {
    subjectId: "mathematics",
    catalogueVersion: 1,
    levels: [{ id: "G1", ageBand: "6-7", gating: true, order: 1, intro: { en: "a", fr: "b" } }],
    topics: [
      { code: "NS", order: 1, group: "Numbers", title: { en: "Number", fr: "Nombre" }, intro: { en: "a", fr: "b" } },
      { code: "OP", order: 2, group: "Numbers", title: { en: "Ops", fr: "Ops" }, intro: { en: "a", fr: "b" } },
    ],
  };
  const skill = (id: string, order: number, entries: unknown[] = []) => ({
    id, topic: "NS", order, competencyId: "math.c1", referenceRows: ["G1.NUM.4"],
    title: { en: id, fr: id }, description: { en: "d", fr: "d" }, prerequisites: [], activities: entries,
  });
  return {
    subject,
    levels: [
      {
        level: "G1",
        skills: [
          skill("G1-NS-1", 1, [{ activity: "croc-compare", role: "primary", order: 1 }]),
          skill("G1-NS-2", 2, [{ activity: "old-one", role: "primary", order: 1 }]),
        ],
      },
    ],
  } as unknown as CatalogueData;
}

describe("catalogue derives the syllabus", () => {
  it("equals the legacy syllabus output exactly", () => {
    expect(catalogueSyllabus).toEqual(syllabus);
    expect(catalogueSyllabus.skills).toHaveLength(801);
  });

  it("loads from disk the same data the module bundles", () => {
    expect(loadCatalogueData(ROOT)).toEqual(catalogueData);
  });

  it("reordering skills changes the derived order", () => {
    const data = small();
    expect(deriveSyllabus(data).skills.map((s) => s.id)).toEqual(["G1-NS-1", "G1-NS-2"]);
    const [a, b] = data.levels[0]!.skills;
    a!.order = 2;
    b!.order = 1;
    expect(deriveSyllabus(data).skills.map((s) => s.id)).toEqual(["G1-NS-2", "G1-NS-1"]);
  });

  it("reordering entries changes link order, and planned entries carry their idea", () => {
    const data = small();
    const skill = data.levels[0]!.skills[0]!;
    skill.activities = [
      { activity: "a-planned", role: "primary", order: 2, status: "planned", idea: { en: "x", fr: "y" } },
      { activity: "croc-compare", role: "reuse", order: 1, status: "built", decision: "KEEP", regrade: "G2" },
    ];
    const links = deriveSyllabus(data).skills[0]!.activities;
    expect(links.map((l) => l.slug)).toEqual(["croc-compare", "a-planned"]);
    expect(links[1]!.idea).toEqual({ en: "x", fr: "y" });
    expect(links[0]).toMatchObject({ decision: "KEEP", regrade: "G2" });
  });
});

describe("checkCatalogue", () => {
  it("accepts a valid catalogue", () => {
    const ok = checkCatalogue(small(), schema, ctx);
    expect(ok).toMatchObject({ errors: [], warnings: [], counts: { G1: { NS: 2 } } });
  });

  it("refuses an activity that is in no level, unless it is one of the old ones kept aside", () => {
    const activities = new Map([...ctx.activities, ["lonely", { tiers: [1] }] as const]);
    expect(checkCatalogue(small(), schema, { ...ctx, activities }).errors).toEqual([expect.stringContaining("lonely")]);
    const aside = checkCatalogue(small(), schema, { ...ctx, activities, unlistedIds: new Set(["lonely", "croc-compare", "gone"]) });
    expect(aside.errors).toEqual([]);
    expect(aside.warnings).toEqual([expect.stringContaining("croc-compare is in a level"), expect.stringContaining("gone no longer exists")]);
  });

  it("names the entry for an unknown activity", () => {
    const data = small();
    data.levels[0]!.skills[0]!.activities[0]!.activity = "nope";
    expect(checkCatalogue(data, schema, ctx).errors).toContainEqual(expect.stringContaining("G1 / G1-NS-1 / entry 1 / nope"));
  });

  it("flags an unknown competency, reference row, topic and a tier outside the activity tiers", () => {
    const data = small();
    const skill = data.levels[0]!.skills[0]!;
    skill.competencyId = "math.zzz";
    skill.referenceRows = ["G9.X.1", "NEW"];
    skill.topic = "ZZ" as never;
    skill.activities[0]!.tier = 5;
    const errors = checkCatalogue(data, schema, ctx).errors.join("\n");
    expect(errors).toContain("G1 / G1-NS-1 / math.zzz: competency is not in the pool");
    expect(errors).toContain("G1 / G1-NS-1 / G9.X.1: unknown reference row");
    expect(errors).toContain("G1 / G1-NS-1 / ZZ: unknown topic");
    expect(errors).toContain("G1 / G1-NS-1 / entry 1 / croc-compare: tier 5");
  });

  it("flags invalid settings, and settings on an activity that declares none", () => {
    const data = small();
    data.levels[0]!.skills[0]!.activities[0]!.settings = { range: 0, extra: 1 };
    const errors = checkCatalogue(data, schema, ctx).errors.join("\n");
    expect(errors).toContain("settings range: 0 is below the minimum 1");
    expect(errors).toContain("settings extra: is not allowed here");
    data.levels[0]!.skills[1]!.activities[0]!.settings = { range: 1 };
    const withOld = { ...ctx, activities: new Map([...ctx.activities, ["old-one", { tiers: [1] }]]) };
    expect(checkCatalogue(data, schema, withOld).errors.join("\n")).toContain("declares none");
  });

  it("fails a missing French title, naming level, skill and field", () => {
    const data = small();
    data.levels[0]!.skills[1]!.title.fr = "";
    expect(checkCatalogue(data, schema, ctx).errors).toEqual(["G1 / G1-NS-2 / title.fr: must be a non-empty string"]);
  });

  it("fails a bad override and a missing topic title", () => {
    const data = small();
    data.levels[0]!.skills[0]!.activities[0]!.overrides = { questionCount: 99 };
    delete (data.subject.topics[0]!.title as { fr?: string }).fr;
    const errors = checkCatalogue(data, schema, ctx).errors;
    expect(errors).toContain("G1 / G1-NS-1 / entry 1 / overrides.questionCount: 99 is above the maximum 30");
    expect(errors).toContain("subject / topics[0].title.fr: is required");
  });

  it("flags duplicate topic codes, skill ids and orders, and undeclared levels", () => {
    const data = small();
    data.subject.topics[1]!.code = "NS";
    const [a, b] = data.levels[0]!.skills;
    b!.id = a!.id;
    b!.order = a!.order;
    b!.activities.push({ ...b!.activities[0]! });
    data.levels.push({ level: "G2", skills: [] });
    const errors = checkCatalogue(data, schema, ctx).errors.join("\n");
    expect(errors).toContain("duplicate topic code");
    expect(errors).toContain("duplicate skill id");
    expect(errors).toContain("duplicate order within G1 NS");
    expect(errors).toContain("duplicate entry order 1");
    expect(errors).toContain("G2: level is not declared");
  });

  it("passes the real catalogue against the real activity folders", () => {
    const skills = catalogueData.levels.flatMap((l) => l.skills);
    const real: CheckContext = {
      activities: loadActivityInfo(ROOT),
      legacyActivityIds: new Set(skills.flatMap((s) => s.activities.map((e) => e.activity))),
      competencyIds: new Set(skills.flatMap((s) => (s.competencyId ? [s.competencyId] : []))),
      referenceRows: new Set(skills.flatMap((s) => s.referenceRows)),
      unlistedIds: loadUnlistedIds(ROOT),
    };
    expect(checkCatalogue(catalogueData, schema, real).errors).toEqual([]);
  });
});

describe("validateSchema", () => {
  it("covers the supported keywords", () => {
    const s = {
      type: "object",
      required: ["a"],
      properties: {
        a: { type: "array", minItems: 1, items: { type: "string", pattern: "^x" } },
        b: { type: "boolean" },
        c: { enum: [1, 2] },
        d: { type: "number" },
      },
    };
    expect(validateSchema({ a: ["xy"], b: true, c: 1, d: 1.5 }, s)).toEqual([]);
    expect(validateSchema({ a: [], b: 1, c: 3, d: "x" }, s)).toHaveLength(4);
    expect(validateSchema({ a: [5] }, s)).toEqual(["a[0]: must be a string"]);
    expect(validateSchema({ a: ["y"] }, s)).toEqual(['a[0]: "y" does not match ^x']);
    expect(validateSchema("str", s)).toEqual(["value: must be an object"]);
    expect(validateSchema({ a: "s" }, s)).toEqual(["a: must be an array"]);
    expect(validateSchema(1.5, { type: "integer" })).toEqual(["value: must be an integer"]);
    expect(validateSchema(1, { oneOf: [{ type: "string" }] })).toEqual(["value: matches none of the allowed shapes"]);
  });
});

describe("parseReferenceRows", () => {
  it("lists live and retired reference row ids", () => {
    const { rows, retired } = parseReferenceRows("| G3.NUM.4 | x |\n| ~~G5.MON.3~~ | y |\nnot a row\n");
    expect([...rows]).toEqual(["G3.NUM.4", "G5.MON.3"]);
    expect([...retired]).toEqual(["G5.MON.3"]);
  });
});

describe("grade in the manifest (096)", () => {
  it("must be a level that lists the activity", () => {
    const at = (grade?: string) => {
      const info = { ...ctx.activities.get("croc-compare")! };
      if (grade === undefined) delete info.grade;
      else info.grade = grade;
      return checkCatalogue(small(), schema, { ...ctx, activities: new Map([["croc-compare", info]]) }).errors.filter((e) => e.startsWith("croc-compare:"));
    };
    expect(at("G1")).toEqual([]);
    expect(at("G3")).toEqual(["croc-compare: activity.json says grade G3, the catalogue lists it in G1"]);
    expect(at()).toEqual(["croc-compare: activity.json says grade nothing, the catalogue lists it in G1"]);
  });
});

describe("loadActivityInfo", () => {
  it("reads manifests, skips templates and folders without one, and tolerates a missing folder", () => {
    const root = mkdtempSync(join(tmpdir(), "lai-"));
    try {
      expect(loadActivityInfo(root).size).toBe(0);
      mkdirSync(join(root, "islands", "isle", "activities", "_starter"), { recursive: true });
      mkdirSync(join(root, "islands", "isle", "activities", "no-manifest"), { recursive: true });
      writeFileSync(join(root, "islands", "isle", "activities", "stray.txt"), "x");
      mkdirSync(join(root, "islands", "isle", "activities", "plain"), { recursive: true });
      writeFileSync(join(root, "islands", "isle", "activities", "plain", "activity.json"), JSON.stringify({ id: "plain", tiers: [1, 2] }));
      mkdirSync(join(root, "islands", "isle", "activities", "bare"), { recursive: true });
      writeFileSync(join(root, "islands", "isle", "activities", "bare", "activity.json"), JSON.stringify({ settings: { type: "object" } }));
      const info = loadActivityInfo(root);
      expect([...info.keys()].sort()).toEqual(["bare", "plain"]);
      expect(info.get("plain")).toEqual({ tiers: [1, 2] });
      expect(info.get("bare")).toEqual({ tiers: [], settings: { type: "object" } });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

