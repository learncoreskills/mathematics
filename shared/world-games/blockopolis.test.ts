import { createRng } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { rollBlockopolis, type PvSpec } from "./blockopolis.js";
import { WORLD_STRINGS_EN, WORLD_STRINGS_FR } from "./strings.js";
import { seedsUpTo } from "../testDepth.js";

type Variant = Omit<PvSpec, "world"> extends infer S ? S : never;
const w = <T extends Record<string, unknown>>(s: T) => ({ world: "pv", ...s }) as unknown as PvSpec;

const SPECS: PvSpec[] = [
  w({ family: "blocks" }), w({ family: "blocks", zeros: true }), w({ family: "build" }), w({ family: "build", tensOnly: true }), w({ family: "bundle" }), w({ family: "tradeUp" }),
  w({ family: "frame", kind: "read" }), w({ family: "frame", kind: "more" }), w({ family: "frame", kind: "hidden" }), w({ family: "teen" }),
  w({ family: "digit", ask: "value" }), w({ family: "digit", ask: "place" }), w({ family: "digit", ask: "digit" }),
  w({ family: "compose" }), w({ family: "compose", zeros: true }), w({ family: "partition", kind: "std" }), w({ family: "partition", kind: "tens" }), w({ family: "partition", kind: "ways" }),
  w({ family: "zeroPlace" }), w({ family: "swap", kind: "duel" }), w({ family: "swap", kind: "pick", zero: true }),
  w({ family: "step", units: [10] }), w({ family: "step", units: [1, 10, 100, 1000], ui: "pick" }), w({ family: "step", units: [10, 100], ui: "hop" }), w({ family: "step", units: [1, 10, 100, 1000], ui: "digit" }),
  w({ family: "round" }), w({ family: "round", to: "any" }), w({ family: "round", to: 100, kind: "sort" }), w({ family: "round", to: 10, kind: "sort" }), w({ family: "round", to: "any", kind: "look" }), w({ family: "roundDec" }),
  w({ family: "shift", ops: ["mul"], factors: [10, 100] }), w({ family: "shift", ops: ["mul", "div"], factors: [10, 100, 1000], ui: "pick", decimals: true }),
  w({ family: "shift", ops: ["div"], factors: [10, 100], ui: "undo" }), w({ family: "shift", ops: ["mul", "div"], factors: [0.1, 0.01], ui: "size" }),
  w({ family: "shift", ops: ["mul", "div"], factors: [10, 100, 1000, 0.1, 0.01], pow: true, decimals: true }),
  w({ family: "expanded", dir: "toNum" }), w({ family: "expanded", dir: "pick" }), w({ family: "expanded", dir: "type" }), w({ family: "tenTimes" }),
  w({ family: "decimal", ask: "value", upto: 2 }), w({ family: "decimal", ask: "place", upto: 3 }), w({ family: "decimal", ask: "digit", upto: 3 }), w({ family: "decimal", ask: "expanded", upto: 2 }),
  w({ family: "decLine", step: 0.1 }), w({ family: "decLine", step: 0.01 }), w({ family: "compare", kind: "dec" }), w({ family: "compare", kind: "int" }),
  w({ family: "order", kind: "dec" }), w({ family: "order", kind: "int", dir: "desc" }),
  w({ family: "powers", kind: "read" }), w({ family: "powers", kind: "write", neg: true }),
  w({ family: "sigfig", kind: "count" }), w({ family: "sigfig", kind: "catch" }), w({ family: "sigfig", kind: "round" }), w({ family: "precision" }),
  w({ family: "standard", kind: "toStd" }), w({ family: "standard", kind: "fromStd" }), w({ family: "standard", kind: "isStd" }), w({ family: "standard", kind: "compare" }), w({ family: "standard", kind: "order" }), w({ family: "standard", kind: "toStd", big: true }),
];

const tokens = (text: string): string[] => [...text.matchAll(/§([A-Za-z0-9_.]*[A-Za-z0-9_])/g)].map((m) => m[1]!);
const strings = (value: unknown): string[] => (typeof value === "string" ? [value] : Array.isArray(value) ? value.flatMap(strings) : value !== null && typeof value === "object" ? Object.values(value).flatMap(strings) : []);

describe("Blockopolis generators", () => {
  it("speaks the same words in English and French", () => {
    expect(Object.keys(WORLD_STRINGS_EN).sort()).toEqual(Object.keys(WORLD_STRINGS_FR).sort());
  });

  for (const spec of SPECS) {
    it(`${spec.family} ${JSON.stringify({ ...spec, world: undefined, family: undefined })} rolls sound questions on every continent and tier`, () => {
      for (let lv = 0; lv <= 6; lv++) {
        for (let tier = 1; tier <= 3; tier++) {
          for (let seed = 1; seed <= seedsUpTo(60); seed++) {
            const ask = rollBlockopolis(spec, createRng(seed * 7919 + lv * 31 + tier), { lv, tier });
            const where = `${spec.family} lv${lv} t${tier} seed${seed}`;
            const ids = ask.options.map((o) => o.id);
            expect(new Set(ids).size, `${where}: options not distinct ${ids}`).toBe(ids.length);
            if (ask.rule === undefined || ask.rule.kind === "all") expect(ids, `${where}: correct id missing`).toContain(ask.correctId);
            else expect(ask.correctId.length, where).toBeGreaterThan(0);
            expect(WORLD_STRINGS_EN[`q.${ask.prompt}`], `${where}: no English prompt ${ask.prompt}`).toBeDefined();
            expect(WORLD_STRINGS_FR[`q.${ask.prompt}`], `${where}: no French prompt ${ask.prompt}`).toBeDefined();
            for (const [k, v] of Object.entries(ask.vars)) if (k.startsWith("$")) expect(WORLD_STRINGS_EN[String(v)], `${where}: var ${k}=${v}`).toBeDefined();
            for (const s of [...strings(ask.payload), ...strings(ask.vars), ...ids]) {
              for (const t of tokens(s)) expect(WORLD_STRINGS_EN[t], `${where}: token ${t}`).toBeDefined();
              expect(s, where).not.toMatch(/undefined|NaN|Infinity/);
            }
            if (ask.game === "pick") {
              const labels = (ask.payload["options"] as { label: string }[]).map((o) => o.label);
              expect(new Set(labels).size, `${where}: duplicate labels ${labels}`).toBe(labels.length);
            }
          }
        }
      }
    });
  }
});
void (undefined as unknown as Variant);
