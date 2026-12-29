import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import type { ParcelBalance, ParcelThing } from "../../../../shared/world-games/mysteryparcel";
import activity from "./index";

type Question = ReturnType<typeof activity.generateQuestion>;
const read = (q: Question) => q["payload"] as { anchor: { id: string }; clue?: ParcelBalance; says?: string; things: ParcelThing[] };

/** Heavier, lighter or balances, read from which pan hangs down. */
function fromBalance({ side, tilt }: ParcelBalance): "h" | "l" | "e" {
  if (tilt === "level") return "e";
  return (tilt === "left") === (side === 0) ? "h" : "l";
}

/** How the parcel weighed, from its balance or from its sentence. */
function parcelOf(q: Question): "h" | "l" | "e" {
  const { anchor, clue, says } = read(q);
  if (clue !== undefined) return fromBalance(clue);
  const [, word, object] = /^§mp\.lead §mp\.p\.([hle]) §mp\.t\.(\w+)\.$/.exec(says ?? "") ?? [];
  expect(object).toBe(anchor.id);
  return word as "h" | "l" | "e";
}

describe("syllabus-g1-compares-masses-on-a-balance", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g1-compares-masses-on-a-balance" }).failures).toEqual([]);
  });

  it("accepts exactly the boxes that weigh like the parcel", () => {
    for (const tier of [1, 2, 3]) {
      const sizes = new Set<number>();
      for (let seed = 1; seed <= 80; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { anchor, clue, things } = read(q);
        const parcel = parcelOf(q);
        const fits = things.filter((t) => fromBalance(t.balance) === parcel).map((t) => t.id);
        sizes.add(fits.length);
        expect(clue !== undefined).toBe(tier === 1);
        expect(things).toHaveLength(tier === 3 ? 4 : 3);
        expect(things.map((t) => t.id)).not.toContain(anchor.id);
        // All three words are in play.
        expect(new Set(things.map((t) => fromBalance(t.balance))).size).toBeGreaterThanOrEqual(fits.length === 3 ? 2 : 3);
        expect((q["optionIds"] as string[]).filter((id) => activity.validateAnswer(q, id).correct)).toEqual([fits.join("+")]);
        if (clue !== undefined) {
          for (const { balance } of things) {
            expect(balance.side).not.toBe(clue.side);
            // A box with a tilted picture shaped like the clue never weighs like the parcel.
            if (parcel !== "e" && balance.tilt === clue.tilt) expect(fromBalance(balance)).not.toBe(parcel);
          }
        }
      }
      expect([...sizes].sort()).toEqual(tier === 3 ? [1, 2, 3] : [1]);
    }
  });

  it("makes heavier, lighter and balances the target about equally in every tier", () => {
    for (const tier of [1, 2, 3]) {
      const count = { h: 0, l: 0, e: 0 };
      for (let seed = 1; seed <= 300; seed++) count[parcelOf(activity.generateQuestion(tier, seed))]++;
      for (const n of Object.values(count)) {
        expect(n).toBeGreaterThan(70);
        expect(n).toBeLessThan(130);
      }
    }
  });

  it("says the clue in one whole French sentence", () => {
    for (const tier of [2, 3]) {
      for (let seed = 1; seed <= 40; seed++) {
        const { presentation } = activity.toPresentation!(activity.generateQuestion(tier, seed), "fr");
        const { says } = (presentation as unknown as { scene: { says: string } }).scene;
        expect(says).toMatch(/^Le colis (est plus lourd que|est plus léger que|équilibre) la boîte .+\.$/);
      }
    }
  });
});
