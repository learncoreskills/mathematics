import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Toy {
  kind: string;
  points: [number, number][];
  rx: number;
  ry: number;
  angle: number;
}

const BASIC = ["circle", "triangle", "square"];
const SEEDS = 200;

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  const payload = q["payload"] as { toys: Toy[]; lids: string[]; basket: boolean };
  return { q, ...payload };
};

/** The name a shape has, worked out from the drawing itself. */
function nameOf({ points, rx, ry }: Toy): string {
  if (points.length === 0) return rx === ry ? "circle" : "oval";
  if (points.length === 3) return "triangle";
  const side = points.map(([x, y], i) => {
    const [a, b] = points[(i + 1) % points.length]!;
    return [a - x, b - y] as const;
  });
  const equal = new Set(side.map(([x, y]) => Math.round(Math.hypot(x, y)))).size === 1;
  const square = side[0]![0] * side[1]![0] + side[0]![1] * side[1]![1] === 0;
  if (!square) return "rhombus";
  return equal ? "square" : "rectangle";
}

describe("shape-sorter-box", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "shape-sorter-box" }).failures).toEqual([]);
  });

  it("sends every drawn shape to the lid with its name, and the rest to the basket", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const { q, toys, basket } = roll(tier, seed);
        for (const toy of toys) expect(nameOf(toy)).toBe(toy.kind);
        const answer = toys.map((t) => (BASIC.includes(nameOf(t)) ? nameOf(t) : "basket")).join(".");
        expect(q.correctId).toBe(answer);
        expect(toys).toHaveLength(tier + 3);
        for (const name of BASIC) expect(answer.split(".")).toContain(name);
        expect(basket).toBe(tier > 1);
        expect(answer.includes("basket")).toBe(tier > 1);
      }
    }
  });

  it("gets harder: turned shapes, then diamonds beside a square standing on its corner", () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      expect(roll(1, seed).toys.every((t) => t.angle === 0)).toBe(true);
      const top = roll(3, seed).toys;
      expect(top.some((t) => t.kind === "rhombus")).toBe(true);
      expect(top.some((t) => t.kind === "square" && t.angle === 45)).toBe(true);
    }
  });

  it("gives no shortcut: each place in the pile and in the box can hold each shape, and basket counts vary", () => {
    for (const tier of [1, 2, 3]) {
      const places = new Set<string>();
      const lidOrder = new Set<string>();
      const inBasket = new Set<number>();
      for (let seed = 1; seed <= SEEDS; seed++) {
        const { toys, lids } = roll(tier, seed);
        toys.forEach((t, i) => places.add(`${i}:${t.kind}`));
        lids.forEach((l, i) => lidOrder.add(`${i}:${l}`));
        inBasket.add(toys.filter((t) => !BASIC.includes(t.kind)).length);
      }
      for (let i = 0; i < tier + 3; i++) for (const name of BASIC) expect(places).toContain(`${i}:${name}`);
      expect(lidOrder.size).toBe(9);
      expect(inBasket.size).toBe(tier === 1 ? 1 : tier);
    }
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      const q = activity.generateQuestion(tier, 7);
      for (const lang of ["en", "fr"] as const) {
        const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
        expect(shown).not.toContain("undefined");
        expect(shown).not.toContain("§");
      }
    }
  });
});
