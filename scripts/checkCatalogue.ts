/**
 * Catalogue check (spec 072, contracts/catalogue-contract.md section Checks): `npm run catalogue:check`.
 * 1. Schema validation of every file. 2. Cross-references (activity, competency, reference row, tier,
 * settings, topic) and uniqueness rules. 3. Activities in no level, then a report of entries per level/topic.
 * Messages name `level / skill / entry n / value`.
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { activityDirs } from "./activityDirs.ts";
import type { CatalogueData, CatalogueEntry, CatalogueLevelFile, CatalogueSkill, CatalogueSubject } from "../src/catalogue.ts";

type Json = unknown;
type Schema = Record<string, Json>;

const FREE_REFERENCE_ROWS = new Set(["NEW", "USEFUL"]);
const isObject = (v: Json): v is Record<string, Json> => typeof v === "object" && v !== null && !Array.isArray(v);

function resolveRef(ref: string, root: Schema): Schema {
  let node: Json = root;
  for (const part of ref.replace(/^#\//, "").split("/")) node = (node as Record<string, Json>)[part];
  return node as Schema;
}

/** Minimal JSON Schema validator: the subset the catalogue and activity-settings schemas use. */
export function validateSchema(value: Json, schema: Schema, root: Schema = schema, path = ""): string[] {
  if (typeof schema.$ref === "string") return validateSchema(value, resolveRef(schema.$ref, root), root, path);
  const at = path === "" ? "value" : path;
  const errors: string[] = [];
  if (Array.isArray(schema.oneOf)) {
    const ok = (schema.oneOf as Schema[]).some((s) => validateSchema(value, s, root, path).length === 0);
    return ok ? [] : [`${at}: matches none of the allowed shapes`];
  }
  if (Array.isArray(schema.enum) && !schema.enum.some((v) => v === value)) {
    return [`${at}: "${String(value)}" is not one of ${(schema.enum as Json[]).join(", ")}`];
  }
  const type = schema.type;
  if (type === "string") {
    if (typeof value !== "string") return [`${at}: must be a string`];
    if (typeof schema.minLength === "number" && value.length < schema.minLength) errors.push(`${at}: must be a non-empty string`);
    if (typeof schema.pattern === "string" && !new RegExp(schema.pattern).test(value)) errors.push(`${at}: "${value}" does not match ${schema.pattern}`);
  } else if (type === "integer" || type === "number") {
    if (typeof value !== "number" || (type === "integer" && !Number.isInteger(value))) {
      return [`${at}: must be ${type === "integer" ? "an integer" : "a number"}`];
    }
    if (typeof schema.minimum === "number" && value < schema.minimum) errors.push(`${at}: ${value} is below the minimum ${schema.minimum}`);
    if (typeof schema.maximum === "number" && value > schema.maximum) errors.push(`${at}: ${value} is above the maximum ${schema.maximum}`);
  } else if (type === "boolean") {
    if (typeof value !== "boolean") return [`${at}: must be a boolean`];
  } else if (type === "array") {
    if (!Array.isArray(value)) return [`${at}: must be an array`];
    if (typeof schema.minItems === "number" && value.length < schema.minItems) errors.push(`${at}: needs at least ${schema.minItems} item(s)`);
    if (isObject(schema.items)) value.forEach((item, i) => errors.push(...validateSchema(item, schema.items as Schema, root, `${path}[${i}]`)));
  } else if (type === "object") {
    if (!isObject(value)) return [`${at}: must be an object`];
    const props = isObject(schema.properties) ? (schema.properties as Record<string, Schema>) : {};
    for (const key of (schema.required as string[] | undefined) ?? []) {
      if (!(key in value)) errors.push(`${path === "" ? "" : `${path}.`}${key}: is required`);
    }
    for (const [key, v] of Object.entries(value)) {
      const child = path === "" ? key : `${path}.${key}`;
      if (props[key]) errors.push(...validateSchema(v, props[key], root, child));
      else if (schema.additionalProperties === false) errors.push(`${child}: is not allowed here`);
    }
  }
  return errors;
}

export interface ActivityInfo {
  tiers: number[];
  /** The level its manifest names (`grade`). */
  grade?: string;
  settings?: Schema;
}
export interface CheckContext {
  /** Discovered activities by id. */
  activities: ReadonlyMap<string, ActivityInfo>;
  /** Ids still resolved against the legacy registry (not yet migrated to an activity folder). */
  legacyActivityIds: ReadonlySet<string>;
  /** Competency ids in the subject's pool. */
  competencyIds: ReadonlySet<string>;
  /** Row ids of MATH-COMPETENCY-REFERENCE.md. */
  referenceRows: ReadonlySet<string>;
  /** Older activities kept out of the catalogue on purpose (`catalogue/unlisted.json`). */
  unlistedIds?: ReadonlySet<string>;
}
export interface CheckResult {
  errors: string[];
  warnings: string[];
  counts: Record<string, Record<string, number>>;
}

/** Rewrite `skills[2].activities[0].tier` into `G1-NS-3 / entry 1 / tier`. */
function nameSchemaError(level: string, file: CatalogueLevelFile, message: string): string {
  const match = /^skills\[(\d+)\]\.?(.*)$/.exec(message);
  if (!match) return `${level} / ${message}`;
  const skill = file.skills[Number(match[1])] as { id?: string } | undefined;
  const rest = (match[2] ?? "").replace(/^activities\[(\d+)\]\.?/, (_, n: string) => `entry ${Number(n) + 1} / `);
  const label = skill?.id ?? `skill #${Number(match[1]) + 1}`;
  return `${level} / ${label} / ${rest}`;
}

function checkEntry(level: string, skill: CatalogueSkill, entry: CatalogueEntry, n: number, ctx: CheckContext, errors: string[]): void {
  const where = `${level} / ${skill.id} / entry ${n}`;
  const info = ctx.activities.get(entry.activity);
  if (!info) {
    if (entry.status !== "planned" && !ctx.legacyActivityIds.has(entry.activity)) {
      errors.push(`${where} / ${entry.activity}: unknown activity (not discovered, not in the legacy registry)`);
    }
    return;
  }
  if (entry.tier !== undefined && !info.tiers.includes(entry.tier)) {
    errors.push(`${where} / ${entry.activity}: tier ${entry.tier} is not one of the activity's tiers (${info.tiers.join(", ")})`);
  }
  if (entry.settings !== undefined) {
    if (!info.settings) errors.push(`${where} / ${entry.activity}: passes settings but the activity declares none`);
    else for (const e of validateSchema(entry.settings, info.settings)) errors.push(`${where} / ${entry.activity}: settings ${e}`);
  }
}

export function checkCatalogue(data: CatalogueData, schema: Schema, ctx: CheckContext): CheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const counts: CheckResult["counts"] = {};

  for (const e of validateSchema(data.subject, resolveRef("#/$defs/subject", schema), schema)) errors.push(`subject / ${e}`);
  const topicCodes = new Set<string>();
  for (const topic of data.subject.topics ?? []) {
    if (topicCodes.has(topic.code)) errors.push(`subject / topic ${topic.code}: duplicate topic code`);
    topicCodes.add(topic.code);
  }
  const levelIds = new Set((data.subject.levels ?? []).map((l) => l.id));
  const levelSchema = resolveRef("#/$defs/level", schema);
  const seenSkills = new Set<string>();
  const referenced = new Set<string>();
  const levelsOf = new Map<string, Set<string>>();

  for (const file of data.levels) {
    const level = String(file.level);
    for (const e of validateSchema(file, levelSchema, schema)) errors.push(nameSchemaError(level, file, e));
    if (!levelIds.has(file.level)) errors.push(`${level}: level is not declared in subject.json`);
    if (!Array.isArray(file.skills)) continue;
    const orders = new Set<string>();
    for (const skill of file.skills) {
      if (!isObject(skill) || typeof skill.id !== "string") continue;
      const sk = `${level} / ${skill.id}`;
      if (seenSkills.has(skill.id)) errors.push(`${sk}: duplicate skill id`);
      seenSkills.add(skill.id);
      if (!topicCodes.has(skill.topic)) errors.push(`${sk} / ${skill.topic}: unknown topic`);
      const orderKey = `${skill.topic}/${skill.order}`;
      if (orders.has(orderKey)) errors.push(`${sk} / order ${skill.order}: duplicate order within ${level} ${skill.topic}`);
      orders.add(orderKey);
      if (skill.competencyId !== undefined && !ctx.competencyIds.has(skill.competencyId)) {
        errors.push(`${sk} / ${skill.competencyId}: competency is not in the pool`);
      }
      for (const row of skill.referenceRows ?? []) {
        if (!FREE_REFERENCE_ROWS.has(row) && !ctx.referenceRows.has(row)) errors.push(`${sk} / ${row}: unknown reference row`);
      }
      const entryOrders = new Set<number>();
      (skill.activities ?? []).forEach((entry, i) => {
        if (!isObject(entry) || typeof entry.activity !== "string") return;
        if (entryOrders.has(entry.order)) errors.push(`${sk} / entry ${i + 1} / ${entry.activity}: duplicate entry order ${entry.order}`);
        entryOrders.add(entry.order);
        referenced.add(entry.activity);
        levelsOf.set(entry.activity, (levelsOf.get(entry.activity) ?? new Set()).add(level));
        checkEntry(level, skill, entry, i + 1, ctx, errors);
        const byTopic = (counts[level] ??= {});
        byTopic[skill.topic] = (byTopic[skill.topic] ?? 0) + 1;
      });
    }
  }
  for (const [id, { grade }] of ctx.activities) {
    const levels = [...(levelsOf.get(id) ?? [])];
    if (levels.length > 0 && (grade === undefined || !levels.includes(grade))) {
      errors.push(`${id}: activity.json says grade ${grade ?? "nothing"}, the catalogue lists it in ${levels.join(", ")}`);
    }

    if (!referenced.has(id) && !ctx.unlistedIds?.has(id)) errors.push(`unlisted activity: ${id} is in no level, so no child gets it: add it to catalogue/<level>.json`);
  }
  for (const id of ctx.unlistedIds ?? []) {
    if (referenced.has(id)) warnings.push(`catalogue/unlisted.json: ${id} is in a level now, remove it from the list`);
    else if (!ctx.activities.has(id)) warnings.push(`catalogue/unlisted.json: ${id} no longer exists, remove it from the list`);
  }
  return { errors, warnings, counts };
}

/** What the catalogue check needs of every activity manifest. */
export function loadActivityInfo(root: string): Map<string, ActivityInfo> {
  const out = new Map<string, ActivityInfo>();
  for (const [folder, dir] of activityDirs(root)) {
    const manifest = JSON.parse(readFileSync(join(root, dir, "activity.json"), "utf8")) as { id?: string; tiers?: number[]; grade?: string; settings?: Schema };
    const info: ActivityInfo = { tiers: manifest.tiers ?? [] };
    if (manifest.grade) info.grade = manifest.grade;
    if (manifest.settings) info.settings = manifest.settings;
    out.set(manifest.id ?? folder, info);
  }
  return out;
}

/** The older activities kept out of the catalogue. */
export function loadUnlistedIds(root: string): Set<string> {
  return new Set((JSON.parse(readFileSync(join(root, "catalogue/unlisted.json"), "utf8")) as { activities: string[] }).activities);
}

export function loadCatalogueData(root: string): CatalogueData {
  const dir = join(root, "catalogue");
  const read = <T>(name: string) => JSON.parse(readFileSync(join(dir, name), "utf8")) as T;
  const subject = read<CatalogueSubject>("subject.json");
  const levels = subject.levels.map((l) => read<CatalogueLevelFile>(`${l.id}.json`));
  return { subject, levels };
}

/** Row ids of the reference file: `| G3.NUM.4 |` is live, `| ~~G5.MON.3~~ |` is retired. */
export function parseReferenceRows(markdown: string): { rows: Set<string>; retired: Set<string> } {
  const rows = new Set<string>();
  const retired = new Set<string>();
  for (const line of markdown.split(/\r?\n/)) {
    const match = /^\|\s*(~~)?([A-Z0-9]+\.[A-Z]+\.\d+)(~~)?\s*\|/.exec(line);
    if (!match) continue;
    rows.add(match[2]!);
    if (match[1]) retired.add(match[2]!);
  }
  return { rows, retired };
}

/* v8 ignore start -- CLI entry point */
export async function loadCompetencyIds(root: string): Promise<Set<string>> {
  const { createServer } = await import("vite");
  const server = await createServer({ configFile: false, root, server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "error" });
  try {
    const mod = (await server.ssrLoadModule("/src/curriculum.ts")) as { allCompetencies: { id: string }[] };
    return new Set(mod.allCompetencies.map((c) => c.id));
  } finally {
    await server.close();
  }
}

export async function main(): Promise<number> {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const schema = JSON.parse(readFileSync(join(root, "catalogue/catalogue.schema.json"), "utf8")) as Schema;
  const { rows } = parseReferenceRows(readFileSync(resolve(root, "../../specs/docs/product/MATH-COMPETENCY-REFERENCE.md"), "utf8"));
  const { ACTIVITY_IDS } = await import("../src/syllabus/activityIds.ts");
  const ctx: CheckContext = {
    activities: loadActivityInfo(root),
    legacyActivityIds: new Set(Object.keys(ACTIVITY_IDS)),
    competencyIds: await loadCompetencyIds(root),
    referenceRows: rows,
    unlistedIds: loadUnlistedIds(root),
  };
  const { errors, warnings, counts } = checkCatalogue(loadCatalogueData(root), schema, ctx);
  for (const w of warnings.slice(0, 20)) console.warn(`  warning: ${w}`);
  for (const [level, topics] of Object.entries(counts)) {
    const detail = Object.entries(topics).map(([t, n]) => `${t} ${n}`).join(", ");
    console.log(`  ${level}: ${Object.values(topics).reduce((a, b) => a + b, 0)} entries (${detail})`);
  }
  for (const error of errors.slice(0, 50)) console.error(`  ${error}`);
  if (errors.length > 50) console.error(`  ... and ${errors.length - 50} more`);
  console.log(errors.length === 0 ? "catalogue check: OK" : `catalogue check: FAIL (${errors.length} problems)`);
  return errors.length === 0 ? 0 : 1;
}

/* v8 ignore stop */

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main();
