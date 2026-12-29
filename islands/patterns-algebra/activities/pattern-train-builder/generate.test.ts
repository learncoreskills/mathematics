import { createRng, runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { DEPOT_UNITS, depotTrain, type DepotBlock, type DepotCar } from "../../../../shared/world-games/depottrain.js";
import activity from "./index";

const ask = (tier: number, seed: number) => {
  const a = depotTrain(createRng(seed * 977 + tier), { lv: 1, tier });
  const { shown, stock, slots } = a.payload as unknown as { shown: DepotCar[]; stock: DepotBlock[]; slots: number };
  const [part, added] = a.correctId.split(":") as [string, string];
  return { a, row: shown.map((c) => c.colour).join(""), stock, slots, part: Number(part), added };
};

/** The shortest length after which a row repeats itself, worked out from the row alone. */
const period = (row: string): number => {
  for (let p = 1; p < row.length; p++) if (Array.from(row).every((c, i) => i < p || c === row[i - p])) return p;
  return row.length;
};

const canBuild = (target: string, stock: Map<string, number>): boolean =>
  target === "" ||
  [...stock].some(([id, n]) => n > 0 && target.startsWith(id) && canBuild(target.slice(id.length), new Map(stock).set(id, n - 1)));

describe("pattern-train-builder", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "pattern-train-builder" }).failures).toEqual([]);
  });

  it("asks for the first part and the cars that carry the pattern on, buildable from the depot", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const { row, stock, slots, part, added } = ask(tier, seed);
        expect(part, row).toBe(period(row));
        expect(part).toBeLessThanOrEqual(4);
        expect(Math.max(...stock.map((b) => b.id.length)), "joined pieces are pairs at most").toBe(2);
        expect(added.length).toBe(slots);
        expect(row.length, "two whole parts are shown").toBeGreaterThanOrEqual(2 * part);
        expect(period(row + added), `${row} + ${added}`).toBe(part);
        expect(canBuild(added, new Map(stock.map((b) => [b.id, b.count]))), `${added} from the depot`).toBe(true);
        const singles = stock.filter((b) => b.id.length === 1).reduce((n, b) => n + b.count, 0);
        expect(singles, "single cars alone cannot finish").toBeLessThan(slots);
        const doubled = stock.filter((b) => b.count >= 2);
        expect(doubled.some((b) => !added.includes(b.id)), "a wrong piece has two copies too").toBe(true);
        expect(doubled.some((b) => added.includes(b.id)), "so does a right piece").toBe(true);
        const held = stock.reduce((n, b) => n + b.count * b.id.length, 0);
        expect(held, "using up the depot is not the way").toBeGreaterThan(slots);
      }
    }
  });

  it("covers every part of each tier and gets harder", () => {
    for (const tier of [1, 2, 3]) {
      const shapes = new Set<string>();
      for (let seed = 1; seed <= 300; seed++) {
        const { row, part, slots } = ask(tier, seed);
        const letters = [...new Set(row)];
        shapes.add(Array.from(row.slice(0, part), (c) => "ABC"[letters.indexOf(c)]).join(""));
        if (tier > 1) expect(row.length % part, "the row stops mid-part").not.toBe(0);
        expect(slots).toBe([4, 5, 6][tier - 1]);
      }
      expect([...shapes].sort(), `tier ${tier}`).toEqual([...DEPOT_UNITS[tier - 1]!].sort());
    }
  });

  it("marks only the right answer correct and names every listed slip", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { correctAnswer } = activity.toPresentation!(q, "en");
        expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
        const tags = q["misconception"] as Record<string, string>;
        for (const id of Object.keys(tags)) expect(activity.validateAnswer(q, id).correct, id).toBe(false);
        expect(Object.keys(tags).length).toBe((q["optionIds"] as string[]).length - 1);
      }
    }
  });

  it("speaks English and French", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = activity.generateQuestion(3, seed);
      for (const lang of ["en", "fr"] as const) {
        const text = JSON.stringify(activity.toPresentation!(q, lang).presentation);
        expect(text).not.toMatch(/undefined|§/);
      }
    }
  });
});
