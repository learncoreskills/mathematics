/**
 * Nx plugin (spec 096, D2): every `islands/<island>/island.json` is a project, and so is every
 * `islands/<island>/activities/<id>/activity.json`. The manifest is enough: no package.json or project.json, no list.
 *
 *   npx nx test island-fractions       the tests of one island
 *   npx nx test-activity <id>          the tests of one activity
 *   npm run test:islands               every island, but only those a change can reach really run
 *
 * An island is tested again when one of its files changes, or a file its activities import, followed through `shared/`.
 * So a change to the rules of one world leaves the other islands alone.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

/** What every test run depends on, whatever the island. */
const ALWAYS = ["package-lock.json", "vendor/*.tgz", "vitest.config.ts", "scripts/activityDirs.ts", "tsconfig.json", "tsconfig.base.json"];
const IMPORT = /(?:from|import)\s*\(?\s*["'](\.{1,2}\/[^"']+)["']/g;

/** Follows relative imports; `seen` is shared between islands, so that each file is read once. */
function importsOf(file, known) {
  let found = known.get(file);
  if (found !== undefined) return found;
  found = [];
  known.set(file, found);
  if (!/\.tsx?$/.test(file)) return found;
  for (const [, specifier] of readFileSync(file, "utf8").matchAll(IMPORT)) {
    const target = resolve(dirname(file), specifier);
    const base = target.replace(/\.js$/, "");
    const hit = [target, `${base}.ts`, `${base}.tsx`, join(target, "index.ts")].find((p) => /\.[a-z]+$/.test(p) && existsSync(p));
    if (hit !== undefined) found.push(hit);
  }
  return found;
}

/** Files outside `dir` that its files reach through their imports, relative to the subject. */
export function reachedFrom(dir, root, known = new Map()) {
  const seen = new Set();
  const queue = readdirSync(dir, { recursive: true, withFileTypes: true }).filter((d) => d.isFile() && /\.tsx?$/.test(d.name)).map((d) => join(d.parentPath, d.name));
  for (let file = queue.pop(); file !== undefined; file = queue.pop()) {
    if (seen.has(file)) continue;
    seen.add(file);
    queue.push(...importsOf(file, known));
  }
  return [...seen].map((f) => relative(root, f).replaceAll("\\", "/")).filter((f) => !f.startsWith(`${relative(root, dir).replaceAll("\\", "/")}/`)).sort();
}

function test(command, dir, root, known) {
  const inputs = ["{projectRoot}/**/*", ...[...ALWAYS, ...reachedFrom(join(root, dir), root, known)].map((f) => `{workspaceRoot}/${f}`)];
  return { command, options: { cwd: "{workspaceRoot}" }, cache: true, inputs, outputs: [] };
}

/** A standalone game has no test of its own: the common one plays it. */
const testOf = (id, dir) =>
  existsSync(join(dir, "game.html")) ? `npx vitest run --project root engine/gameConformance.test.ts -t ${id}` : `npx vitest run --project ${id}`;

export const name = "islands";

export const createNodes = [
  "islands/*/{island.json,activities/*/activity.json}",
  (files, _options, { workspaceRoot }) => {
    const known = new Map();
    return files
      .map((f) => f.replaceAll("\\", "/"))
      .filter((f) => !f.split("/").some((part) => part.startsWith("_")))
      .map((file) => {
        const dir = dirname(file);
        const [, island, , id] = dir.split("/");
        const project =
          id === undefined
            ? { name: `island-${island}`, tags: ["type:island"], targets: { test: test(`node scripts/nx/testIsland.mjs ${island}`, dir, workspaceRoot, known) } }
            : { name: id, tags: ["type:activity", `island:${island}`], targets: { "test-activity": test(testOf(id, join(workspaceRoot, dir)), dir, workspaceRoot, known) } };
        return [file, { projects: { [dir]: { root: dir, ...project } } }];
      });
  },
];
