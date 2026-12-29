import { describe, expect, it } from "vitest";

import { numeralCompareAnswer } from "./numeralCompareAnswer.js";

const cards = (a: number, b: number) => [
  { id: "a", value: a },
  { id: "b", value: b },
];

describe("numeralCompareAnswer (F7)", () => {
  it("picks the bigger or smaller card id", () => {
    expect(numeralCompareAnswer({ mode: "pick", ask: "bigger", cards: cards(2, 5) })).toBe("b");
    expect(numeralCompareAnswer({ mode: "pick", ask: "smaller", cards: cards(2, 5) })).toBe("a");
  });
  it("judges the first card against the second", () => {
    expect(numeralCompareAnswer({ mode: "judge", ask: "bigger", cards: cards(5, 2) })).toBe("bigger");
    expect(numeralCompareAnswer({ mode: "judge", ask: "bigger", cards: cards(2, 5) })).toBe("smaller");
    expect(numeralCompareAnswer({ mode: "judge", ask: "bigger", cards: cards(3, 3) })).toBe("same");
  });
  it("tells twins apart", () => {
    expect(numeralCompareAnswer({ mode: "twin", ask: "bigger", cards: cards(6, 9) })).toBe("different");
    expect(numeralCompareAnswer({ mode: "twin", ask: "bigger", cards: cards(6, 6) })).toBe("same");
  });
});
