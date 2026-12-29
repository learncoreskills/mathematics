import { createRng } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { rollProportia, type RpSpec } from "./proportia.js";
import { WORLD_STRINGS_EN, WORLD_STRINGS_FR } from "./strings.js";
import { seedsUpTo } from "../testDepth.js";

const w = <T extends Record<string, unknown>>(s: T) => ({ world: "rp", ...s }) as unknown as RpSpec;

const KINDS: Record<string, string[]> = {
  decimal: [
    "point",
    "pointSort",
    "value",
    "mat",
    "compare",
    "duel",
    "order",
    "line",
    "between",
    "round",
    "snap",
    "add",
  ],
  fdp: ["fracDec", "bench", "match", "machine", "order", "half", "line"],
  percent: [
    "paint",
    "squares",
    "meaning",
    "of",
    "blocks",
    "change",
    "sale",
    "whatPct",
    "whole",
    "reverse",
  ],
  multiplier: ["match", "apply", "chain", "notBack", "reverse", "error"],
  ratio: [
    "write",
    "simplify",
    "share",
    "share3",
    "scale",
    "recipe",
    "rate",
    "convert",
    "onen",
    "stronger",
    "kpair",
    "table",
    "dirInv",
    "workers",
    "trap",
    "addMult",
  ],
};
const SPECS: RpSpec[] = [
  ...Object.entries(KINDS).flatMap(([family, kinds]) => kinds.map((kind) => w({ family, kind }))),
  w({ family: "decimal", kind: "add", places: 1, ctx: "measure" }),
  w({ family: "decimal", kind: "add", places: 2, ctx: "money" }),
  w({ family: "decimal", kind: "round", ctx: "money" }),
  w({ family: "decimal", kind: "order", places: 3 }),
  w({ family: "decimal", kind: "between", places: 3 }),
  w({ family: "fdp", kind: "fracDec", den: 100 }),
  w({ family: "fdp", kind: "bench", money: true }),
  w({ family: "fdp", kind: "machine", to: "dec" }),
  w({ family: "ratio", kind: "share", ctx: "money" }),
  w({ family: "ratio", kind: "rate", ctx: "speed" }),
  w({ family: "ratio", kind: "rate", ctx: "grocery" }),
  w({ family: "ratio", kind: "convert", ctx: "chain" }),
];

const tokens = (text: string): string[] =>
  [...text.matchAll(/§([A-Za-z0-9_.]*[A-Za-z0-9_])/g)].map((m) => m[1]!);
const strings = (value: unknown): string[] =>
  typeof value === "string"
    ? [value]
    : Array.isArray(value)
      ? value.flatMap(strings)
      : value !== null && typeof value === "object"
        ? Object.values(value).flatMap(strings)
        : [];

describe("Proportia generators", () => {
  it("speaks the same words in English and French", () => {
    expect(Object.keys(WORLD_STRINGS_EN).sort()).toEqual(Object.keys(WORLD_STRINGS_FR).sort());
  });

  for (const spec of SPECS) {
    it(`${spec.family} ${JSON.stringify({ ...spec, world: undefined, family: undefined })} rolls sound questions on every continent and tier`, () => {
      for (let lv = 0; lv <= 6; lv++) {
        for (let tier = 1; tier <= 3; tier++) {
          for (let seed = 1; seed <= seedsUpTo(60); seed++) {
            const ask = rollProportia(spec, createRng(seed * 7919 + lv * 31 + tier), { lv, tier });
            const where = `${spec.family} lv${lv} t${tier} seed${seed}`;
            const ids = ask.options.map((o) => o.id);
            expect(new Set(ids).size, `${where}: options not distinct ${ids}`).toBe(ids.length);
            if (ask.rule === undefined || ask.rule.kind === "all")
              expect(ids, `${where}: correct id missing`).toContain(ask.correctId);
            else expect(ask.correctId.length, where).toBeGreaterThan(0);
            expect(
              WORLD_STRINGS_EN[`q.${ask.prompt}`],
              `${where}: no English prompt ${ask.prompt}`,
            ).toBeDefined();
            expect(
              WORLD_STRINGS_FR[`q.${ask.prompt}`],
              `${where}: no French prompt ${ask.prompt}`,
            ).toBeDefined();
            for (const [k, v] of Object.entries(ask.vars))
              if (k.startsWith("$"))
                expect(WORLD_STRINGS_EN[String(v)], `${where}: var ${k}=${v}`).toBeDefined();
            for (const s of [...strings(ask.payload), ...strings(ask.vars), ...ids]) {
              for (const t of tokens(s))
                expect(WORLD_STRINGS_EN[t], `${where}: token ${t}`).toBeDefined();
              expect(s, where).not.toMatch(/undefined|NaN|Infinity/);
            }
            if (ask.game === "pick") {
              const labels = (ask.payload["options"] as { label: string }[]).map((o) => o.label);
              expect(new Set(labels).size, `${where}: duplicate labels ${labels}`).toBe(
                labels.length,
              );
              expect(labels.length, `${where}: too few options`).toBeGreaterThanOrEqual(2);
            }
            if (ask.rule?.kind === "all")
              expect(ask.rule.of.length, `${where}: nothing to catch`).toBeGreaterThan(0);
          }
        }
      }
    });
  }
});
