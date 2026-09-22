import { describe, expect, it } from "vitest";

import { createFillInBlankPlugin } from "../src/factory.js";
import type { FillInBlankTemplateConfig } from "../src/types.js";

const config: FillInBlankTemplateConfig = {
  pluginId: "test-fill-in-blank",
  competencyId: "math.test.fill-in-blank",
  bank: [
    {
      grade: 1,
      en: { promptWithBlank: "2 + 2 = ___", answer: "4" },
      fr: { promptWithBlank: "2 + 2 = ___", answer: "4" },
    },
    {
      grade: 2,
      en: { promptWithBlank: "The shape with 3 sides is a ___", answer: "triangle" },
      fr: { promptWithBlank: "La forme à 3 côtés est un ___", answer: "triangle" },
    },
    {
      grade: 3,
      en: { promptWithBlank: "A group of ten is called a ___", answer: "ten" },
      fr: { promptWithBlank: "Un groupe de dix s'appelle une ___", answer: "dizaine" },
    },
  ],
};

describe("createFillInBlankPlugin", () => {
  const { plugin, createSession, createMasterySignal } = createFillInBlankPlugin(config);

  describe("determinism", () => {
    it("same (grade, seed) returns a deep-equal question", () => {
      const a = plugin.generateQuestion(1, 42);
      const b = plugin.generateQuestion(1, 42);
      expect(a).toEqual(b);
    });
  });

  describe("grade validity", () => {
    it("throws for a grade with no bank entries", () => {
      expect(() => plugin.generateQuestion(4, 1)).toThrow(/no content bank entries/);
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
    it("resolves both en and fr prompts/answers", () => {
      const question = plugin.generateQuestion(2, 1);
      expect(question.en.answer).toBe("triangle");
      expect(question.fr.promptWithBlank).toContain("côtés");
    });
  });

  describe("validateAnswer", () => {
    it("case-insensitive, trimmed exact match against the English answer", () => {
      const question = plugin.generateQuestion(2, 1);
      expect(plugin.validateAnswer(question, "triangle")).toEqual({ correct: true });
      expect(plugin.validateAnswer(question, "  Triangle  ")).toEqual({ correct: true });
      expect(plugin.validateAnswer(question, "square")).toEqual({ correct: false });
    });

    it("also accepts the French answer, since validateAnswer has no locale parameter", () => {
      const question = plugin.generateQuestion(3, 1);
      expect(question.en.answer).not.toBe(question.fr.answer);
      expect(plugin.validateAnswer(question, question.fr.answer)).toEqual({ correct: true });
      expect(plugin.validateAnswer(question, question.en.answer)).toEqual({ correct: true });
      expect(plugin.validateAnswer(question, "not-an-answer")).toEqual({ correct: false });
    });
  });

  describe("toPresentation", () => {
    it("returns an equation-shaped presentation using the English prompt/answer", () => {
      const question = plugin.generateQuestion(1, 1);
      const result = plugin.toPresentation!(question);
      expect(result).toEqual({
        presentation: { kind: "equation", equation: question.en.promptWithBlank },
        correctAnswer: question.en.answer,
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
