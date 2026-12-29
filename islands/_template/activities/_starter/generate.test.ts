import { describe, expect, it } from "vitest";

import activity from "./index";

describe("starter", () => {
  it("is deterministic for a seed", () => {
    expect(activity.generateQuestion(1, 7)).toEqual(activity.generateQuestion(1, 7));
  });

  it("accepts the right answer", () => {
    const q = activity.generateQuestion(1, 3);
    expect(activity.validateAnswer(q, q.correctValue).correct).toBe(true);
  });
});
