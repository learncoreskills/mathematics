import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import type { Gate, Parcel } from "../../../../shared/world-games/gatesorter";
import activity from "./index";

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  const { gate, parcels } = q["payload"] as { gate: Gate; parcels: Parcel[] };
  return { q, gate, parcels };
};

/** Worked out here from the drawn sizes, apart from the generator. */
function through(gate: Gate, p: Parcel): boolean {
  const inside = (w: number, h: number) => w <= (gate.w ?? Infinity) && h <= (gate.h ?? Infinity);
  // Tier 3 judges length: the longest side, however the parcel arrives.
  return gate.kind === "flat" ? inside(Math.max(p.w, p.h), Math.min(p.w, p.h)) : inside(p.w, p.h);
}

describe("size-word-sort", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "size-word-sort" }).failures).toEqual([]);
  });

  it("answers by what really goes through, with both chutes used and no near-tie", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 300; seed++) {
        const { q, gate, parcels } = roll(tier, seed);
        const want = parcels.map((p) => `${p.id}=${through(gate, p) ? "small" : "big"}`).join(",");
        expect(q.correctId).toBe(want);
        expect(new Set(parcels.map((p) => through(gate, p))).size).toBe(2);
        // Only a measure the gate limits can be a near-tie; a parcel that may be turned shows either side to it.
        for (const p of parcels) {
          const pairs: [number, number | undefined][] = [[p.w, gate.w], [p.h, gate.h]];
          if (gate.kind === "flat") pairs.push([p.h, gate.w]);
          for (const [side, limit] of pairs) if (limit !== undefined) expect(Math.abs(side - limit)).toBeGreaterThanOrEqual(12);
        }
        expect(activity.validateAnswer(q, want).correct).toBe(true);
        expect(activity.validateAnswer(q, parcels.map((p) => `${p.id}=small`).join(",")).correct).toBe(false);
      }
    }
  });

  it("gets harder: square hole, then one measure with traps, then parcels to lay flat", () => {
    const kinds = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const one = roll(1, seed);
      expect(one.gate.kind).toBe("hole");
      // Tier 1: both measures agree.
      for (const p of one.parcels) expect(p.w <= one.gate.w!).toBe(p.h <= one.gate.h!);

      const two = roll(2, seed);
      kinds.add(two.gate.kind);
      // The unlimited measure misleads: a big one goes through and a small one does not.
      const free = (p: Parcel) => (two.gate.kind === "bridge" ? p.w : p.h);
      expect(two.parcels.some((p) => through(two.gate, p) && free(p) >= 50)).toBe(true);
      expect(two.parcels.some((p) => !through(two.gate, p) && free(p) <= 36)).toBe(true);
      // Wagon parcels in tier 2 already lie flat, so "short" never names a long standing parcel.
      if (two.gate.kind === "wagon") for (const p of two.parcels) expect(p.w).toBeGreaterThan(p.h);

      const three = roll(3, seed);
      expect(three.gate.kind).toBe("flat");
      // Some long parcels look as if they fit until they are laid flat.
      expect(three.parcels.some((p) => !through(three.gate, p) && p.w <= three.gate.w!)).toBe(true);
    }
    expect([...kinds].sort()).toEqual(["bridge", "wagon"]);
  });

  it("names the slip in English and French", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const { q } = roll(3, seed);
      for (const lang of ["en", "fr"] as const) {
        const shown = JSON.stringify(activity.toPresentation!(q, lang));
        expect(shown).not.toMatch(/undefined|§|gs\./);
      }
    }
  });
});
