import { validatePluginRegistry } from "@learncoreskills/plugin-engine";
import { describe, expect, it } from "vitest";

import {
  baselineCalendarTimeBasicsPlugin,
  createMasterySignal,
  createSession,
} from "../src/plugin.js";
import { DAYS_OF_WEEK_COMPETENCY_ID, DAY_ORDER_COMPETENCY_ID } from "../src/types.js";

describe("baselineCalendarTimeBasicsPlugin.validateAnswer", () => {
  it("returns correct: true for the right option, false for the wrong one", () => {
    for (let seed = 0; seed < 50; seed++) {
      const question = baselineCalendarTimeBasicsPlugin.generateQuestion(1, seed);
      expect(
        baselineCalendarTimeBasicsPlugin.validateAnswer(question, question.correctOptionId),
      ).toEqual({ correct: true });
      const wrongOption = question.options.find((o) => o.id !== question.correctOptionId)!;
      expect(baselineCalendarTimeBasicsPlugin.validateAnswer(question, wrongOption.id)).toEqual({
        correct: false,
      });
    }
  });
});

describe("createSession", () => {
  it("returns exactly 10 questions, all at the requested grade", () => {
    const session = createSession(1, 42);
    expect(session.grade).toBe(1);
    expect(session.questions).toHaveLength(10);
    for (const question of session.questions) {
      expect(question.grade).toBe(1);
    }
  });

  it("is deterministic for the same (grade, seed)", () => {
    const a = createSession(1, 99);
    const b = createSession(1, 99);
    expect(a).toEqual(b);
  });
});

describe("createMasterySignal", () => {
  it("uses the question's own competencyId, which varies by kind", () => {
    const knownIds = new Set([DAY_ORDER_COMPETENCY_ID, DAYS_OF_WEEK_COMPETENCY_ID]);
    for (let seed = 0; seed < 20; seed++) {
      const question = baselineCalendarTimeBasicsPlugin.generateQuestion(1, seed);
      const signal = createMasterySignal(question, true, 1000, 1_700_000_000_000);
      expect(knownIds.has(signal.competencyId)).toBe(true);
      expect(signal.competencyId).toBe(question.competencyId);
      expect(signal.questionId).toBe(question.id);
    }
  });

  it("omits endReason when not provided", () => {
    const question = baselineCalendarTimeBasicsPlugin.generateQuestion(1, 0);
    const signal = createMasterySignal(question, true, 1000, 1_700_000_000_000);
    expect(signal).not.toHaveProperty("endReason");
  });

  it("includes endReason when provided", () => {
    const question = baselineCalendarTimeBasicsPlugin.generateQuestion(1, 0);
    const signal = createMasterySignal(question, false, 1000, 1_700_000_000_000, "timeout");
    expect(signal.endReason).toBe("timeout");
  });
});

describe("conforms to the plugin-engine contract without redefining it", () => {
  it("validates successfully against validatePluginRegistry", () => {
    const competencies = [DAY_ORDER_COMPETENCY_ID, DAYS_OF_WEEK_COMPETENCY_ID].map((id) => ({
      id,
      nameKey: `competency.${id}.name`,
      descriptionKey: `competency.${id}.description`,
      subjectId: "mathematics",
      targetGrade: "P" as const,
      gradeCount: 1,
      prerequisiteIds: [],
    }));
    const result = validatePluginRegistry([baselineCalendarTimeBasicsPlugin], competencies);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });
});
