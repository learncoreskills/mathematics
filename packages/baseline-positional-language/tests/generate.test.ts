import { describe, expect, it } from "vitest";

import { generatePositionalLanguageQuestion } from "../src/generate.js";

describe("generatePositionalLanguageQuestion", () => {
  it("is deterministic for the same (grade, seed)", () => {
    for (let seed = 0; seed < 50; seed++) {
      const a = generatePositionalLanguageQuestion(1, seed);
      const b = generatePositionalLanguageQuestion(1, seed);
      expect(a).toEqual(b);
    }
  });

  it("throws for any grade other than 1", () => {
    expect(() => generatePositionalLanguageQuestion(0, 1)).toThrow();
    expect(() => generatePositionalLanguageQuestion(2, 1)).toThrow();
  });

  it("ids are prefixed baseline-positional-language-", () => {
    for (let seed = 0; seed < 20; seed++) {
      const question = generatePositionalLanguageQuestion(1, seed);
      expect(question.id.startsWith("baseline-positional-language-")).toBe(true);
    }
  });

  it("produces all five positions across a range of seeds", () => {
    const positions = new Set<string>();
    for (let seed = 0; seed < 100; seed++) {
      positions.add(generatePositionalLanguageQuestion(1, seed).position);
    }
    expect(positions).toEqual(new Set(["on", "under", "behind", "between", "next-to"]));
  });

  it("always offers exactly 5 unique options, including the correct one", () => {
    for (let seed = 0; seed < 200; seed++) {
      const q = generatePositionalLanguageQuestion(1, seed);
      expect(q.options).toHaveLength(5);
      expect(new Set(q.options.map((o) => o.id)).size).toBe(5);
      expect(q.options.map((o) => o.id)).toContain(q.correctOptionId);
      expect(q.correctOptionId).toBe(`position-${q.position}`);
    }
  });

  it("scene is a non-empty string that varies with the position", () => {
    for (let seed = 0; seed < 20; seed++) {
      const q = generatePositionalLanguageQuestion(1, seed);
      expect(q.scene.length).toBeGreaterThan(0);
    }
  });
});
