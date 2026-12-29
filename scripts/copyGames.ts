/**
 * Spec 094: copies every standalone game's page to dist/games/<id>/game.html, where the site serves it as a static
 * file beside subject-math.js (so the pages work from any static host, with no server). Refuses a game that fails
 * the engine's static validation, so a broken game never ships.
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { validateGamePackage } from "../engine/validateGame.ts";
import { gameDirs } from "./activityDirs.ts";

export function copyGames(root: string): string[] {
  const games = gameDirs(root);
  const out = join(root, "dist", "games");
  if (games.size === 0) return [];
  const competencies = new Set((JSON.parse(readFileSync(join(root, "src", "competencies.json"), "utf8")) as { id: string }[]).map((c) => c.id));
  const copied: string[] = [];
  for (const [id, dir] of games) {
    const issues = validateGamePackage(join(root, dir), competencies);
    if (issues.length > 0) throw new Error(`game ${id} is not valid: ${issues.map((i) => `[${i.rule}] ${i.message}`).join("; ")}`);
    mkdirSync(join(out, id), { recursive: true });
    copyFileSync(join(root, dir, "game.html"), join(out, id, "game.html"));
    copied.push(id);
  }
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, "index.json"), JSON.stringify(copied.sort(), null, 2) + "\n");
  return copied;
}

/* v8 ignore start -- CLI entry point */
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const copied = copyGames(resolve(dirname(fileURLToPath(import.meta.url)), ".."));
  console.log(`copied ${copied.length} game(s) to dist/games`);
}
/* v8 ignore stop */
