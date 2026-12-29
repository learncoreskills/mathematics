/* global process, console */
// The mechanical definition of "finished": no model can talk its way past these.
//   node scripts/finish/gate.mjs <id> <before.json>     (before.json = probe --all taken before the work)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { activityDir, catalogueIndex, changedFiles, git, node, readText, similarity, ROOT } from "./lib.mjs";

// eslint-disable-next-line no-control-regex
const tail = (text, lines = 30) => text.replace(/\u001b\[[0-9;]*m/g, "").trim().split("\n").slice(-lines).join("\n").slice(-3500);
const VITEST = "node_modules/vitest/vitest.mjs";

const SLIPS = "shared/world-games/slipCoverage.baseline.json";

/** Writes this activity's line in the slip record (bookkeeping the builder cannot compute); other lines stay. */
function recordSlips(id) {
  const old = JSON.parse(readText(SLIPS));
  node(VITEST, ["run", "shared/world-games/slipCoverage.test.ts"], { env: { ...process.env, UPDATE_SLIP_BASELINE: "1" } });
  const now = JSON.parse(readText(SLIPS))[id];
  const was = old[id];
  // never lower the bar: a lost share of named mistakes stays a failure
  if (now && (!was || now.tagged * was.wrong >= was.tagged * now.wrong)) old[id] = now;
  const lines = Object.entries(old).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
  fs.writeFileSync(path.join(ROOT, SLIPS), `{\n${lines.join(",\n")}\n}\n`);
}

/** Returns the list of failures; empty means the activity passes. */
export function gate(id, beforeFile) {
  const failures = [];
  const files = changedFiles();
  if (!files.some((f) => f.startsWith(`${activityDir(id)}/`) || f.startsWith("shared/"))) return ["nothing was changed"];

  const allowed = [`${activityDir(id)}/`, "shared/", "catalogue/"];
  const stray = files.filter((f) => !allowed.some((a) => f.startsWith(a)));
  if (stray.length) failures.push(`files outside the allowed scope (revert them): ${stray.join(", ")}`);
  if (!files.includes(`${activityDir(id)}/activity.json`) || !git("diff", "--", `${activityDir(id)}/activity.json`).out.includes('+  "version"'))
    failures.push(`bump "version" (major) in ${activityDir(id)}/activity.json`);

  const afterFile = path.join(os.tmpdir(), `finish-after-${process.pid}.json`);
  const probed = node("scripts/finish/probe.mjs", ["--all", afterFile]);
  if (!probed.ok) return [...failures, `activities no longer load:\n${tail(probed.out)}`];
  const before = JSON.parse(fs.readFileSync(beforeFile, "utf8"));
  const after = JSON.parse(fs.readFileSync(afterFile, "utf8"));
  fs.rmSync(afterFile);

  const me = after[id];
  if (!me || me.hash.startsWith("broken")) return [...failures, `${id} does not run: ${me?.hash}`];
  const changed = Object.keys(before).filter((o) => o !== id && before[o].hash !== after[o]?.hash);
  if (changed.length)
    failures.push(`your shared edit also changed ${changed.length} other activities (${changed.slice(0, 8).join(", ")}). Add a new family/kind/option instead of changing existing behaviour.`);

  const index = catalogueIndex();
  const grade = index.get(id)?.grade;
  const clones = Object.entries(after).filter(([o, p]) => {
    if (o === id) return false;
    const same = similarity(me.shapes, p.shapes);
    return index.get(o)?.grade === grade ? same >= 0.5 : same >= 1;
  });
  if (clones.length) failures.push(`not unique: asks the same kind of questions as ${clones.slice(0, 8).map(([o]) => o).join(", ")}`);

  const source = readText(`${activityDir(id)}/index.ts`);
  const world = source.includes("defineWorldGame");
  if (!world && !source.includes("defineFractopiaGame")) failures.push("must be a world mini-game (defineWorldGame), not a plain multiple-choice bank");

  recordSlips(id);
  const step = (name, result) => {
    if (!result.ok) failures.push(`${name} failed:\n${tail(result.out)}`);
  };
  step("activity tests", node(VITEST, ["run", `${activityDir(id)}/`]));
  step("conformance", node(VITEST, ["run", "tests/activities.conformance.test.ts", "-t", `(^| )${id} `]));
  if (world) step("play-through in the real scene", node(VITEST, ["run", "shared/scenes/world/playOne.test.tsx"], { env: { ...process.env, LCS_PLAY: id } }));
  if (files.some((f) => f.startsWith("shared/world-games/"))) step("shared generator tests", node(VITEST, ["run", "shared/world-games"]));
  if (files.some((f) => f.startsWith("shared/scenes/"))) step("all scene tests (shared screen code changed)", node(VITEST, ["run", "--project", "shared"]));
  step("typecheck", node("node_modules/typescript/bin/tsc", ["--noEmit"]));
  step("lint", node("node_modules/eslint/bin/eslint.js", files.filter((f) => /\.(ts|tsx|mjs)$/.test(f) && fs.existsSync(path.join(ROOT, f))).concat(`${activityDir(id)}/index.ts`)));
  step("activity boundaries", node("scripts/checkActivityBoundaries.ts", [], {}));
  step("world competencies", node("scripts/checkWorldCompetencies.ts", [], {}));
  step("catalogue", node("scripts/checkCatalogue.ts", []));
  return failures;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const failures = gate(process.argv[2], process.argv[3]);
  console.log(failures.length ? failures.join("\n\n") : "ALL PASS");
  process.exit(failures.length ? 1 : 0);
}
