// Translation completeness (spec 093 T010, gate G3): EN is the source of truth, FR gaps are listed per activity
// (at any folder depth) and for the shared world-game table (`activity` = "world-games").
// Usage: node --experimental-strip-types scripts/checkTranslations.ts [--activity <id>] [--json]
// Exit 1 when EN is incomplete (empty/missing-vs-FR) or FR has gaps; JSON on stdout with --json.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type Strings = Record<string, unknown>;
export interface Issue { activity: string; key: string; kind: "missing-fr" | "extra-fr" | "empty-en" | "empty-fr" | "placeholder-mismatch" }

export function flatten(obj: unknown, prefix = ""): Map<string, string> {
  const out = new Map<string, string>();
  if (typeof obj === "string") out.set(prefix, obj);
  else if (Array.isArray(obj)) obj.forEach((v, i) => flatten(v, `${prefix}[${i}]`).forEach((s, k) => out.set(k, s)));
  else if (obj && typeof obj === "object") for (const [k, v] of Object.entries(obj)) flatten(v, prefix ? `${prefix}.${k}` : k).forEach((s, kk) => out.set(kk, s));
  return out;
}

// A set: French may repeat or drop a repeated variable ("de {s} en {s}"), which is not a defect.
const tokens = (s: string) => [...new Set([...s.matchAll(/\{[^}]+\}|§[\w.-]+/g)].map((m) => m[0]))].sort().join("|");

export function compareStrings(activity: string, en: Strings, fr: Strings): Issue[] {
  const e = flatten(en), f = flatten(fr), issues: Issue[] = [];
  for (const [key, text] of e) {
    if (!text.trim()) issues.push({ activity, key, kind: "empty-en" });
    if (!f.has(key)) issues.push({ activity, key, kind: "missing-fr" });
    else if (!f.get(key)!.trim()) issues.push({ activity, key, kind: "empty-fr" });
    else if (tokens(text) !== tokens(f.get(key)!)) issues.push({ activity, key, kind: "placeholder-mismatch" });
  }
  for (const key of f.keys()) if (!e.has(key)) issues.push({ activity, key, kind: "extra-fr" });
  return issues;
}

/** English incomplete = the blocking class; everything else is an FR gap the loop may fill. */
export const isEnglishBlocker = (i: Issue) => i.kind === "empty-en" || i.kind === "extra-fr";

/** Every folder under `root` holding a strings.en.json, as `/`-separated paths relative to it. */
export function stringDirs(root: string, rel = ""): string[] {
  const out: string[] = [];
  for (const e of readdirSync(join(root, rel), { withFileTypes: true })) {
    const path = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory() && e.name !== "node_modules") out.push(...stringDirs(root, path));
    else if (e.name === "strings.en.json") out.push(rel);
  }
  return out;
}

export function activityIssues(root: string, only?: string): Issue[] {
  const read = (p: string): Strings => (existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as Strings) : {});
  return stringDirs(root)
    .map((dir) => ({ dir, id: dir.slice(dir.lastIndexOf("/") + 1) }))
    .filter(({ id }) => only === undefined || id === only)
    .flatMap(({ dir, id }) => compareStrings(id, read(join(root, dir, "strings.en.json")), read(join(root, dir, "strings.fr.json"))));
}

/* v8 ignore start */
if (import.meta.main) {
  const { registerHooks } = await import("node:module");
  const args = process.argv.slice(2);
  const only = args.includes("--activity") ? args[args.indexOf("--activity") + 1] : undefined;
  const dir = new URL("../islands/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
  const issues: Issue[] = activityIssues(dir, only);
  if (only === undefined) {
    // The string tables import each other as ".js" (bundler style); plain node only has the ".ts" files.
    registerHooks({
      resolve: (specifier, context, next) =>
        next(specifier.startsWith("./strings-") && context.parentURL?.includes("/world-games/") ? specifier.replace(/\.js$/, ".ts") : specifier, context),
    });
    const world = (await import(new URL("../shared/world-games/strings.ts", import.meta.url).href)) as { WORLD_STRINGS_EN: Strings; WORLD_STRINGS_FR: Strings };
    issues.push(...compareStrings("world-games", world.WORLD_STRINGS_EN, world.WORLD_STRINGS_FR));
  }
  if (args.includes("--json")) console.log(JSON.stringify({ gaps: issues.length, issues }, null, 2));
  else console.log(`translations: ${issues.length} issue(s)`);
  process.exit(issues.length ? 1 : 0);
}
/* v8 ignore stop */
