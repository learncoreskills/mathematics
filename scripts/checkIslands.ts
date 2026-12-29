/**
 * Island check (spec 096, W5 and W4): every folder of `islands/` needs a valid `island.json`, with an id, an order and
 * an address used once. `sea.json` gathers them with `subject.json` for the app, which draws the sea from it.
 * `npm run lint` checks that `sea.json` is up to date; `npm run sea` writes it.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { activityFolders, islandFolders } from "./activityDirs.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

interface Localized {
  en: string;
  fr: string;
}
export interface IslandManifest {
  id: string;
  order: number;
  name: Localized;
  emblem: string;
  colour: string;
  /** Speed is the point here: the timer is always on. */
  speed?: boolean;
  /** The creature that lives here, once met it joins the child's crew. */
  creature?: { id: string; power: string };
  /** Islands of one story: helpers have an islander, the last one is where the creature lives. */
  quest?: { group: string; islander?: string };
}
export interface Sea {
  id: string;
  name: Localized;
  islands: (Omit<IslandManifest, "order" | "creature" | "quest"> & { slug: string })[];
  creatures: { id: string; power: string; home: string }[];
  groups: { id: string; helpers: { world: string; islander: string }[]; keyWorld: string; creature: string }[];
}

const text = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";
const localized = (v: unknown): v is Localized => typeof v === "object" && v !== null && text((v as Localized).en) && text((v as Localized).fr);

function problemsOf(island: Partial<IslandManifest>): string[] {
  const out: string[] = [];
  if (!text(island.id) || !/^[a-z][a-z0-9]*$/.test(island.id)) out.push("id must be lower-case letters and digits");
  if (!Number.isInteger(island.order)) out.push("order must be an integer");
  if (!localized(island.name)) out.push("name needs en and fr");
  if (!text(island.emblem)) out.push("emblem is required");
  if (!/^#[0-9a-f]{6}$/.test(island.colour ?? "")) out.push("colour must look like #4c8df0");
  if (island.creature !== undefined && !(text(island.creature.id) && text(island.creature.power))) out.push("creature needs id and power");
  if (island.quest !== undefined && !text(island.quest.group)) out.push("quest needs a group");
  if (island.quest !== undefined && (island.quest.islander === undefined) === (island.creature === undefined)) {
    out.push("a quest island has either an islander or the creature");
  }
  return out;
}

/** Reads and checks every island; `sea` is only complete when `errors` is empty. */
export function loadSea(root = ROOT): { sea: Sea; errors: string[] } {
  const errors: string[] = [];
  const islands: (IslandManifest & { slug: string })[] = [];
  for (const slug of islandFolders(root)) {
    const file = join(root, "islands", slug, "island.json");
    if (!existsSync(file)) {
      errors.push(`islands/${slug}: missing island.json`);
      continue;
    }
    let manifest: Partial<IslandManifest>;
    try {
      manifest = JSON.parse(readFileSync(file, "utf8")) as Partial<IslandManifest>;
    } catch (error) {
      errors.push(`islands/${slug}/island.json: ${(error as Error).message}`);
      continue;
    }
    const problems = problemsOf(manifest);
    errors.push(...problems.map((p) => `islands/${slug}/island.json: ${p}`));
    if (problems.length === 0) islands.push({ ...(manifest as IslandManifest), slug });
  }
  const once = (what: string, values: { slug: string; value: string | number }[]) => {
    const seen = new Map<string | number, string>();
    for (const { slug, value } of values) {
      const first = seen.get(value);
      if (first !== undefined) errors.push(`islands/${slug}/island.json: ${what} ${value} is already used by islands/${first}`);
      else seen.set(value, slug);
    }
  };
  once("id", islands.map(({ slug, id }) => ({ slug, value: id })));
  once("order", islands.map(({ slug, order }) => ({ slug, value: order })));
  once("creature", islands.flatMap(({ slug, creature }) => (creature ? [{ slug, value: creature.id }] : [])));
  once("activity", activityFolders(root).map((dir) => ({ slug: dir.split("/")[1]!, value: dir.split("/")[3]! })));

  islands.sort((a, b) => a.order - b.order);
  const groups: Sea["groups"] = [];
  for (const id of new Set(islands.flatMap((i) => (i.quest ? [i.quest.group] : [])))) {
    const members = islands.filter((i) => i.quest?.group === id);
    const keys = members.filter((i) => i.creature !== undefined);
    const helpers = members.flatMap((i) => (i.quest?.islander === undefined ? [] : [{ world: i.id, islander: i.quest.islander }]));
    if (keys.length !== 1 || helpers.length === 0) errors.push(`quest ${id}: needs one island with a creature and at least one with an islander`);
    else groups.push({ id, helpers, keyWorld: keys[0]!.id, creature: keys[0]!.creature!.id });
  }
  const { id, name } = JSON.parse(readFileSync(join(root, "subject.json"), "utf8")) as { id: string; name: Localized };
  const sea: Sea = {
    id,
    name,
    islands: islands.map(({ id: island, slug, name: label, emblem, colour, speed }) => ({ id: island, slug, name: label, emblem, colour, ...(speed ? { speed } : {}) })),
    creatures: islands.flatMap((i) => (i.creature ? [{ ...i.creature, home: i.id }] : [])),
    groups,
  };
  return { sea, errors };
}

export function main(argv: string[] = process.argv.slice(2), root = ROOT): number {
  const { sea, errors } = loadSea(root);
  const file = join(root, "sea.json");
  const wanted = `${JSON.stringify(sea, null, 2)}\n`;
  if (errors.length === 0 && argv.includes("--write")) writeFileSync(file, wanted);
  else if (errors.length === 0 && (!existsSync(file) || readFileSync(file, "utf8").replaceAll("\r\n", "\n") !== wanted)) {
    errors.push("sea.json is out of date: run npm run sea");
  }
  for (const e of errors) console.error(e);
  console.log(errors.length === 0 ? `island check: OK (${sea.islands.length} islands)` : `island check: ${errors.length} problem(s)`);
  return errors.length === 0 ? 0 : 1;
}

/* v8 ignore start -- CLI entry */
if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main();
/* v8 ignore stop */
