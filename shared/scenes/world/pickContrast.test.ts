import { describe, expect, it } from "vitest";

import { GAME_CSS } from "../fractopia/games/GameShell.js";
import { PICK_COLORS, PICK_CSS } from "./ChoiceGames.js";

/**
 * WCAG 1.4.3: every answer label of PickGame must reach 4.5:1 against every colour of its button background
 * (all gradient stops are checked, so the label is safe wherever it lands). Reads the shipped CSS, so a restyle
 * that breaks contrast fails here.
 */

type Rgb = [number, number, number];

/** The ink colour comes from the shipped token (GameShell `.fg{--ink:var(--color-ink,#xxxxxx)}`), never hard-coded here. */
const INK = /--ink:var\(--color-ink,(#[0-9a-fA-F]{6})\)/.exec(GAME_CSS)?.[1] ?? "";
const STYLES = ["balloon", "sign", "bell", "coin", "bubble", "crystal", "tiles"];

const hex = (s: string): Rgb => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) as Rgb;
const mix = (a: Rgb, b: Rgb, pa: number): Rgb => a.map((v, i) => v * pa + b[i]! * (1 - pa)) as Rgb;

/** Splits on commas that are not inside parentheses. */
function splitTop(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of s) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((x) => x.trim());
}

/** Evaluates the colour expressions the pick CSS uses: hex, white/black, var(--b), var(--ink), color-mix(in srgb, A p%, B). */
function colour(expr: string, b: string): Rgb {
  const e = expr.trim();
  if (e.startsWith("#")) return hex(e.length === 4 ? `#${[...e.slice(1)].map((c) => c + c).join("")}` : e);
  if (e === "white") return [255, 255, 255];
  if (e === "black") return [0, 0, 0];
  if (e.startsWith("var(--b")) return hex(b);
  if (e.startsWith("var(--ink")) return hex(INK);
  if (e.startsWith("color-mix(")) {
    const [, a, c] = splitTop(e.slice("color-mix(".length, -1));
    const pa = /\s([\d.]+)%$/.exec(a!);
    const pc = /\s([\d.]+)%$/.exec(c!);
    const p = pa ? Number(pa[1]) / 100 : pc ? 1 - Number(pc[1]) / 100 : 0.5;
    return mix(colour(a!.replace(/\s[\d.]+%$/, ""), b), colour(c!.replace(/\s[\d.]+%$/, ""), b), p);
  }
  throw new Error(`unsupported colour: ${e}`);
}

const lin = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const lum = (c: Rgb) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const ratio = (a: Rgb, b: Rgb) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

/** Declarations of `.fg--w-pick .pk` merged with `.fg--w-pick .pk--<style>` (the later rule wins, as in the cascade). */
function declarations(style: string): Map<string, string> {
  const decls = new Map<string, string>();
  for (const sel of [".fg--w-pick .pk", `.fg--w-pick .pk--${style}`]) {
    const line = PICK_CSS.split("\n").find((l) => l.startsWith(`${sel}{`));
    if (line === undefined) continue;
    for (const d of splitDecls(line.slice(line.indexOf("{") + 1, line.lastIndexOf("}")))) {
      const k = d.indexOf(":");
      decls.set(d.slice(0, k).trim(), d.slice(k + 1).trim());
    }
  }
  return decls;
}

function splitDecls(body: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of body) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === ";" && depth === 0) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  if (cur.trim() !== "") out.push(cur);
  return out;
}

/** Every colour the button background shows: the single colour, or every stop of the gradient. */
function backgroundColours(bg: string, b: string): Rgb[] {
  if (!/gradient\(/.test(bg)) return [colour(bg, b)];
  const args = splitTop(bg.slice(bg.indexOf("(") + 1, bg.lastIndexOf(")")));
  return args
    .filter((a) => !/^(circle|ellipse|[\d.]+deg)/.test(a))
    .map((a) => colour(a.replace(/(\s+[\d.]+%?)+$/, ""), b));
}

describe("PickGame answer labels (WCAG 1.4.3)", () => {
  it("reads the CSS it checks", () => {
    expect(PICK_COLORS.length).toBeGreaterThan(3);
    for (const s of STYLES) {
      expect(declarations(s).has("background"), s).toBe(true);
      expect(declarations(s).has("color"), s).toBe(true);
    }
  });

  it("reads the ink token from the game shell", () => {
    expect(INK).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it("every var(--ink) in the pick CSS has a fallback (--ink is only defined on .fg and some pages)", () => {
    expect(PICK_CSS).not.toMatch(/var\(--ink\)/);
  });

  it("the locked (answered) state keeps full opacity so label contrast holds", () => {
    const line = PICK_CSS.split("\n").find((l) => l.startsWith(".fg--w-pick .pk:disabled:not(.hit){"));
    expect(line).toBeDefined();
    const m = /opacity:\s*([\d.]+)/.exec(line!);
    expect(m === null || Number(m[1]) >= 1).toBe(true);
  });

  it("the bubble border has >= 3:1 shape contrast (WCAG 1.4.11) against a white background", () => {
    const border = /solid\s+(.+)$/.exec(declarations("bubble").get("border") ?? "")?.[1];
    expect(border).toBeDefined();
    for (const b of PICK_COLORS) {
      expect(ratio(colour(border!, b), [255, 255, 255]), `border on ${b}`).toBeGreaterThanOrEqual(3);
    }
  });

  for (const style of STYLES) {
    it(`${style}: label contrast >= 4.5 on every palette colour`, () => {
      const d = declarations(style);
      for (const b of PICK_COLORS) {
        const label = colour(d.get("color")!, b);
        for (const bg of backgroundColours(d.get("background")!, b)) {
          expect(ratio(label, bg), `${style} on ${b}`).toBeGreaterThanOrEqual(4.5);
        }
      }
    });
  }
});
