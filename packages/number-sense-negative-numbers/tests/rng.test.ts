import { describe, expect, it } from "vitest";

import { createRng, randInt } from "../src/rng.js";

describe("createRng", () => {
  it("produces the same sequence for the same seed", () => {
    const a = createRng(42);
    const b = createRng(42);
    const seqA = Array.from({ length: 10 }, () => a());
    const seqB = Array.from({ length: 10 }, () => b());
    expect(seqA).toEqual(seqB);
  });

  it("produces a different first value for a different seed", () => {
    const a = createRng(1);
    const b = createRng(2);
    expect(a()).not.toBe(b());
  });

  it("produces values in [0, 1)", () => {
    const rng = createRng(7);
    for (let i = 0; i < 1000; i++) {
      const value = rng();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});

describe("randInt", () => {
  it("never returns a value outside [min, max]", () => {
    const rng = createRng(99);
    for (let i = 0; i < 1000; i++) {
      const value = randInt(rng, 3, 8);
      expect(value).toBeGreaterThanOrEqual(3);
      expect(value).toBeLessThanOrEqual(8);
      expect(Number.isInteger(value)).toBe(true);
    }
  });

  it("returns min when min === max", () => {
    const rng = createRng(1);
    expect(randInt(rng, 5, 5)).toBe(5);
  });

  it("supports a fully negative range (min and max both negative)", () => {
    const rng = createRng(123);
    for (let i = 0; i < 1000; i++) {
      const value = randInt(rng, -50, -1);
      expect(value).toBeGreaterThanOrEqual(-50);
      expect(value).toBeLessThanOrEqual(-1);
      expect(Number.isInteger(value)).toBe(true);
    }
  });

  it("supports a range spanning negative to positive, hitting both sides", () => {
    const rng = createRng(456);
    const seen = new Set<number>();
    for (let i = 0; i < 2000; i++) {
      const value = randInt(rng, -10, 10);
      expect(value).toBeGreaterThanOrEqual(-10);
      expect(value).toBeLessThanOrEqual(10);
      seen.add(value);
    }
    expect(Array.from(seen).some((v) => v < 0)).toBe(true);
    expect(Array.from(seen).some((v) => v > 0)).toBe(true);
  });
});
