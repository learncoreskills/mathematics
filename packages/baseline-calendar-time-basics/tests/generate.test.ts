import { describe, expect, it } from "vitest";

import { generateCalendarTimeBasicsQuestion } from "../src/generate.js";

describe("generateCalendarTimeBasicsQuestion", () => {
  it("is deterministic for the same (grade, seed)", () => {
    for (let seed = 0; seed < 50; seed++) {
      const a = generateCalendarTimeBasicsQuestion(1, seed);
      const b = generateCalendarTimeBasicsQuestion(1, seed);
      expect(a).toEqual(b);
    }
  });

  it("throws for any grade other than 1", () => {
    expect(() => generateCalendarTimeBasicsQuestion(0, 1)).toThrow();
    expect(() => generateCalendarTimeBasicsQuestion(2, 1)).toThrow();
  });

  it("ids are prefixed baseline-calendar-time-basics-", () => {
    for (let seed = 0; seed < 20; seed++) {
      const question = generateCalendarTimeBasicsQuestion(1, seed);
      expect(question.id.startsWith("baseline-calendar-time-basics-")).toBe(true);
    }
  });

  it("produces both question kinds across a range of seeds", () => {
    const kinds = new Set<string>();
    for (let seed = 0; seed < 50; seed++) {
      kinds.add(generateCalendarTimeBasicsQuestion(1, seed).kind);
    }
    expect(kinds).toEqual(new Set(["day-order", "days-of-week"]));
  });

  it("always offers two distinct, non-empty options with a correct id among them", () => {
    for (let seed = 0; seed < 200; seed++) {
      const q = generateCalendarTimeBasicsQuestion(1, seed);
      expect(q.options).toHaveLength(2);
      expect(q.options[0]!.label).not.toBe(q.options[1]!.label);
      expect([q.options[0]!.id, q.options[1]!.id]).toContain(q.correctOptionId);
    }
  });

  it("day-order correctly identifies which day part comes first", () => {
    const DAY_PARTS = ["morning", "afternoon", "evening", "night"];
    for (let seed = 0; seed < 200; seed++) {
      const q = generateCalendarTimeBasicsQuestion(1, seed);
      if (q.kind === "day-order") {
        const correctLabel = q.options.find((o) => o.id === q.correctOptionId)!.label;
        const otherLabel = q.options.find((o) => o.id !== q.correctOptionId)!.label;
        expect(DAY_PARTS.indexOf(correctLabel)).toBeLessThan(DAY_PARTS.indexOf(otherLabel));
      }
    }
  });

  it("days-of-week correctly identifies which day comes first", () => {
    const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    for (let seed = 0; seed < 200; seed++) {
      const q = generateCalendarTimeBasicsQuestion(1, seed);
      if (q.kind === "days-of-week") {
        const correctLabel = q.options.find((o) => o.id === q.correctOptionId)!.label;
        const otherLabel = q.options.find((o) => o.id !== q.correctOptionId)!.label;
        expect(DAYS.indexOf(correctLabel)).toBeLessThan(DAYS.indexOf(otherLabel));
      }
    }
  });
});
