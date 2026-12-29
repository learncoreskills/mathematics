import { describe, expect, it } from "vitest";

import { headlessSlice, SLICE_WORLDS } from "./headless.js";
import { LANDS } from "./skins.js";
import { seedsUpTo } from "../testDepth.js";

describe("headless slices (093 T014)", () => {
  it("builds a slice for every grade of every registered world", () => {
    for (const world of Object.keys(SLICE_WORLDS)) {
      for (const land of LANDS) {
        const slice = headlessSlice(`${world}:${land}`);
        expect(slice.id).toBe(`${world}:${land}`);
        expect(slice.skills.length).toBeGreaterThan(0);
      }
    }
  });
  it("accepts the long world name and rejects unknown ones", () => {
    expect(headlessSlice("operon:G3").id).toBe("op:G3");
    expect(() => headlessSlice("nope:G3")).toThrow(/unknown slice world/);
    expect(() => headlessSlice("op:G9")).toThrow(/unknown grade/);
  });
  it("is deterministic and every item is answerable, with tags only on wrong options", () => {
    const slice = headlessSlice("op:G4");
    for (const skill of slice.skills) {
      for (let tier = 1; tier <= skill.tiers; tier++) {
        for (let seed = 1; seed <= seedsUpTo(40); seed++) {
          const item = skill.generate(tier, seed);
          expect(item).toEqual(skill.generate(tier, seed));
          expect(item.options).toContain(item.correctId);
          expect(new Set(item.options).size).toBe(item.options.length);
          for (const id of Object.keys(item.misconceptions ?? {})) {
            expect(id).not.toBe(item.correctId);
            expect(item.options).toContain(id);
          }
        }
      }
    }
  });
  it("serves answerable Numeria items at every tier", () => {
    for (const skill of headlessSlice("ns:G2").skills) {
      for (let tier = 1; tier <= skill.tiers; tier++) {
        for (let seed = 1; seed <= seedsUpTo(40); seed++) {
          const item = skill.generate(tier, seed);
          expect(item.options).toContain(item.correctId);
          expect(new Set(item.options).size).toBe(item.options.length);
        }
      }
    }
  });
  it("prerequisites name skills of the slice", () => {
    const slice = headlessSlice("op:G2");
    const ids = new Set(slice.skills.map((s) => s.id));
    for (const s of slice.skills) for (const p of s.prereqs) expect(ids.has(p)).toBe(true);
  });
});
