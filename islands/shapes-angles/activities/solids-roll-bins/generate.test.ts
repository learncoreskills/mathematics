import { createRng, runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeTray, rolls, solveTray, tiltTray, turned, type TrayThing } from "../../../../shared/world-games/tilttray.js";
import activity from "./index";

function round(tier: number, seed: number) {
  const ask = tiltTray(createRng(seed), { lv: 0, tier });
  const p = ask.payload as { items: TrayThing[]; roll: number; stay: number; canTurn: boolean };
  return { ask, ...p };
}

/** Every verdict a child can get by loading any of the things, turned or not where turning is allowed. */
function reachable(items: TrayThing[], roll: number, stay: number, canTurn: boolean): Set<string> {
  let loads: Pick<TrayThing, "solid" | "pose">[][] = [[]];
  for (const t of items) {
    const ways = canTurn ? [t, { ...t, pose: turned(t.pose) }] : [t];
    loads = loads.flatMap((l) => [l, ...ways.map((w) => [...l, w])]);
  }
  return new Set(loads.map((l) => judgeTray(l, roll, stay)));
}

describe("solids-roll-bins", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "solids-roll-bins" }).failures).toEqual([]);
  });

  it("knows what rolls and what stays", () => {
    expect(rolls({ solid: "sphere", pose: "any" })).toBe(true);
    expect(rolls({ solid: "cube", pose: "any" })).toBe(false);
    expect(rolls({ solid: "cylinder", pose: "down" })).toBe(true);
    expect(rolls({ solid: "cylinder", pose: "up" })).toBe(false);
  });

  it("can always be solved, and never by loading everything", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 300; seed++) {
        const { items, roll, stay, canTurn } = round(tier, seed);
        const load = solveTray(items, roll, stay, canTurn).map((s) => {
          const t = items.find((i) => i.id === s.id)!;
          return s.turn ? { ...t, pose: turned(t.pose) } : t;
        });
        expect(judgeTray(load, roll, stay), `${tier}/${seed}`).toBe("right");
        expect(judgeTray(items, roll, stay)).not.toBe("right");
        expect(canTurn).toBe(tier === 3);
        expect(stay === 0).toBe(tier === 1);
      }
    }
  });

  it("forces a turn at tier 3", () => {
    for (let seed = 1; seed <= 100; seed++) {
      const { items, roll, stay } = round(3, seed);
      expect(reachable(items, roll, stay, false).has("right"), `seed ${seed}`).toBe(false);
    }
  });

  it("offers every slip a child can make", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 30; seed++) {
        const { ask, items, roll, stay, canTurn } = round(tier, seed);
        const ids = ask.options.map((o) => o.id);
        for (const verdict of reachable(items, roll, stay, canTurn)) expect(ids).toContain(verdict);
      }
    }
  });
});
