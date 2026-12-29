import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import type { CubeThing } from "../../../../shared/world-games/cubecount.js";
import activity from "./index";

interface Payload {
  row: number;
  things: CubeThing[];
  guides: boolean;
  tags: number;
}

const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);

function read(tier: number, seed: number) {
  const q = activity.generateQuestion(tier, seed);
  const payload = q["payload"] as Payload;
  const id = (q["promptKey"] as string).split(".")[1];
  const asked = payload.things.find((t) => t.id === id)!;
  return { q, payload, asked };
}

describe("g1-nonstandard-units", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "g1-nonstandard-units" }).failures).toEqual([]);
  });

  it("answers with the number of cubes beside the thing asked about", () => {
    for (const tier of [1, 2, 3]) {
      for (const seed of SEEDS) {
        const { q, payload, asked } = read(tier, seed);
        const beside = Array.from({ length: payload.row }, (_, i) => i).filter((i) => i >= asked.start && i < asked.start + asked.len);
        expect(q.correctId).toBe(String(beside.length));
        expect(activity.validateAnswer(q, String(beside.length)).correct).toBe(true);
        expect(activity.validateAnswer(q, String(payload.row)).correct).toBe(false);
        expect(beside.length).toBeGreaterThanOrEqual(2);
        expect(beside.length).toBeLessThanOrEqual(payload.tags);
        expect(payload.row).toBeLessThanOrEqual(12);
        // Counting the whole row is never right: there is always a spare cube.
        expect(payload.row).toBeGreaterThan(asked.start + asked.len);
      }
    }
  });

  it("gets harder by tier", () => {
    for (const seed of SEEDS) {
      const one = read(1, seed);
      expect(one.payload.things).toHaveLength(1);
      expect(one.payload.guides).toBe(true);
      expect(one.asked.start).toBe(0);
      expect(one.asked.len).toBeLessThanOrEqual(6);

      const two = read(2, seed);
      expect(two.payload.things).toHaveLength(1);
      expect(two.payload.guides).toBe(false);
      expect(two.asked.start).toBeGreaterThan(0);
      expect(two.asked.len).toBeGreaterThanOrEqual(4);

      const three = read(3, seed);
      expect(three.payload.things).toHaveLength(2);
      expect(three.asked.start).toBeGreaterThan(0);
      const other = three.payload.things.find((t) => t.id !== three.asked.id)!;
      expect(Math.abs(other.len - three.asked.len)).toBeGreaterThanOrEqual(2);
      expect(other.start + other.len).toBeLessThan(three.payload.row);
    }
  });

  it("speaks English and French and varies the lengths", () => {
    for (const tier of [1, 2, 3]) {
      const lengths = new Set<string>();
      for (const seed of SEEDS) {
        const q = activity.generateQuestion(tier, seed);
        lengths.add(q.correctId!);
        for (const lang of ["en", "fr"] as const) {
          const text = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(text).not.toContain("undefined");
          expect(text).not.toContain("§");
        }
      }
      expect(lengths.size).toBeGreaterThanOrEqual(5);
    }
  });
});
