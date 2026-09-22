import { describe, expect, it } from "vitest";

import { createTrueFalsePlugin } from "../src/factory.js";
import type { TrueFalseTemplateConfig } from "../src/types.js";

const config: TrueFalseTemplateConfig = {
  pluginId: "test-true-false",
  competencyId: "math.test.true-false",
  bank: [
    {
      grade: 1,
      en: { statement: "2 + 2 = 4", isTrue: true },
      fr: { statement: "2 + 2 = 4", isTrue: true },
    },
    {
      grade: 1,
      en: { statement: "2 + 2 = 5", isTrue: false },
      fr: { statement: "2 + 2 = 5", isTrue: false },
    },
    {
      grade: 2,
      en: { statement: "10 is even", isTrue: true },
      fr: { statement: "10 est pair", isTrue: true },
    },
  ],
};

describe("createTrueFalsePlugin", () => {
  const { plugin, createSession, createMasterySignal } = createTrueFalsePlugin(config);

  describe("determinism", () => {
    it("same (grade, seed) returns a deep-equal question", () => {
      const a = plugin.generateQuestion(1, 42);
      const b = plugin.generateQuestion(1, 42);
      expect(a).toEqual(b);
    });
  });

  describe("grade validity", () => {
    it("throws for a grade with no bank entries", () => {
      expect(() => plugin.generateQuestion(3, 1)).toThrow(/no content bank entries/);
    });

    it.each([0, 6, 2.5, NaN])("throws for out-of-range grade %s", (grade) => {
      expect(() => plugin.generateQuestion(grade, 1)).toThrow(/invalid grade/);
    });
  });

  describe("competencyIds", () => {
    it("trains exactly the configured competency", () => {
      expect(plugin.competencyIds).toEqual([config.competencyId]);
    });
  });

  describe("createSession", () => {
    it("returns exactly 10 questions, all at the requested grade", () => {
      const session = createSession(1, 7);
      expect(session.questions).toHaveLength(10);
      for (const question of session.questions) {
        expect(question.grade).toBe(1);
      }
    });

    it("is deterministic for the same (grade, seed)", () => {
      expect(createSession(2, 99)).toEqual(createSession(2, 99));
    });
  });

  describe("bilingual content", () => {
    it("resolves both en and fr statements", () => {
      const question = plugin.generateQuestion(2, 1);
      expect(question.en.statement).toBe("10 is even");
      expect(question.fr.statement).toBe("10 est pair");
    });
  });

  describe("validateAnswer", () => {
    it("both a true and a false bank entry are handled correctly", () => {
      let sawTrue = false;
      let sawFalse = false;
      for (let seed = 0; seed < 50; seed++) {
        const question = plugin.generateQuestion(1, seed);
        sawTrue ||= question.isTrue;
        sawFalse ||= !question.isTrue;
        expect(plugin.validateAnswer(question, question.isTrue ? "true" : "false")).toEqual({
          correct: true,
        });
        expect(plugin.validateAnswer(question, question.isTrue ? "false" : "true")).toEqual({
          correct: false,
        });
      }
      expect(sawTrue).toBe(true);
      expect(sawFalse).toBe(true);
    });
  });

  describe("toPresentation", () => {
    it("returns a 2-option choice presentation, correctAnswer matching either truth value", () => {
      let sawTrue = false;
      let sawFalse = false;
      for (let seed = 0; seed < 50; seed++) {
        const question = plugin.generateQuestion(1, seed);
        const result = plugin.toPresentation!(question);
        expect(result).toEqual({
          presentation: {
            kind: "choice",
            prompt: question.en.statement,
            options: [
              { id: "true", label: "True" },
              { id: "false", label: "False" },
            ],
          },
          correctAnswer: question.isTrue ? "true" : "false",
        });
        sawTrue ||= result.correctAnswer === "true";
        sawFalse ||= result.correctAnswer === "false";
      }
      expect(sawTrue).toBe(true);
      expect(sawFalse).toBe(true);
    });
  });

  describe("createMasterySignal", () => {
    it("produces the shared MasterySignal shape", () => {
      const question = plugin.generateQuestion(1, 1);
      const timestamp = 1_700_000_000_000;
      const signal = createMasterySignal(question, true, 1200, timestamp);
      expect(signal).toEqual({
        competencyId: config.competencyId,
        grade: 1,
        correct: true,
        timeMs: 1200,
        timestamp,
        questionId: question.id,
      });
    });

    it("includes endReason when provided", () => {
      const question = plugin.generateQuestion(1, 1);
      const signal = createMasterySignal(question, false, 500, 1_700_000_000_000, "timeout");
      expect(signal.endReason).toBe("timeout");
    });
  });
});
