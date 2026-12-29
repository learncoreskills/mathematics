import { existsSync, readFileSync, statSync } from "node:fs";
import { basename, join } from "node:path";

import { validateManifest } from "@learncoreskills/activity-kit";

import { currentThemeBlock, loadWorld, themeBlock } from "./world.ts";

/** One reason a game package is not acceptable. `rule` is stable so the author agent and tests can match on it. */
export interface GameIssue {
  rule: string;
  message: string;
}

const MAX_BYTES = 300 * 1024;
const REQUIRED_FILES = ["activity.json", "game.html", "strings.en.json", "strings.fr.json"];
const WORLDS = join(import.meta.dirname, "..", "worlds");

/** Forbidden constructs in game.html: no network, no storage, no code loading, no nondeterministic question logic. */
const FORBIDDEN: { rule: string; re: RegExp; why: string }[] = [
  { rule: "no-network", re: /\b(fetch|XMLHttpRequest|WebSocket|EventSource|RTCPeerConnection)\b|sendBeacon/, why: "network access" },
  { rule: "no-external-url", re: /(?:https?:)?\/\/(?!www\.w3\.org\/2000\/svg)[a-z0-9-]+\.[a-z]{2,}/i, why: "external URL" },
  { rule: "no-external-load", re: /<script[^>]*\ssrc=|<link\b|<iframe|<object|<embed|@import|url\(\s*(?!["']?data:)/i, why: "external resource or nested frame" },
  { rule: "no-dynamic-code", re: /\beval\s*\(|new\s+Function\b|import\s*\(|^\s*import\s+/m, why: "dynamic code or module import" },
  { rule: "no-storage", re: /\b(localStorage|sessionStorage|indexedDB|caches)\b|document\.cookie/, why: "storage" },
  { rule: "no-escape", re: /window\.open|window\.top|(?<![\w.])top\.|parent\.document|parent\.location|location\.(href|assign|replace)/, why: "navigating or reaching outside the frame" },
  { rule: "deterministic", re: /Math\.random|Date\.now|new\s+Date\b|crypto\.getRandomValues/, why: "nondeterministic source (use the seeded generator)" },
];

function readJson(file: string): { value?: unknown; error?: string } {
  try {
    return { value: JSON.parse(readFileSync(file, "utf8")) };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

const placeholders = (s: string): string => (s.match(/\{\w+\}/g) ?? []).sort().join(",");

/** Static checks (spec 094 phase 1). Pure, no AI, no browser: returns every problem found. */
export function validateGamePackage(
  dir: string,
  competencyIds: ReadonlySet<string>,
  worldsDir: string = WORLDS,
): GameIssue[] {
  const issues: GameIssue[] = [];
  const add = (rule: string, message: string) => issues.push({ rule, message });

  const missing = REQUIRED_FILES.filter((f) => !existsSync(join(dir, f)));
  for (const f of missing) add("files", `missing ${f}`);
  if (missing.length > 0) return issues;

  const html = readFileSync(join(dir, "game.html"), "utf8");
  if (statSync(join(dir, "game.html")).size > MAX_BYTES) add("size", `game.html is larger than ${MAX_BYTES / 1024} KB`);

  // The embedded strings block is stripped first so child-visible text (URLs in a sentence) cannot trip code rules.
  const code = html.replace(/<script type="application\/json" id="strings">[\s\S]*?<\/script>/, "");
  for (const { rule, re, why } of FORBIDDEN) {
    const m = re.exec(code);
    if (m) add(rule, `game.html uses ${why}: "${m[0].trim().slice(0, 40)}"`);
  }
  if (!/postMessage/.test(code)) add("protocol", "game.html never calls postMessage");
  for (const t of ["hello", "ready", "item", "result"]) if (!new RegExp(`type:\\s*"${t}"`).test(code)) add("protocol", `game.html never sends a "${t}" message`);
  if (!/<html[^>]*\slang=/.test(html)) add("a11y", "<html> has no lang attribute");
  if (!/name="viewport"/.test(html)) add("a11y", "missing viewport meta");
  if (!/prefers-reduced-motion|reducedMotion/.test(code)) add("a11y", "game never reads reduced motion");

  const manifest = readJson(join(dir, "activity.json"));
  if (manifest.error) add("manifest", `activity.json is not valid JSON: ${manifest.error}`);
  else {
    const m = manifest.value as Record<string, unknown>;
    if (m.id !== basename(dir)) add("manifest", `manifest id "${String(m.id)}" must equal the folder name "${basename(dir)}"`);
    for (const problem of validateManifest(m)) add("manifest", problem);
    if (m.format !== "game") add("manifest", `format must be "game", not ${JSON.stringify(m.format)}`);
    const ids = Array.isArray(m.competencyIds) ? (m.competencyIds as unknown[]) : [];
    for (const id of ids) if (typeof id !== "string" || !competencyIds.has(id)) add("competency", `unknown competencyId ${JSON.stringify(id)}`);
  }

  const mw = manifest.error ? undefined : ((manifest.value as { game?: Record<string, unknown> }).game ?? {});
  const world = typeof mw?.world === "string" ? loadWorld(worldsDir, mw.world) : undefined;
  if (mw && !world) add("world", `unknown world ${JSON.stringify(mw.world)}`);
  if (mw && world) {
    const variant = typeof mw.variant === "string" ? mw.variant : "";
    if (!(variant in world.meta.variants)) add("world", `variant ${JSON.stringify(mw.variant)} is not one of: ${Object.keys(world.meta.variants).join(", ")}`);
    else if (currentThemeBlock(html) !== themeBlock(world, variant)) add("world", "game.html does not carry the exact world theme block (run npm run game:assemble)");
    const own = (/<style>([\s\S]*?)<\/style>/.exec(html)?.[1] ?? "") + code.replace(/<style[\s\S]*?<\/style>/g, "");
    const lit = /(?<![&\w])#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla)\(/.exec(own);
    if (lit) add("world-style", `colour literal "${lit[0]}" outside the world theme (use var(--...) tokens)`);
    if (!/var\(--/.test(own)) add("world-style", "the game never uses the world's tokens (var(--...))");
  }

  const en = readJson(join(dir, "strings.en.json"));
  const fr = readJson(join(dir, "strings.fr.json"));
  if (en.error || fr.error) add("i18n", `strings file is not valid JSON: ${en.error ?? fr.error}`);
  else {
    const e = en.value as Record<string, string>;
    const f = fr.value as Record<string, string>;
    if (!("label" in e)) add("i18n", 'the title of the game is missing: strings.en/fr.json need a "label"');
    for (const k of Object.keys(e)) if (!(k in f)) add("i18n", `key "${k}" is missing in strings.fr.json`);
    for (const k of Object.keys(f)) if (!(k in e)) add("i18n", `key "${k}" is missing in strings.en.json`);
    for (const k of Object.keys(e)) if (k in f && placeholders(e[k] ?? "") !== placeholders(f[k] ?? "")) add("i18n", `placeholders differ between en and fr for "${k}"`);
    for (const k of Object.keys(f)) if ((f[k] ?? "").trim() === "") add("i18n", `empty French string "${k}"`);
    const embedded = /<script type="application\/json" id="strings">([\s\S]*?)<\/script>/.exec(html);
    if (!embedded) add("i18n", "game.html has no embedded strings block (run npm run game:assemble)");
    else {
      try {
        const got = JSON.parse(embedded[1] ?? "") as { en?: unknown; fr?: unknown };
        if (JSON.stringify(got.en) !== JSON.stringify(e) || JSON.stringify(got.fr) !== JSON.stringify(f)) add("i18n", "embedded strings differ from strings.en/fr.json (run npm run game:assemble)");
      } catch {
        add("i18n", "embedded strings block is not valid JSON");
      }
    }
  }
  return issues;
}
