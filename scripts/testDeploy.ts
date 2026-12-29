/**
 * The tests that gate a deploy: core behaviour plus the activities changed since `base`. When shared code changed,
 * one activity per type (per shared game library, and one standalone game) is added; the whole suite then runs after
 * the deploy (.github/workflows/full.yml).
 *   node --experimental-strip-types scripts/testDeploy.ts <base-ref> [--list]
 */
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { gameDirs, questionActivityDirs } from "./activityDirs.ts";
import { classifyChanged, gitChangedPaths } from "./changedActivities.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const base = process.argv[2] ?? "HEAD~1";
const listOnly = process.argv.includes("--list");

// CI compares commits only: it rebuilds vendor/ before testing, which is not a change to the source
const paths = process.env.CI
  ? execFileSync("git", ["diff", "--name-only", "--relative", base, "HEAD"], { cwd: ROOT, encoding: "utf8" }).split(/\r?\n/).filter(Boolean)
  : gitChangedPaths(base);
const changed = paths.map((p) => p.replaceAll("\\", "/"));
const questions = questionActivityDirs(ROOT);
const games = gameDirs(ROOT);
const sharedChanged = changed.filter((p) => /^(shared|engine|src|vendor)\/|^package(-lock)?\.json$|^vitest\.config\.ts$/.test(p));

/** One question activity for each shared game library in use, and one standalone game. */
function samples(): string[] {
  const byType = new Map<string, string>();
  for (const [id, dir] of [...questions].sort(([a], [b]) => a.localeCompare(b))) {
    const entry = join(ROOT, dir, "index.ts");
    if (!existsSync(entry)) continue;
    const type = /shared\/((?:world|fractopia)-games\/[\w-]+)/.exec(readFileSync(entry, "utf8"))?.[1] ?? "own";
    if (!byType.has(type)) byType.set(type, id);
  }
  const game = [...games.keys()].sort()[0];
  return [...byType.values(), ...(game ? [game] : [])];
}

const ids = [...new Set([...classifyChanged(changed).activities, ...(sharedChanged.length ? samples() : [])])];
const questionIds = ids.filter((id) => questions.has(id));
const gameIds = ids.filter((id) => games.has(id));
// a changed shared file also runs the test that sits beside it
const beside = sharedChanged
  .map((p) => p.replace(/(\.test)?\.tsx?$/, ""))
  .flatMap((stem) => [`${stem}.test.ts`, `${stem}.test.tsx`])
  .filter((p, i, all) => all.indexOf(p) === i && existsSync(join(ROOT, p)));

console.log(`base ${base}: ${changed.length} files changed, ${questionIds.length} question activities, ${gameIds.length} games, shared changed: ${sharedChanged.length > 0}`);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `shared=${sharedChanged.length > 0}\n`);

const runs: string[][] = [["--project", "root", "tests", "--exclude", "tests/activities.conformance.test.ts"]];
for (let i = 0; i < questionIds.length; i += 100) runs.push(questionIds.slice(i, i + 100).flatMap((id) => ["--project", id]));
if (gameIds.length) runs.push(["--project", "root", "engine/gameConformance.test.ts", "-t", `game (${gameIds.join("|")}) `]);
const rootBeside = beside.filter((p) => p.endsWith(".test.ts") && !p.startsWith("tests/"));
const sharedBeside = beside.filter((p) => p.startsWith("shared/") && p.endsWith(".test.tsx"));
if (rootBeside.length) runs.push(["--project", "root", ...rootBeside]);
if (sharedBeside.length) runs.push(["--project", "shared", ...sharedBeside]);

if (listOnly) {
  console.log(runs.map((r) => r.join(" ").slice(0, 300)).join("\n"));
  process.exit(0);
}
execFileSync(process.execPath, ["--experimental-strip-types", "scripts/checkActivityBoundaries.ts"], { cwd: ROOT, stdio: "inherit" });
for (const args of runs) {
  const r = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", "--passWithNoTests", ...args], { cwd: ROOT, stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status ?? 1);
}
