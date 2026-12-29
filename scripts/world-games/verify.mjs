// Runs the per-activity tests, the conformance test and the scene test for the activities of one world script.
// Run from subjects/mathematics:  node scripts/world-games/verify.mjs <world>   (e.g. patternia)
/* global process, console */
import { spawnSync } from "node:child_process";
import fs from "node:fs";

import { activityDir } from "../activityDirs.ts";

const world = process.argv[2];
const src = fs.readFileSync(`scripts/world-games/${world}.mjs`, "utf8");
const ids = [...src.matchAll(/^ {2}"([a-z0-9-]+)": \[/gm)].map((m) => m[1]);
console.log(`${world}: ${ids.length} activities`);

const run = (label, args) => {
  const r = spawnSync("npx", ["vitest", "run", ...args], { shell: true, encoding: "utf8", maxBuffer: 1 << 28 });
  const out = `${r.stdout}\n${r.stderr}`;
  const lines = out.split("\n").filter((l) => /FAIL|AssertionError|TypeError|Error:|Test Files|Tests /.test(l)).slice(0, 25);
  console.log(`--- ${label}\n${lines.join("\n")}`);
};

run("per-activity tests", ids.map((id) => `${activityDir(id)}/`));
run("conformance + scene", ["tests/activities.conformance.test.ts", "shared/scenes/world", "-t", `"(${ids.join("|")})"`]);
