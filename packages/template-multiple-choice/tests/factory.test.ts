import { describe, expect, it } from "vitest";

import { createMultipleChoicePlugin } from "../src/factory.js";
import type { MultipleChoiceTemplateConfig } from "../src/types.js";

const config: MultipleChoiceTemplateConfig = {
  pluginId: "test-multiple-choice",
  competencyId: "math.test.multiple-choice",
  bank: [
    {
      grade: 1,
      en: { prompt: "What is 1 + 1?", options: ["1", "2", "3"], correctIndex: 1 },
      fr: { prompt: "Combien font 1 + 1 ?", options: ["1", "2", "3"], correctIndex: 1 },
    },
    {
      grade: 2,
      en: { prompt: "What is 2 + 2?", options: ["3", "4", "5"], correctIndex: 1 },
      fr: { prompt: "Combien font 2 + 2 ?", options: ["3", "4", "5"], correctIndex: 1 },
    },
  ],
};

describe("createMultipleChoicePlugin", () => {
  const { plugin, createSession, createMasterySignal } = createMultipleChoicePlugin(config);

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
    it("resolves both en and fr for every bank entry option order", () => {
      for (let seed = 0; seed < 50; seed++) {
        const question = plugin.generateQuestion(1, seed);
        expect(question.en.options).toHaveLength(question.fr.options.length);
        expect(question.en.options.map((o) => o.id)).toEqual(question.fr.options.map((o) => o.id));
      }
    });
  });

  describe("validateAnswer", () => {
    it("is correct iff the answer matches the shuffled correct option id, tracked by id not position", () => {
      for (let seed = 0; seed < 50; seed++) {
        const question = plugin.generateQuestion(1, seed);
        expect(plugin.validateAnswer(question, question.correctOptionId)).toEqual({
          correct: true,
        });
        const wrong = question.en.options.find((o) => o.id !== question.correctOptionId)!;
        expect(plugin.validateAnswer(question, wrong.id)).toEqual({ correct: false });
      }
    });
  });

  describe("toPresentation", () => {
    it("returns a choice presentation using the English content", () => {
      const question = plugin.generateQuestion(1, 1);
      const result = plugin.toPresentation!(question);
      expect(result).toEqual({
        presentation: {
          kind: "choice",
          prompt: question.en.prompt,
          options: question.en.options,
        },
        correctAnswer: question.correctOptionId,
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
