import { validatePluginRegistry } from "@learncoreskills/plugin-engine";
import { describe, expect, it } from "vitest";

import {
  baselineConcreteAdditionSubtractionPlugin,
  createMasterySignal,
  createSession,
} from "../src/plugin.js";
import { COMPETENCY_ID } from "../src/types.js";

describe("baselineConcreteAdditionSubtractionPlugin.validateAnswer", () => {
  it("returns correct: true for the right answer, false otherwise", () => {
    const question = baselineConcreteAdditionSubtractionPlugin.generateQuestion(1, 1);
    expect(
      baselineConcreteAdditionSubtractionPlugin.validateAnswer(question, question.correctAnswer),
    ).toEqual({ correct: true });
    expect(
      baselineConcreteAdditionSubtractionPlugin.validateAnswer(
        question,
        question.correctAnswer + 1,
      ),
    ).toEqual({ correct: false });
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
  it("produces the expected shape", () => {
    const question = baselineConcreteAdditionSubtractionPlugin.generateQuestion(1, 1);
    const timestamp = 1_700_000_000_000;
    const signal = createMasterySignal(question, true, 1500, timestamp);

    expect(signal).toEqual({
      competencyId: COMPETENCY_ID,
      grade: 1,
      correct: true,
      timeMs: 1500,
      timestamp,
      questionId: question.id,
    });
  });

  it("omits endReason when not provided", () => {
    const question = baselineConcreteAdditionSubtractionPlugin.generateQuestion(1, 1);
    const signal = createMasterySignal(question, true, 1500, 1_700_000_000_000);
    expect(signal).not.toHaveProperty("endReason");
  });

  it("includes endReason when provided", () => {
    const question = baselineConcreteAdditionSubtractionPlugin.generateQuestion(1, 1);
    const signal = createMasterySignal(question, false, 1500, 1_700_000_000_000, "timeout");
    expect(signal.endReason).toBe("timeout");
  });
});

describe("conforms to the plugin-engine contract without redefining it", () => {
  it("validates successfully against validatePluginRegistry", () => {
    const competencies = [
      {
        id: COMPETENCY_ID,
        nameKey: `competency.${COMPETENCY_ID}.name`,
        descriptionKey: `competency.${COMPETENCY_ID}.description`,
        subjectId: "mathematics",
        targetGrade: "P" as const,
        gradeCount: 1,
        prerequisiteIds: [],
      },
    ];
    const result = validatePluginRegistry([baselineConcreteAdditionSubtractionPlugin], competencies);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });
});
