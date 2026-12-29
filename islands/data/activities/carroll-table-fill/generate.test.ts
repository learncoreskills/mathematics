import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { CABIN_CELLS, cabinCell, judgeCabin } from "../../../../shared/world-games/carrollcabin";
import activity from "./index";

type CabinBadge = Parameters<typeof cabinCell>[0];
type CabinAxis = Parameters<typeof cabinCell>[1];

interface Round {
  down: CabinAxis;
  across: CabinAxis;
  badges: CabinBadge[];
  sized: boolean;
}
const round = (tier: number, seed: number): Round => activity.generateQuestion(tier, seed)["payload"] as Round;
const rightPlaces = (r: Round): Record<string, string> => Object.fromEntries(r.badges.map((b) => [b.id, cabinCell(b, r.down, r.across)]));
const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);

describe("carroll-table-fill", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "carroll-table-fill" }).failures).toEqual([]);
  });

  it("uses two different properties, fills all four boxes and shows no two badges alike", () => {
    for (const tier of [1, 2, 3]) {
      for (const seed of SEEDS) {
        const r = round(tier, seed);
        const where = `tier ${tier} seed ${seed}`;
        expect(r.down.trait, where).not.toBe(r.across.trait);
        expect(r.badges.length, where).toBe(tier + 4);
        expect(new Set(Object.values(rightPlaces(r))).size, where).toBe(CABIN_CELLS.length);
        const looks = r.badges.map((b) => [b.colour, b.shape, b.stripes, r.sized ? b.size : ""].join());
        expect(new Set(looks).size, where).toBe(r.badges.length);
      }
    }
  });

  it("gets harder: more properties and a moving 'not', then a helper's mistakes to fix", () => {
    const traits = [new Set<string>(), new Set<string>(), new Set<string>()];
    const notFirst = [0, 0, 0];
    const mistakes = new Set<number>();
    for (const tier of [1, 2, 3]) {
      for (const seed of SEEDS) {
        const r = round(tier, seed);
        traits[tier - 1]!.add(r.down.trait).add(r.across.trait);
        if (!r.down.yesFirst || !r.across.yesFirst) notFirst[tier - 1]!++;
        const helped = r.badges.filter((b) => b.start !== undefined);
        expect(helped.length).toBe(tier === 3 ? 4 : 0);
        if (tier === 3) mistakes.add(helped.filter((b) => b.start !== cabinCell(b, r.down, r.across)).length);
      }
    }
    expect([...traits[0]!].sort()).toEqual(["colour", "shape"]);
    expect(traits[1]!.size).toBe(4);
    expect(notFirst[0]).toBe(0);
    expect(notFirst[1]).toBeGreaterThan(0);
    expect([...mistakes].sort()).toEqual([1, 2, 3]);
  });

  it("is right only when every badge fits both headings, and names the slip", () => {
    for (const tier of [1, 2, 3]) {
      for (const seed of SEEDS) {
        const r = round(tier, seed);
        const right = rightPlaces(r);
        const judge = (placed: Record<string, string>) => judgeCabin(r.badges, r.down, r.across, placed);
        expect(judge(right)).toBe("right");
        const flip = (c: string, at: number) => [...c].map((x, i) => (i === at ? (x === "y" ? "n" : "y") : x)).join("");
        const id = r.badges.find((b) => b.start === undefined)!.id;
        expect(judge({ ...right, [id]: flip(right[id]!, 0) })).toBe("side");
        expect(judge({ ...right, [id]: flip(right[id]!, 1) })).toBe("top");
        expect(judge({ ...right, [id]: flip(flip(right[id]!, 0), 1) })).toBe("both");
        if (tier === 3) {
          const untouched = { ...right };
          for (const b of r.badges) if (b.start !== undefined) untouched[b.id] = b.start;
          expect(judge(untouched)).toBe("left");
        }
      }
    }
  });

  it("speaks English and French with every word filled in", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = activity.generateQuestion(tier, seed);
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        expect(activity.validateAnswer(q, "side").correct).toBe(false);
        for (const lang of ["en", "fr"] as const) {
          expect(JSON.stringify(activity.toPresentation!(q, lang).presentation)).not.toMatch(/undefined|§/);
        }
      }
    }
  });
});
