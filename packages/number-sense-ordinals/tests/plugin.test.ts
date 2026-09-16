import { validatePluginRegistry } from "@learncoreskills/plugin-engine";
import { describe, expect, it } from "vitest";

import { createMasterySignal, createSession, numberSenseOrdinalsPlugin } from "../src/plugin.js";
import { COMPETENCY_ID } from "../src/types.js";

describe("numberSenseOrdinalsPlugin.validateAnswer", () => {
  it("returns correct: true for the right option, false for a wrong one", () => {
    const question = numberSenseOrdinalsPlugin.generateQuestion(1, 1);
    expect(numberSenseOrdinalsPlugin.validateAnswer(question, question.correctOptionId)).toEqual({
      correct: true,
    });
    const wrongOption = question.options.find((o) => o.id !== question.correctOptionId)!;
    expect(numberSenseOrdinalsPlugin.validateAnswer(question, wrongOption.id)).toEqual({
      correct: false,
    });
  });

  it("is total: an answer matching no option is still correct: false, never throws", () => {
    const question = numberSenseOrdinalsPlugin.generateQuestion(2, 5);
    expect(numberSenseOrdinalsPlugin.validateAnswer(question, "not-an-option")).toEqual({
      correct: false,
    });
  });
});

describe("createSession", () => {
  it("returns exactly 10 questions, all at the requested grade", () => {
    const session = createSession(3, 42);
    expect(session.grade).toBe(3);
    expect(session.questions).toHaveLength(10);
    for (const question of session.questions) {
      expect(question.grade).toBe(3);
    }
  });

  it("is deterministic for the same (grade, seed)", () => {
    const a = createSession(4, 99);
    const b = createSession(4, 99);
    expect(a).toEqual(b);
  });
});

describe("createMasterySignal", () => {
  it("produces the expected shape", () => {
    const question = numberSenseOrdinalsPlugin.generateQuestion(1, 1);
    const timestamp = 1_700_000_000_000;
    const signal = createMasterySignal(question, true, 1500, timestamp);

    expect(signal).toEqual({
      competencyId: COMPETENCY_ID,
      grade: question.grade,
      correct: true,
      timeMs: 1500,
      timestamp,
      questionId: question.id,
    });
  });

  it("omits endReason when not provided", () => {
    const question = numberSenseOrdinalsPlugin.generateQuestion(1, 1);
    const signal = createMasterySignal(question, true, 1500, 1_700_000_000_000);
    expect(signal).not.toHaveProperty("endReason");
  });

  it("includes endReason when provided", () => {
    const question = numberSenseOrdinalsPlugin.generateQuestion(1, 1);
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
        targetGrade: 1 as const,
        gradeCount: 5,
        prerequisiteIds: [],
      },
    ];
    const result = validatePluginRegistry([numberSenseOrdinalsPlugin], competencies);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });
});
