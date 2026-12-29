import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { activityFolders } from "./activityDirs.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
/** The shared folders an activity may import: the mini-game libraries (generators, skins, strings). */
const SHARED_GAMES = [join(ROOT, "shared", "fractopia-games"), join(ROOT, "shared", "world-games")];
const ALLOWED_PACKAGES = new Set(["@learncoreskills/activity-kit", "@learncoreskills/plugin-engine"]);
const TEST_PACKAGES = new Set(["vitest"]);
const IMPORT = /(?:(?<![\w-])from\s*|(?<![\w-])import\s*\(?\s*|\brequire\s*\(\s*)["']([^"']+)["']/g;

export interface BoundaryViolation {
  file: string;
  specifier: string;
  reason: string;
}

function* walk(dir: string): Generator<string> {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) yield* walk(full);
    else if (/\.(ts|tsx)$/.test(name)) yield full;
  }
}

/** Checks the imports of every file in one activity folder. */
export function checkFolder(folder: string): BoundaryViolation[] {
  const out: BoundaryViolation[] = [];
  for (const file of walk(folder)) {
    const isTest = /\.test\.tsx?$/.test(file);
    const source = readFileSync(file, "utf-8");
    for (const match of source.matchAll(IMPORT)) {
      const specifier = match[1]!;
      if (specifier.startsWith(".")) {
        const target = resolve(dirname(file), specifier);
        const inside = target === folder || target.startsWith(folder + sep) || SHARED_GAMES.some((g) => target === g || target.startsWith(g + sep));
        if (!inside) {
          out.push({ file, specifier, reason: "relative import leaves the activity folder" });
        }
      } else if (!ALLOWED_PACKAGES.has(specifier) && !(isTest && TEST_PACKAGES.has(specifier))) {
        out.push({ file, specifier, reason: "package is not allowed in an activity" });
      }
    }
  }
  return out;
}

/** Checks every activity of every island, each on its own: an activity may not reach into another one. */
export function checkBoundaries(root = ROOT, only?: string): BoundaryViolation[] {
  return activityFolders(root)
    .filter((dir) => only === undefined || dir.endsWith(`/${only}`))
    .flatMap((dir) => checkFolder(join(root, dir)));
}

export function main(argv: string[] = process.argv.slice(2), root = ROOT): number {
  const violations = checkBoundaries(root, argv[0]);
  for (const v of violations) {
    console.error(`${relative(ROOT, v.file)}: "${v.specifier}" - ${v.reason}`);
  }
  console.log(violations.length === 0 ? "activity boundaries: OK" : `activity boundaries: FAIL (${violations.length})`);
  return violations.length === 0 ? 0 : 1;
}

/* v8 ignore next */
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main());
