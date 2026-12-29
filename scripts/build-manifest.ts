import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import type { SubjectManifest } from "@learncoreskills/subject-contract";

// Node's --experimental-strip-types (unlike Vite/Vitest) does not rewrite a ".js" specifier to
// its sibling ".ts" source, so this script (run directly via plain node) imports the real
// extension; every other in-package import stays ".js" since those are resolved by Vite/Vitest.
import { allCompetencies } from "../src/curriculum.ts";
import sea from "../sea.json" with { type: "json" };

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(__dirname, "..");

/** Reads the installed @learncoreskills/subject-contract package's own version — the
 *  contractVersion this subject was built against (contracts/subject-contract.md §1). */
async function readSubjectContractVersion(): Promise<string> {
  const pkgPath = join(
    REPO_ROOT,
    "node_modules",
    "@learncoreskills",
    "subject-contract",
    "package.json",
  );
  const raw = await readFile(pkgPath, "utf-8");
  const pkg = JSON.parse(raw) as { version: string };
  return pkg.version;
}

/** Address of the core bundle `buildBundles.ts` just wrote; nothing before the first build. */
async function coreUrl(): Promise<string | undefined> {
  const files = await readdir(join(REPO_ROOT, "dist", "bundles")).catch(() => []);
  const core = files.find((f) => /^core[-.].*js$/.test(f));
  return core === undefined ? undefined : `/subjects/${sea.id}/bundles/${core}`;
}

/** Builds this subject's manifest.json (SubjectManifest, contracts/subject-contract.md §1) and
 *  writes it into dist/, alongside the built bundle (buildBundles.ts). */
export async function buildManifest(): Promise<SubjectManifest> {
  const contractVersion = await readSubjectContractVersion();
  const core = await coreUrl();
  const manifest: SubjectManifest = {
    subjectId: "math",
    contractVersion,
    folder: sea.id,
    entryUrl: `/subjects/${sea.id}/subject-math.js`,
    ...(core !== undefined && { coreUrl: core }),
    sea,
    displayName: "Mathematics",
    competencyIds: allCompetencies.map((c) => c.id),
    builtAt: new Date().toISOString(),
  };

  const outDir = join(REPO_ROOT, "dist");
  await mkdir(outDir, { recursive: true });
  await writeFile(join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf-8");

  return manifest;
}

// Only run when executed directly (node --experimental-strip-types scripts/build-manifest.ts),
// not when imported by a test.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await buildManifest();
}
