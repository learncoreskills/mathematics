import { createRng } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { rollOperon, type OpSpec } from "./operon.js";
import { WORLD_STRINGS_EN, WORLD_STRINGS_FR } from "./strings.js";
import { seedsUpTo } from "../testDepth.js";

const w = <T extends Record<string, unknown>>(s: T) => ({ world: "op", ...s }) as unknown as OpSpec;

const SPECS: OpSpec[] = [
  w({ family: "story", kind: "join" }),
  w({ family: "story", kind: "separate" }),
  w({ family: "story", kind: "choose" }),
  w({ family: "story", kind: "solve" }),
  w({ family: "story", kind: "missing" }),
  w({ family: "story", kind: "sentence" }),
  w({ family: "story", kind: "oneMore" }),
  w({ family: "story", kind: "oneLess" }),
  w({ family: "bond", kind: "pick" }),
  w({ family: "bond", kind: "type" }),
  w({ family: "bond", kind: "catch" }),
  w({ family: "bond", kind: "trio" }),
  w({ family: "bond", kind: "trioPair" }),
  w({ family: "fact", kind: "type" }),
  w({ family: "fact", kind: "pick" }),
  w({ family: "fact", kind: "missing" }),
  w({ family: "fact", kind: "related" }),
  w({ family: "fact", kind: "family" }),
  w({ family: "fact", kind: "bridge" }),
  w({ family: "fact", kind: "orderSums" }),
  w({ family: "swap", kind: "add" }),
  w({ family: "swap", kind: "mul" }),
  w({ family: "swap", kind: "same" }),
  w({ family: "swap", kind: "inverse" }),
  w({ family: "swap", kind: "check" }),
  w({ family: "mental", kind: "tens" }),
  w({ family: "mental", kind: "addTo" }),
  w({ family: "mental", kind: "jump" }),
  w({ family: "mental", kind: "jumpMid" }),
  w({ family: "column", kind: "add" }),
  w({ family: "column", kind: "sub" }),
  w({ family: "column", kind: "carry" }),
  w({ family: "column", kind: "trade" }),
  w({ family: "column", kind: "zeros" }),
  w({ family: "column", kind: "error" }),
  w({ family: "column", kind: "estimate" }),
  w({ family: "column", kind: "several" }),
  w({ family: "column", kind: "decimal" }),
  w({ family: "column", kind: "blocks" }),
  w({ family: "group", kind: "sentence" }),
  w({ family: "group", kind: "total" }),
  w({ family: "group", kind: "array" }),
  w({ family: "group", kind: "shareGroup" }),
  w({ family: "group", kind: "fair" }),
  w({ family: "group", kind: "fairNot" }),
  w({ family: "group", kind: "skip" }),
  w({ family: "table", kind: "type" }),
  w({ family: "table", kind: "gap" }),
  w({ family: "table", kind: "divide" }),
  w({ family: "table", kind: "pick" }),
  w({ family: "table", kind: "hop" }),
  w({ family: "table", kind: "zeroOne" }),
  w({ family: "table", kind: "duel" }),
  w({ family: "table", kind: "catch" }),
  w({ family: "table", kind: "skip" }),
  w({ family: "mult", kind: "tens" }),
  w({ family: "mult", kind: "calc" }),
  w({ family: "mult", kind: "partials" }),
  w({ family: "mult", kind: "partialWhy" }),
  w({ family: "mult", kind: "decimal" }),
  w({ family: "mult", kind: "decScale" }),
  w({ family: "mult", kind: "area" }),
  w({ family: "mult", kind: "money" }),
  w({ family: "divide", kind: "exact" }),
  w({ family: "divide", kind: "quot" }),
  w({ family: "divide", kind: "rem" }),
  w({ family: "divide", kind: "withRem" }),
  w({ family: "divide", kind: "action" }),
  w({ family: "divide", kind: "chunk" }),
  w({ family: "divide", kind: "decimal" }),
  w({ family: "divide", kind: "equalQuot" }),
  w({ family: "divide", kind: "fit" }),
  w({ family: "order", kind: "eval" }),
  w({ family: "order", kind: "which" }),
  w({ family: "order", kind: "mia" }),
  w({ family: "order", kind: "bracket" }),
  w({ family: "law", kind: "split" }),
  w({ family: "law", kind: "distrib" }),
  w({ family: "law", kind: "three" }),
  w({ family: "law", kind: "bestPair" }),
  w({ family: "law", kind: "times" }),
  w({ family: "law", kind: "more" }),
  w({ family: "law", kind: "index" }),
  w({ family: "law", kind: "indexSlip" }),
  w({ family: "law", kind: "binomial" }),
  w({ family: "law", kind: "matchArea" }),
  w({ family: "law", kind: "expand" }),
  w({ family: "law", kind: "method" }),
  w({ family: "order", kind: "eval", mode: "plain" }),
  w({ family: "order", kind: "which", mode: "plain" }),
  w({ family: "order", kind: "mia", mode: "plain" }),
  w({ family: "order", kind: "eval", mode: "brackets" }),
  w({ family: "order", kind: "which", mode: "brackets" }),
  w({ family: "order", kind: "mia", mode: "brackets" }),
  w({ family: "order", kind: "eval", mode: "pow" }),
  w({ family: "order", kind: "which", mode: "pow" }),
  w({ family: "order", kind: "mia", mode: "pow" }),
  w({ family: "order", kind: "eval", mode: "neg" }),
  w({ family: "order", kind: "which", mode: "neg" }),
  w({ family: "order", kind: "mia", mode: "neg" }),
  w({ family: "mult", kind: "calc", da: 3, db: 1 }),
  w({ family: "mult", kind: "calc", da: 4, db: 2 }),
  w({ family: "mult", kind: "partials", da: 2, db: 2 }),
  w({ family: "mult", kind: "partials", da: 3, db: 1 }),
  w({ family: "table", kind: "type", tables: [11, 12] }),
  w({ family: "bond", kind: "pick", total: 10 }),
  w({ family: "fact", kind: "type", cap: 5, op: "add" }),
];

const tokens = (text: string): string[] => [...text.matchAll(/§([A-Za-z0-9_.]*[A-Za-z0-9_])/g)].map((m) => m[1]!);
const strings = (value: unknown): string[] => (typeof value === "string" ? [value] : Array.isArray(value) ? value.flatMap(strings) : value !== null && typeof value === "object" ? Object.values(value).flatMap(strings) : []);

describe("Operon Isles generators", () => {
  it("speaks the same words in English and French", () => {
    expect(Object.keys(WORLD_STRINGS_EN).sort()).toEqual(Object.keys(WORLD_STRINGS_FR).sort());
  });

  for (const spec of SPECS) {
    it(`${spec.family} ${JSON.stringify({ ...spec, world: undefined, family: undefined })} rolls sound questions on every continent and tier`, () => {
      for (let lv = 0; lv <= 6; lv++) {
        for (let tier = 1; tier <= 3; tier++) {
          for (let seed = 1; seed <= seedsUpTo(60); seed++) {
            const ask = rollOperon(spec, createRng(seed * 7919 + lv * 31 + tier), { lv, tier });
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
              expect(labels.length, `${where}: too few options`).toBeGreaterThanOrEqual(2);
            }
            if (ask.rule?.kind === "all") expect(ask.rule.of.length, `${where}: nothing to catch`).toBeGreaterThan(0);
          }
        }
      }
    });
  }
});
