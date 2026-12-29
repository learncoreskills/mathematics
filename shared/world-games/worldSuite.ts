import { createRng } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import type { Ask, Level } from "./common.js";
import type { Oracle } from "./oracle.js";
import { WORLD_STRINGS_EN, WORLD_STRINGS_FR } from "./strings.js";
import { seedsUpTo } from "../testDepth.js";

// Shared generator checks: every spec rolls sound questions on every continent and tier, in both languages.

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

export function describeGenerators<S extends { family: string }>(
  name: string,
  roll: (spec: S, rng: ReturnType<typeof createRng>, l: Level) => Ask,
  specs: S[],
): void {
  describe(`${name} generators`, () => {
    it("speaks the same words in English and French", () => {
      expect(Object.keys(WORLD_STRINGS_EN).sort()).toEqual(Object.keys(WORLD_STRINGS_FR).sort());
    });

    for (const spec of specs) {
      it(`${spec.family} ${JSON.stringify({ ...spec, world: undefined, family: undefined })} rolls sound questions on every continent and tier`, () => {
        for (let lv = 0; lv <= 6; lv++) {
          for (let tier = 1; tier <= 3; tier++) {
            for (let seed = 1; seed <= seedsUpTo(60); seed++) {
              const ask = roll(spec, createRng(seed * 7919 + lv * 31 + tier), { lv, tier });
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
              // Every {name} in the prompt must be a variable of the question ($name is written {name}).
              const names = new Set(Object.keys(ask.vars).map((k) => k.replace(/^\$/, "")));
              for (const dict of [WORLD_STRINGS_EN, WORLD_STRINGS_FR])
                for (const m of dict[`q.${ask.prompt}`]!.matchAll(/\{([^}]*)\}/g))
                  expect(names.has(m[1]!), `${where}: prompt ${ask.prompt} uses {${m[1]}} but the question has ${[...names]}`).toBe(true);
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
              if (ask.game === "sort" || ask.game === "catch" || ask.game === "order") {
                // Answers join item ids with "," and pair them with "=", so ids must not contain either.
                const items = (ask.payload["items"] as { id: string; label: string }[]) ?? [];
                for (const item of items) expect(item.id, `${where}: item id ${item.id}`).not.toMatch(/[,=]/);
                expect(new Set(items.map((i) => i.id)).size, `${where}: duplicate item ids`).toBe(items.length);
              }
            }
          }
        }
      });
    }
  });
}

/** Specs with no oracle-covered item (count missing or 0). */
export function uncoveredSpecs<S>(specs: S[], coveredBySpec: Map<S, number>): string[] {
  return specs.filter((s) => (coveredBySpec.get(s) ?? 0) === 0).map((s) => JSON.stringify(s));
}

/**
 * 093 G4: an independent oracle must agree with the generators on at least `perLevel` seeded items per
 * continent (0 = K ... 6 = G6); it also checks that no decoy equals the right answer and that every
 * misconception tag sits on a wrong option.
 */
export function describeOracle<S extends { family: string }>(
  name: string,
  roll: (spec: S, rng: ReturnType<typeof createRng>, l: Level) => Ask,
  specs: S[],
  oracle: Oracle,
  perLevel = 1000,
): void {
  describe(`${name} oracle`, () => {
    for (let lv = 0; lv <= 6; lv++) {
      it(`agrees with the generators on ${perLevel} items at continent ${lv}`, () => {
        let covered = 0;
        const coveredBySpec = new Map<S, number>();
        for (let seed = 1; seed <= 4000 && covered < perLevel; seed++) {
          for (const spec of specs) {
            const tier = 1 + (seed % 3);
            const ask = roll(spec, createRng(seed * 104729 + lv * 7919 + tier), { lv, tier });
            const verdict = oracle(ask);
            if (!verdict.covered) continue;
            covered++;
            coveredBySpec.set(spec, (coveredBySpec.get(spec) ?? 0) + 1);
            const where = `${spec.family} ${JSON.stringify(spec)} lv${lv} t${tier} seed${seed} ${JSON.stringify(ask.payload)}`;
            expect(verdict.problem, where).toBeUndefined();
            if (verdict.expected !== undefined) {
              const key = Number(ask.correctId.replace("−", "-"));
              expect(key, `${where}: key ${ask.correctId} but oracle derived ${verdict.expected}`).toBeCloseTo(verdict.expected, 6);
              for (const o of ask.options) {
                if (o.id === ask.correctId) continue;
                expect(Number(o.id.replace("−", "-")), `${where}: decoy ${o.id} equals the right answer`).not.toBeCloseTo(verdict.expected, 6);
              }
            }
            for (const [id, tag] of Object.entries(ask.misconception ?? {})) {
              expect(id, `${where}: misconception ${tag} on the right answer`).not.toBe(ask.correctId);
              expect(ask.options.map((o) => o.id), `${where}: tagged option ${id} not offered`).toContain(id);
            }
          }
        }
        expect(covered, "oracle coverage").toBeGreaterThanOrEqual(perLevel);
        // F-2026-12-15-0102: the pooled count above must not hide a spec the oracle never covers.
        expect(uncoveredSpecs(specs, coveredBySpec), `specs the oracle never covers at continent ${lv}`).toEqual([]);
      });
    }
  });
}
