import { describe, expect, it } from "vitest";

import { generateShapeRecognitionQuestion } from "../src/generate.js";

describe("generateShapeRecognitionQuestion", () => {
  it("is deterministic for the same (grade, seed)", () => {
    for (let seed = 0; seed < 50; seed++) {
      const a = generateShapeRecognitionQuestion(1, seed);
      const b = generateShapeRecognitionQuestion(1, seed);
      expect(a).toEqual(b);
    }
  });

  it("throws for any grade other than 1", () => {
    expect(() => generateShapeRecognitionQuestion(0, 1)).toThrow();
    expect(() => generateShapeRecognitionQuestion(2, 1)).toThrow();
  });

  it("ids are prefixed baseline-shape-recognition-", () => {
    for (let seed = 0; seed < 20; seed++) {
      const question = generateShapeRecognitionQuestion(1, seed);
      expect(question.id.startsWith("baseline-shape-recognition-")).toBe(true);
    }
  });

  it("produces all four shapes across a range of seeds", () => {
    const shapes = new Set<string>();
    for (let seed = 0; seed < 50; seed++) {
      shapes.add(generateShapeRecognitionQuestion(1, seed).shape);
    }
    expect(shapes).toEqual(new Set(["circle", "square", "triangle", "rectangle"]));
  });

  it("always offers exactly 4 unique options, including the correct one", () => {
    for (let seed = 0; seed < 200; seed++) {
      const q = generateShapeRecognitionQuestion(1, seed);
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options.map((o) => o.id)).size).toBe(4);
      expect(q.options.map((o) => o.id)).toContain(q.correctOptionId);
      expect(q.correctOptionId).toBe(`shape-${q.shape}`);
    }
  });
});
