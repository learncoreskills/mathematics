import { describe, expect, it } from "vitest";

import { createNumericAnswerPlugin } from "../src/factory.js";
import type { NumericAnswerTemplateConfig } from "../src/types.js";

const config: NumericAnswerTemplateConfig = {
  pluginId: "test-numeric-answer",
  competencyId: "math.test.numeric-answer",
  bank: [
    { grade: 1, en: { prompt: "What is 2 + 2?" }, fr: { prompt: "Combien font 2 + 2 ?" }, correctValue: 4 },
    { grade: 2, en: { prompt: "What is 10 - 3?" }, fr: { prompt: "Combien font 10 - 3 ?" }, correctValue: 7 },
  ],
};

describe("createNumericAnswerPlugin", () => {
  const { plugin, createSession, createMasterySignal } = createNumericAnswerPlugin(config);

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
    it("resolves both en and fr prompts, with a language-independent correctValue", () => {
      const question = plugin.generateQuestion(2, 1);
      expect(question.en.prompt).toBe("What is 10 - 3?");
      expect(question.fr.prompt).toBe("Combien font 10 - 3 ?");
      expect(question.correctValue).toBe(7);
    });
  });

  describe("validateAnswer", () => {
    it("is an exact numeric match", () => {
      const question = plugin.generateQuestion(1, 1);
      expect(plugin.validateAnswer(question, 4)).toEqual({ correct: true });
      expect(plugin.validateAnswer(question, 5)).toEqual({ correct: false });
    });
  });

  describe("toPresentation", () => {
    it("returns an equation-shaped presentation using the English prompt", () => {
      const question = plugin.generateQuestion(1, 1);
      const result = plugin.toPresentation!(question);
      expect(result).toEqual({
        presentation: { kind: "equation", equation: question.en.prompt },
        correctAnswer: question.correctValue,
      });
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
