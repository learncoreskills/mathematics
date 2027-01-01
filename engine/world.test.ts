import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { applyTheme, currentThemeBlock, loadWorld, pickVariant, themeBlock } from "./world.ts";

const WORLDS = join(import.meta.dirname, "..", "worlds");
const ids = ["chronia", "numeria"];
const tokens = (css: string) => Array.from(new Set(css.match(/--[a-z-]+(?=:)/g) ?? [])).sort();

describe("worlds", () => {
  it("returns undefined for an unknown world", () => {
    expect(loadWorld(WORLDS, "atlantis")).toBeUndefined();
  });

  it.each(ids)("%s has one mood, a mascot, a voice and at least three variants", (id) => {
    const w = loadWorld(WORLDS, id)!;
    expect(w.meta.id).toBe(id);
    expect(w.meta.mood.length).toBeGreaterThan(20);
    expect(w.meta.mascot).not.toBe("");
    expect(w.meta.voice.length).toBeGreaterThan(10);
    expect(Object.keys(w.meta.variants).length).toBeGreaterThanOrEqual(3);
  });

  it("numeria declares every chronia token", () => {
    const [chronia, numeria] = ids.map((id) => tokens(loadWorld(WORLDS, id)!.css));
    expect(numeria).toEqual(expect.arrayContaining(chronia!));
  });

  it.each(ids)("%s variants only override tokens the theme declares, and each one differs", (id) => {
    const w = loadWorld(WORLDS, id)!;
    const declared = new Set(tokens(w.css));
    const seen = new Set<string>();
    for (const [name, over] of Object.entries(w.meta.variants)) {
      for (const k of Object.keys(over)) expect(declared.has(k), `${id}/${name}: ${k}`).toBe(true);
      seen.add(JSON.stringify(over));
    }
    expect(seen.size).toBe(Object.keys(w.meta.variants).length);
  });

  it("two worlds look different: their own tokens differ", () => {
    const [a, b] = ids.map((id) => loadWorld(WORLDS, id)!.css);
    expect(a).not.toBe(b);
  });

  it("pickVariant is stable, valid, and spreads a world's games across its variants", () => {
    const meta = loadWorld(WORLDS, "chronia")!.meta;
    expect(pickVariant(meta, "some-game")).toBe(pickVariant(meta, "some-game"));
    const picked = new Set(Array.from({ length: 40 }, (_, i) => pickVariant(meta, `game-${i}`)));
    expect(picked.size).toBe(Object.keys(meta.variants).length);
    for (const v of picked) expect(meta.variants).toHaveProperty(v);
  });

  it("applyTheme inserts the block once and replaces it on a second run", () => {
    const w = loadWorld(WORLDS, "chronia")!;
    const html = "<html><head><title>x</title></head><body></body></html>";
    const once = applyTheme(html, themeBlock(w, "dusk"));
    expect(currentThemeBlock(once)).toBe(themeBlock(w, "dusk"));
    const twice = applyTheme(once, themeBlock(w, "morning"));
    expect(twice.match(/id="world-theme"/g)).toHaveLength(1);
    expect(currentThemeBlock(twice)).toContain('data-variant="morning"');
  });

  it("the theme block compares equal whether the checkout has LF or CRLF line endings", () => {
    const w = loadWorld(WORLDS, "chronia")!;
    const block = themeBlock(w, "dusk");
    const lf = applyTheme("<html><head></head><body></body></html>", block);
    const crlf = lf.replace(/\n/g, "\r\n");
    expect(currentThemeBlock(crlf)).toBe(block);
    const crlfWorld = { ...w, css: w.css.replace(/\n/g, "\r\n") };
    expect(themeBlock(crlfWorld, "dusk").replace(/\r\n/g, "\n")).toBe(block);
  });

  it("a variant block carries its overrides after the base theme", () => {
    const w = loadWorld(WORLDS, "chronia")!;
    const block = themeBlock(w, "dusk");
    expect(block.indexOf("--bg-top:#cfe8ff")).toBeLessThan(block.indexOf("--bg-top:#f6c9a8"));
  });
});
