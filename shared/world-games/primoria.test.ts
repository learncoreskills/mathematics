import { createRng } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { rollPrimoria, type NtSpec } from "./primoria.js";
import { WORLD_STRINGS_EN, WORLD_STRINGS_FR } from "./strings.js";
import { seedsUpTo } from "../testDepth.js";

const w = <T extends Record<string, unknown>>(s: T) => ({ world: "nt", ...s }) as unknown as NtSpec;
const ALL = [2, 3, 4, 5, 6, 9, 10];

const SPECS: NtSpec[] = [
  w({ family: "pairs", kind: "count" }), w({ family: "pairs", kind: "left" }),
  w({ family: "parity", kind: "sort" }), w({ family: "parity", kind: "pick" }), w({ family: "parity", kind: "last" }), w({ family: "parity", kind: "product" }), w({ family: "parity", kind: "double" }), w({ family: "parity", kind: "chart" }),
  w({ family: "multiple", kind: "pick" }), w({ family: "multiple", kind: "catch" }), w({ family: "multiple", kind: "hop" }), w({ family: "multiple", kind: "next" }), w({ family: "multiple", kind: "nth" }),
  w({ family: "pattern", kind: "ends" }), w({ family: "pattern", kind: "which" }),
  w({ family: "factor", kind: "missing" }), w({ family: "factor", kind: "rect" }), w({ family: "factor", kind: "catch" }), w({ family: "factor", kind: "word" }), w({ family: "factor", kind: "sort" }), w({ family: "factor", kind: "common" }), w({ family: "factor", kind: "pairsPick" }),
  w({ family: "prime", kind: "catch" }), w({ family: "prime", kind: "sort" }), w({ family: "prime", kind: "pick" }),
  w({ family: "divis", kind: "catch", rules: [2, 5, 10] }), w({ family: "divis", kind: "sort", rules: ALL }), w({ family: "divis", kind: "pick", rules: [8, 11] }), w({ family: "divis", kind: "detect", rules: ALL }),
  w({ family: "power", kind: "calc", p: 2 }), w({ family: "power", kind: "calc", p: 3 }), w({ family: "power", kind: "calc", p: "both" }),
  w({ family: "power", kind: "spot", p: 2 }), w({ family: "power", kind: "spot", p: 3 }), w({ family: "power", kind: "spot", p: "both" }), w({ family: "power", kind: "notation" }),
  w({ family: "root", kind: "sq" }), w({ family: "root", kind: "cube" }), w({ family: "root", kind: "est" }), w({ family: "root", kind: "trial" }), w({ family: "root", kind: "factors" }),
  w({ family: "gcdlcm", kind: "hcf" }), w({ family: "gcdlcm", kind: "lcm" }), w({ family: "gcdlcm", kind: "hcf", primes: true }), w({ family: "gcdlcm", kind: "lcm", primes: true }),
  w({ family: "gcdlcm", kind: "coprime" }), w({ family: "gcdlcm", kind: "meet" }), w({ family: "gcdlcm", kind: "tiles" }), w({ family: "gcdlcm", kind: "euclid" }),
  w({ family: "primeFactor", kind: "tree" }), w({ family: "primeFactor", kind: "write" }), w({ family: "primeFactor", kind: "count" }), w({ family: "primeFactor", kind: "nFactors" }),
  w({ family: "figurate", kind: "next" }), w({ family: "figurate", kind: "handshake" }), w({ family: "figurate", kind: "which" }),
  w({ family: "remainder", kind: "rem" }), w({ family: "remainder", kind: "weekday" }), w({ family: "remainder", kind: "root" }), w({ family: "remainder", kind: "nines" }), w({ family: "remainder", kind: "lastDigit" }),
];

const tokens = (text: string): string[] => [...text.matchAll(/§([A-Za-z0-9_.]*[A-Za-z0-9_])/g)].map((m) => m[1]!);
const strings = (value: unknown): string[] => (typeof value === "string" ? [value] : Array.isArray(value) ? value.flatMap(strings) : value !== null && typeof value === "object" ? Object.values(value).flatMap(strings) : []);

describe("Primoria generators", () => {
  it("speaks the same words in English and French", () => {
    expect(Object.keys(WORLD_STRINGS_EN).sort()).toEqual(Object.keys(WORLD_STRINGS_FR).sort());
  });

  for (const spec of SPECS) {
    it(`${spec.family} ${JSON.stringify({ ...spec, world: undefined, family: undefined })} rolls sound questions on every continent and tier`, () => {
      for (let lv = 0; lv <= 6; lv++) {
        for (let tier = 1; tier <= 3; tier++) {
          for (let seed = 1; seed <= seedsUpTo(60); seed++) {
            const ask = rollPrimoria(spec, createRng(seed * 7919 + lv * 31 + tier), { lv, tier });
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
