import { validatePluginRegistry } from "@learncoreskills/plugin-engine";
import { describe, expect, it } from "vitest";

import {
  createMasterySignal,
  createSession,
  numberSenseRomanNumeralsPlugin,
} from "../src/plugin.js";
import { COMPETENCY_ID } from "../src/types.js";

describe("numberSenseRomanNumeralsPlugin.validateAnswer", () => {
  it("returns correct: true for the right option, false for a wrong one, across grades/seeds", () => {
    for (let grade = 1; grade <= 5; grade++) {
      for (let seed = 0; seed < 20; seed++) {
        const question = numberSenseRomanNumeralsPlugin.generateQuestion(grade, seed);
        expect(
          numberSenseRomanNumeralsPlugin.validateAnswer(question, question.correctOptionId),
        ).toEqual({ correct: true });

        const wrongOption = question.options.find((o) => o.id !== question.correctOptionId)!;
        expect(numberSenseRomanNumeralsPlugin.validateAnswer(question, wrongOption.id)).toEqual({
          correct: false,
        });
      }
    }
  });

  it("is total — an answer id matching no option is still handled correctly", () => {
    const question = numberSenseRomanNumeralsPlugin.generateQuestion(1, 1);
    expect(
      numberSenseRomanNumeralsPlugin.validateAnswer(question, "opt-does-not-exist"),
    ).toEqual({ correct: false });
  });
});

describe("createSession", () => {
  it.each([1, 2, 3, 4, 5] as const)(
    "grade %i: returns exactly 10 questions, all at the requested grade",
    (grade) => {
      const session = createSession(grade, 42);
      expect(session.grade).toBe(grade);
      expect(session.questions).toHaveLength(10);
      for (const question of session.questions) {
        expect(question.grade).toBe(grade);
      }
    },
  );

  it("is deterministic for the same (grade, seed)", () => {
    const a = createSession(4, 99);
    const b = createSession(4, 99);
    expect(a).toEqual(b);
  });
});

describe("createMasterySignal", () => {
  it("produces the expected shape", () => {
    const question = numberSenseRomanNumeralsPlugin.generateQuestion(1, 1);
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
    const question = numberSenseRomanNumeralsPlugin.generateQuestion(1, 1);
    const signal = createMasterySignal(question, true, 1500, 1_700_000_000_000);
    expect(signal).not.toHaveProperty("endReason");
  });

  it("includes endReason when provided", () => {
    const question = numberSenseRomanNumeralsPlugin.generateQuestion(1, 1);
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
    const result = validatePluginRegistry([numberSenseRomanNumeralsPlugin], competencies);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });
});
