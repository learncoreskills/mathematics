import { validatePluginRegistry } from "@learncoreskills/plugin-engine";
import { describe, expect, it } from "vitest";

import {
  baselineCountingQuantitiesPlugin,
  createMasterySignal,
  createSession,
} from "../src/plugin.js";
import {
  COMPARE_GROUPS_COMPETENCY_ID,
  COUNTING_COMPETENCY_ID,
  DIGIT_COMPETENCY_ID,
  SUBITIZING_COMPETENCY_ID,
} from "../src/types.js";

describe("baselineCountingQuantitiesPlugin.validateAnswer", () => {
  it("validates counting/subitizing questions against the numeric count", () => {
    for (let seed = 0; seed < 100; seed++) {
      const question = baselineCountingQuantitiesPlugin.generateQuestion(1, seed);
      if (question.kind === "counting" || question.kind === "subitizing") {
        expect(baselineCountingQuantitiesPlugin.validateAnswer(question, question.count)).toEqual({
          correct: true,
        });
        expect(
          baselineCountingQuantitiesPlugin.validateAnswer(question, question.count + 1),
        ).toEqual({ correct: false });
      }
    }
  });

  it("validates digit/compare-groups questions against the correct option id", () => {
    for (let seed = 0; seed < 100; seed++) {
      const question = baselineCountingQuantitiesPlugin.generateQuestion(1, seed);
      if (question.kind === "digit" || question.kind === "compare-groups") {
        expect(
          baselineCountingQuantitiesPlugin.validateAnswer(question, question.correctOptionId),
        ).toEqual({ correct: true });
        expect(
          baselineCountingQuantitiesPlugin.validateAnswer(question, "not-a-real-option"),
        ).toEqual({ correct: false });
      }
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
    const knownIds = new Set([
      COUNTING_COMPETENCY_ID,
      SUBITIZING_COMPETENCY_ID,
      DIGIT_COMPETENCY_ID,
      COMPARE_GROUPS_COMPETENCY_ID,
    ]);
    for (let seed = 0; seed < 20; seed++) {
      const question = baselineCountingQuantitiesPlugin.generateQuestion(1, seed);
      const signal = createMasterySignal(question, true, 1000, 1_700_000_000_000);
      expect(knownIds.has(signal.competencyId)).toBe(true);
      expect(signal.competencyId).toBe(question.competencyId);
      expect(signal.questionId).toBe(question.id);
      expect(signal.grade).toBe(1);
    }
  });

  it("omits endReason when not provided", () => {
    const question = baselineCountingQuantitiesPlugin.generateQuestion(1, 0);
    const signal = createMasterySignal(question, true, 1000, 1_700_000_000_000);
    expect(signal).not.toHaveProperty("endReason");
  });

  it("includes endReason when provided", () => {
    const question = baselineCountingQuantitiesPlugin.generateQuestion(1, 0);
    const signal = createMasterySignal(question, false, 1000, 1_700_000_000_000, "timeout");
    expect(signal.endReason).toBe("timeout");
  });
});

describe("conforms to the plugin-engine contract without redefining it", () => {
  it("validates successfully against validatePluginRegistry", () => {
    const competencies = [
      COUNTING_COMPETENCY_ID,
      SUBITIZING_COMPETENCY_ID,
      DIGIT_COMPETENCY_ID,
      COMPARE_GROUPS_COMPETENCY_ID,
    ].map((id) => ({
      id,
      nameKey: `competency.${id}.name`,
      descriptionKey: `competency.${id}.description`,
      subjectId: "mathematics",
      targetGrade: "P" as const,
      gradeCount: 1,
      prerequisiteIds: [],
    }));
    const result = validatePluginRegistry([baselineCountingQuantitiesPlugin], competencies);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });
});
