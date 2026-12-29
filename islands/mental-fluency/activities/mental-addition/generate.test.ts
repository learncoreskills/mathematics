import { describe, expect, it } from "vitest";

import activity from "./index";

describe("mental-addition", () => {
  it("tier 1 never carries", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const q = activity.generateQuestion(1, seed);
      expect(q.correctValue).toBeLessThanOrEqual(9);
    }
  });

  it("tier 2 always reaches ten or more", () => {
    for (let seed = 1; seed <= 50; seed++) {
      expect(activity.generateQuestion(2, seed).correctValue as number).toBeGreaterThanOrEqual(10);
    }
  });

  it("rejects a tier it does not offer", () => {
    expect(() => activity.generateQuestion(6, 1)).toThrow();
  });

  it("accepts the sum and rejects a wrong value", () => {
    const q = activity.generateQuestion(3, 7);
    expect(activity.validateAnswer(q, q.correctValue).correct).toBe(true);
    expect(activity.validateAnswer(q, (q.correctValue as number) + 1).correct).toBe(false);
  });

  it("builds a session of ten questions by default", () => {
    expect(activity.createSession(2, 3).questions).toHaveLength(10);
  });
});
