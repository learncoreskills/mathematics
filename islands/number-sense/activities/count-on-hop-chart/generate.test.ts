import { describe, expect, it } from "vitest";

import activity from "./index";

describe("count-on-hop-chart", () => {
  it("offers four distinct numeric options with the landing number correct", () => {
    for (const tier of [1, 2]) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = activity.toPresentation!(q, "en");
        if (p.presentation.kind !== "choice") throw new Error("expected a choice");
        const labels = p.presentation.options.map((o) => o.label);
        expect(new Set(labels).size).toBe(4);
        const right = p.presentation.options.find((o) => o.id === p.correctAnswer)!;
        expect(Number(right.label)).toBe((q.start as number) + (q.hop as number));
      }
    }
  });

  it("uses a count-path scene the child taps along", () => {
    const q = activity.generateQuestion(1, 5);
    expect(q.scene?.type).toBe("count-path");
  });

  it("rejects a tier it does not offer", () => {
    expect(() => activity.generateQuestion(3, 1)).toThrow();
  });

  it("has the same strings in en and fr", () => {
    expect(Object.keys(activity.strings.fr).sort()).toEqual(Object.keys(activity.strings.en).sort());
  });
});
