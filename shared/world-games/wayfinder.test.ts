import { createRng } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { COPY_SYMBOLS, rollWayfinder, type PosSpec } from "./wayfinder.js";
import { describeGenerators } from "./worldSuite.js";

const KINDS: Record<string, string[]> = {
  place: ["where", "move"],
  copy: ["layout"],
  turn: ["lr", "steps", "face", "name", "clock", "cwSort", "compass", "eight"],
  route: ["follow", "write", "shortest", "gridRef", "planFind"],
  coord: ["read", "across", "complete", "quadrant", "blocks", "polygon"],
  transform: ["translate", "describe", "reflect", "reflectAxis", "mirrorLine", "rotate"],
  scale: ["map", "ratio", "room", "enlarge", "shrink", "similar", "factor", "area"],
};
const SPECS = Object.entries(KINDS).flatMap(([family, kinds]) => kinds.map((kind) => ({ world: "pos", family, kind }) as unknown as PosSpec));

describeGenerators("Wayfinder", rollWayfinder, SPECS);

describe("Wayfinder copy-the-layout pictures differ by base shape (F-2026-12-17-0003)", () => {
  const SHAPE_OF: Record<string, string> = { "🔴": "circle", "🔷": "diamond", "🌸": "flower", "🔺": "triangle", "⬛": "square", "⭐": "star" };

  it("only offers pictures with a known, distinct base shape, never a hue-only pair", () => {
    const shapes = COPY_SYMBOLS.map((e) => SHAPE_OF[e]);
    expect(shapes.every((s) => s !== undefined), `unknown shape in ${COPY_SYMBOLS.join("")}`).toBe(true);
    expect(new Set(shapes).size, "a base shape repeats").toBe(COPY_SYMBOLS.length);
  });

  it("draws every shown and offered picture from that set", () => {
    const spec = { world: "pos", family: "copy", kind: "layout" } as unknown as PosSpec;
    for (let tier = 1; tier <= 3; tier++) {
      for (let seed = 1; seed <= 100; seed++) {
        const ask = rollWayfinder(spec, createRng(seed * 211 + tier), { lv: 1, tier });
        const shown = (ask.payload.picture as { items: string[] }).items;
        for (const e of [...shown, ...ask.options.flatMap((o) => Array.from(o.id))]) expect(COPY_SYMBOLS, e).toContain(e);
      }
    }
  });
});
