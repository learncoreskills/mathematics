/** Runs the tests of every activity of one island in a single Vitest run: `node scripts/nx/testIsland.mjs fractions`. */
/* global console */
import { spawnSync } from "node:child_process";
import process from "node:process";

import { islandFolders } from "../activityDirs.ts";

const island = process.argv[2] ?? "";
if (!islandFolders().includes(island)) {
  console.error(`no island "${island}". Islands: ${islandFolders().join(", ")}`);
  process.exit(1);
}
const { status } = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", `islands/${island}/`, "--maxWorkers=4"], { stdio: "inherit" });
process.exit(status ?? 1);
