// Rebuilds vendor/*.tgz from a sibling `app` checkout so the vendored contract packages can never
// be stale (see README "Dependency mechanism"). Needs `app`'s deps installed (tsc + workspace links).
// Usage: node scripts/refresh-vendor.mjs [pathToApp=../../app]
import process from "node:process";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const appRoot = resolve(process.argv[2] ?? "../../app");
const vendor = resolve("vendor");
const shell = process.platform === "win32";

for (const name of ["subject-contract", "competency-model", "plugin-engine", "mastery-engine", "activity-kit", "activity-ui"]) {
  const src = join(appRoot, "packages/core", name);
  const stage = mkdtempSync(join(tmpdir(), `vendor-${name}-`));
  const pkgDir = join(stage, "package");
  // activity-ui type-checks its tests against the app's translation table, so it builds from a src-only config.
  const project = existsSync(join(src, "tsconfig.build.json")) ? "tsconfig.build.json" : "tsconfig.json";
  execFileSync("npx", ["tsc", "-p", project, "--outDir", join(pkgDir, "dist"), "--noEmit", "false", "--declaration", "--rootDir", "."], { cwd: src, stdio: "inherit", shell });
  rmSync(join(pkgDir, "dist/tests"), { recursive: true, force: true });
  // tsc does not emit stylesheets or JSON; ship the ones the compiled code imports.
  cpSync(join(src, "src"), join(pkgDir, "dist/src"), { recursive: true, filter: (f) => statSync(f).isDirectory() || /\.(css|json)$/.test(f) });
  const p = JSON.parse(readFileSync(join(src, "package.json"), "utf-8"));
  Object.assign(p, { main: "./dist/src/index.js", types: "./dist/src/index.d.ts", files: ["dist"] });
  delete p.scripts;
  delete p.devDependencies;
  writeFileSync(join(pkgDir, "package.json"), JSON.stringify(p, null, 2));
  execFileSync("npm", ["pack", "--pack-destination", stage], { cwd: pkgDir, stdio: "inherit", shell });
  renameSync(join(stage, `learncoreskills-${name}-${p.version}.tgz`), join(stage, "out.tgz"));
  cpSync(join(stage, "out.tgz"), join(vendor, `learncoreskills-${name}-${p.version}.tgz`));
  rmSync(stage, { recursive: true, force: true });
}
