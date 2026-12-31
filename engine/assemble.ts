import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

import { applyTheme, loadWorld, pickVariant, themeBlock } from "./world.ts";

const SHELL = /(<script id="world-shell">)[\s\S]*?(<\/script>)/;

/**
 * Makes game.html carry exactly what the engine owns: the world's theme block (with this game's variant) and the
 * strings from strings.en/fr.json. The author writes everything else. Returns the variant; throws with the reason.
 */
export function assembleGame(dir: string, worldsDir: string = join(import.meta.dirname, "..", "worlds")): { world: string; variant: string } {
  const manifestPath = join(dir, "activity.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as { game?: { world?: unknown; variant?: unknown } };
  const world = loadWorld(worldsDir, String(manifest.game?.world));
  if (!world) throw new Error(`unknown world "${String(manifest.game?.world)}"`);
  const variant = typeof manifest.game?.variant === "string" ? manifest.game.variant : pickVariant(world.meta, basename(dir));
  if (!(variant in world.meta.variants)) {
    throw new Error(`world ${world.meta.id} has no variant "${variant}" (has: ${Object.keys(world.meta.variants).join(", ")})`);
  }
  if (manifest.game?.variant !== variant) {
    writeFileSync(manifestPath, JSON.stringify({ ...manifest, game: { ...manifest.game, variant } }, null, 2) + "\n");
  }
  const strings = (lang: string) => JSON.parse(readFileSync(join(dir, `strings.${lang}.json`), "utf8")) as unknown;
  const json = JSON.stringify({ en: strings("en"), fr: strings("fr") }).replace(/</g, "\\u003c");
  const themed = applyTheme(readFileSync(join(dir, "game.html"), "utf8"), themeBlock(world, variant));
  // A world may also own a shared frame (shell.js), copied into the pages that ask for it.
  const shellFile = join(worldsDir, world.meta.id, "shell.js");
  const html = existsSync(shellFile) ? themed.replace(SHELL, (_m, a: string, b: string) => `${a}\n${readFileSync(shellFile, "utf8").replace(/\r\n/g, "\n").trim()}\n${b}`) : themed;
  writeFileSync(join(dir, "game.html"), html.replace(/(<script type="application\/json" id="strings">)[\s\S]*?(<\/script>)/, (_m, a: string, b: string) => `${a}${json}${b}`));
  return { world: world.meta.id, variant };
}
