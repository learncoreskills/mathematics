import { describe, expect, it } from "vitest";

import { createMatchingPlugin } from "../src/factory.js";
import type { MatchingAnswer, MatchingTemplateConfig } from "../src/types.js";

const config: MatchingTemplateConfig = {
  pluginId: "test-matching",
  competencyId: "math.test.matching",
  bank: [
    {
      grade: 1,
      en: {
        pairs: [
          { left: "1", right: "one" },
          { left: "2", right: "two" },
          { left: "3", right: "three" },
        ],
      },
      fr: {
        pairs: [
          { left: "1", right: "un" },
          { left: "2", right: "deux" },
          { left: "3", right: "trois" },
        ],
      },
    },
    {
      grade: 2,
      en: { pairs: [{ left: "a", right: "A" }, { left: "b", right: "B" }] },
      fr: { pairs: [{ left: "a", right: "A" }, { left: "b", right: "B" }] },
    },
  ],
};

const { plugin, createSession, createMasterySignal } = createMatchingPlugin(config);

function correctAnswerFor(question: ReturnType<typeof plugin.generateQuestion>): MatchingAnswer {
  const answer: MatchingAnswer = {};
  for (const pair of question.en.pairs) {
    answer[pair.left.id] = pair.correctRightId;
  }
  return answer;
}

describe("createMatchingPlugin", () => {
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
    it("has >=2 pairs, shares left/right ids across locales, and matches shuffle order", () => {
      const question = plugin.generateQuestion(1, 1);
      expect(question.en.pairs.length).toBeGreaterThanOrEqual(2);
      expect(question.en.pairs.length).toBe(question.fr.pairs.length);

      const enLeftIds = question.en.pairs.map((p) => p.left.id);
      const frLeftIds = question.fr.pairs.map((p) => p.left.id);
      expect(enLeftIds).toEqual(frLeftIds);

      const enRightOrder = question.en.pairs[0]!.rightOptions.map((o) => o.id);
      const frRightOrder = question.fr.pairs[0]!.rightOptions.map((o) => o.id);
      expect(enRightOrder).toEqual(frRightOrder);
    });

    it("French labels differ from English for the same pair", () => {
      const question = plugin.generateQuestion(1, 1);
      const en1 = question.en.pairs.find((p) => p.left.label === "1")!;
      const fr1 = question.fr.pairs.find((p) => p.left.label === "1")!;
      const enLabel = en1.rightOptions.find((o) => o.id === en1.correctRightId)!.label;
      const frLabel = fr1.rightOptions.find((o) => o.id === fr1.correctRightId)!.label;
      expect(enLabel).toBe("one");
      expect(frLabel).toBe("un");
    });
  });

  describe("validateAnswer", () => {
    it("correct iff every left id maps to its paired right id", () => {
      for (let seed = 0; seed < 50; seed++) {
        const question = plugin.generateQuestion(1, seed);
        const correctAnswer = correctAnswerFor(question);
        expect(plugin.validateAnswer(question, correctAnswer)).toEqual({ correct: true });
      }
    });

    it("incorrect if any single pair is wrong", () => {
      const question = plugin.generateQuestion(1, 1);
      const correctAnswer = correctAnswerFor(question);
      const firstLeftId = question.en.pairs[0]!.left.id;
      const wrongRightId = question.en.pairs.find((p) => p.left.id !== firstLeftId)!.correctRightId;
      const wrongAnswer: MatchingAnswer = { ...correctAnswer, [firstLeftId]: wrongRightId };
      expect(plugin.validateAnswer(question, wrongAnswer)).toEqual({ correct: false });
    });

    it("incorrect if a left id is missing from the answer", () => {
      const question = plugin.generateQuestion(1, 1);
      const correctAnswer = correctAnswerFor(question);
      const partial = { ...correctAnswer };
      delete partial[question.en.pairs[0]!.left.id];
      expect(plugin.validateAnswer(question, partial)).toEqual({ correct: false });
    });
  });

  describe("toPresentation", () => {
    it("returns a choice presentation for the first pair", () => {
      const question = plugin.generateQuestion(1, 1);
      const result = plugin.toPresentation!(question);
      const firstPair = question.en.pairs[0]!;
      expect(result).toEqual({
        presentation: {
          kind: "choice",
          prompt: firstPair.left.label,
          options: firstPair.rightOptions,
        },
        correctAnswer: firstPair.correctRightId,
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
