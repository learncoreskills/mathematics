import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** A world's identity (spec 094): one mood, a token theme, and a few variants of the same style. */
export interface WorldMeta {
  id: string;
  name: Record<string, string>;
  mood: string;
  mascot: string;
  props: string[];
  voice: string;
  rules: string[];
  variants: Record<string, Record<string, string>>;
}

export interface World {
  meta: WorldMeta;
  css: string;
}

export function loadWorld(worldsDir: string, id: string): World | undefined {
  const dir = join(worldsDir, id);
  if (!existsSync(join(dir, "world.json")) || !existsSync(join(dir, "theme.css"))) return undefined;
  return { meta: JSON.parse(readFileSync(join(dir, "world.json"), "utf8")) as WorldMeta, css: readFileSync(join(dir, "theme.css"), "utf8").replace(/\r\n/g, "\n").trim() };
}

/** Stable pick of a variant from the game id, so a world's games spread across its variants without a registry. */
export function pickVariant(meta: WorldMeta, gameId: string): string {
  const names = Object.keys(meta.variants).sort();
  let h = 2166136261;
  for (const c of gameId) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return names[h % names.length] as string;
}

/** The exact style element a game must carry: the world's base theme plus one variant's token overrides. */
export function themeBlock(world: World, variant: string): string {
  const tokens = world.meta.variants[variant] ?? {};
  const over = Object.entries(tokens).map(([k, v]) => `${k}:${v}`).join(";");
  return `<style id="world-theme" data-world="${world.meta.id}" data-variant="${variant}">\n${world.css}\n:root{${over}}\n</style>`;
}

const BLOCK = /<style id="world-theme"[\s\S]*?<\/style>/;

/** Puts (or replaces) the theme block in a game document, right before the game's own styles. */
export function applyTheme(html: string, block: string): string {
  if (BLOCK.test(html)) return html.replace(BLOCK, () => block);
  return html.replace(/<\/head>/i, () => `${block}\n</head>`);
}

export function currentThemeBlock(html: string): string | undefined {
  return BLOCK.exec(html)?.[0].replace(/\r\n/g, "\n");
}
