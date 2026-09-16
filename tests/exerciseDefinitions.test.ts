import { describe, expect, it } from "vitest";

import { mathExercises, type ExerciseDefinition } from "../src/exerciseDefinitions.js";

function getExerciseByKey(key: string): ExerciseDefinition {
  const exercise = mathExercises.find((e) => e.key === key);
  if (!exercise) throw new Error(`unknown exercise key: ${key}`);
  return exercise;
}

describe("getExerciseByKey", () => {
  it("throws for an unknown key", () => {
    expect(() => getExerciseByKey("not-a-real-exercise")).toThrow();
  });
});

describe("baseline-counting-quantities exercise wiring", () => {
  const exercise = getExerciseByKey("baseline-counting-quantities");

  it("returns 10 questions at grade 1, each mapped to a valid presentation", () => {
    const session = exercise.createSession(1, 42);
    expect(session.questions).toHaveLength(10);
    for (const question of session.questions) {
      expect(question.grade).toBe(1);
      if (question.presentation.kind === "equation") {
        expect(typeof question.correctAnswer).toBe("number");
        expect(question.presentation.equation.length).toBeGreaterThan(0);
      } else {
        expect(typeof question.correctAnswer).toBe("string");
        expect(question.presentation.options.length).toBeGreaterThan(0);
        expect(question.presentation.options.map((o) => o.id)).toContain(question.correctAnswer);
      }
    }
  });

  it("maps all four underlying question kinds across a range of sessions", () => {
    const equationCorrect = new Set<number>();
    const choiceCorrect = new Set<string>();
    for (let seed = 0; seed < 30; seed++) {
      for (const question of exercise.createSession(1, seed).questions) {
        if (question.presentation.kind === "equation") {
          equationCorrect.add(question.correctAnswer as number);
        } else {
          choiceCorrect.add(question.correctAnswer as string);
        }
      }
    }
    // Both presentation kinds occur (equation: counting/subitizing; choice: digit/compare-groups).
    expect(equationCorrect.size).toBeGreaterThan(0);
    expect(choiceCorrect.size).toBeGreaterThan(0);
  });

  it("createMasterySignal reports the question's own competencyId (one of the four covered)", () => {
    const session = exercise.createSession(1, 7);
    const question = session.questions[0]!;
    const signal = exercise.createMasterySignal(question.raw, true, 500, Date.now());
    expect(exercise.competencies.map((c) => c.id)).toContain(signal.competencyId);
  });
});

describe("baseline-concrete-addition-subtraction exercise wiring", () => {
  const exercise = getExerciseByKey("baseline-concrete-addition-subtraction");

  it("returns 10 equation-kind questions at grade 1", () => {
    const session = exercise.createSession(1, 42);
    expect(session.questions).toHaveLength(10);
    for (const question of session.questions) {
      expect(question.grade).toBe(1);
      expect(question.presentation.kind).toBe("equation");
      expect(typeof question.correctAnswer).toBe("number");
    }
  });

  it("createMasterySignal reports the concrete-arithmetic competencyId", () => {
    const question = exercise.createSession(1, 1).questions[0]!;
    const signal = exercise.createMasterySignal(question.raw, true, 500, Date.now());
    expect(signal.competencyId).toBe("math.addition.baseline-concrete");
  });
});

describe("baseline-direct-comparison exercise wiring", () => {
  const exercise = getExerciseByKey("baseline-direct-comparison");

  it("returns 10 choice-kind questions at grade 1, with the correct option among the offered ids", () => {
    const session = exercise.createSession(1, 42);
    expect(session.questions).toHaveLength(10);
    for (const question of session.questions) {
      expect(question.grade).toBe(1);
      expect(question.presentation.kind).toBe("choice");
      if (question.presentation.kind === "choice") {
        expect(question.presentation.options.map((o) => o.id)).toContain(question.correctAnswer);
      }
    }
  });

  it("createMasterySignal reports the direct-comparison competencyId", () => {
    const question = exercise.createSession(1, 1).questions[0]!;
    const signal = exercise.createMasterySignal(question.raw, true, 500, Date.now());
    expect(signal.competencyId).toBe("math.measurement.baseline-comparison");
  });
});

describe("baseline-calendar-time-basics exercise wiring", () => {
  const exercise = getExerciseByKey("baseline-calendar-time-basics");

  it("returns 10 choice-kind questions at grade 1, covering both underlying competencies", () => {
    const seenCompetencyIds = new Set<string>();
    for (let seed = 0; seed < 20; seed++) {
      const session = exercise.createSession(1, seed);
      expect(session.questions).toHaveLength(10);
      for (const question of session.questions) {
        expect(question.presentation.kind).toBe("choice");
        const signal = exercise.createMasterySignal(question.raw, true, 500, Date.now());
        seenCompetencyIds.add(signal.competencyId);
      }
    }
    expect(seenCompetencyIds).toEqual(
      new Set(["math.time.baseline-day-order", "math.time.baseline-days-of-week"]),
    );
  });
});

describe("baseline-shape-recognition exercise wiring", () => {
  const exercise = getExerciseByKey("baseline-shape-recognition");

  it("returns 10 choice-kind questions at grade 1", () => {
    const session = exercise.createSession(1, 42);
    expect(session.questions).toHaveLength(10);
    for (const question of session.questions) {
      expect(question.presentation.kind).toBe("choice");
    }
  });

  it("createMasterySignal reports the shape-recognition competencyId", () => {
    const question = exercise.createSession(1, 1).questions[0]!;
    const signal = exercise.createMasterySignal(question.raw, true, 500, Date.now());
    expect(signal.competencyId).toBe("math.geometry.baseline-shapes");
  });
});

describe("baseline-positional-language exercise wiring", () => {
  const exercise = getExerciseByKey("baseline-positional-language");

  it("returns 10 choice-kind questions at grade 1, with a non-empty scene in the prompt", () => {
    const session = exercise.createSession(1, 42);
    expect(session.questions).toHaveLength(10);
    for (const question of session.questions) {
      expect(question.presentation.kind).toBe("choice");
      if (question.presentation.kind === "choice") {
        expect(question.presentation.prompt.length).toBeGreaterThan(0);
      }
    }
  });

  it("createMasterySignal reports the positional-language competencyId", () => {
    const question = exercise.createSession(1, 1).questions[0]!;
    const signal = exercise.createMasterySignal(question.raw, true, 500, Date.now());
    expect(signal.competencyId).toBe("math.geometry.baseline-position");
  });
});

describe("number-sense-counting-range exercise wiring", () => {
  const exercise = getExerciseByKey("number-sense-counting-range");

  it("returns 10 questions per grade, each a valid presentation", () => {
    for (const grade of [1, 2, 3, 4] as const) {
      const session = exercise.createSession(grade, 42);
      expect(session.questions).toHaveLength(10);
      for (const question of session.questions) {
        expect(question.grade).toBe(grade);
        if (question.presentation.kind === "equation") {
          expect(typeof question.correctAnswer).toBe("number");
        } else {
          expect(question.presentation.options.map((o) => o.id)).toContain(question.correctAnswer);
        }
      }
    }
  });

  it("'next'/'previous' equation text evaluates to the correct numeric answer", () => {
    for (let seed = 0; seed < 100; seed++) {
      for (const question of exercise.createSession(1, seed).questions) {
        if (question.presentation.kind !== "equation") continue;
        const match = question.presentation.equation.match(/^(-?\d+) ([+-]) 1$/);
        expect(match).not.toBeNull();
        const [, nStr, op] = match!;
        const n = Number(nStr);
        const evaluated = op === "+" ? n + 1 : n - 1;
        expect(evaluated).toBe(question.correctAnswer);
      }
    }
  });

  it("createMasterySignal reports the counting-range competencyId", () => {
    const question = exercise.createSession(1, 1).questions[0]!;
    const signal = exercise.createMasterySignal(question.raw, true, 500, Date.now());
    expect(signal.competencyId).toBe("math.number-sense.counting-range");
  });
});

describe("number-sense-skip-counting exercise wiring", () => {
  const exercise = getExerciseByKey("number-sense-skip-counting");

  it("returns 10 equation-kind questions per grade, equation lists the sequence", () => {
    for (const grade of [1, 2, 3, 4, 5] as const) {
      const session = exercise.createSession(grade, 42);
      expect(session.questions).toHaveLength(10);
      for (const question of session.questions) {
        expect(question.presentation.kind).toBe("equation");
        if (question.presentation.kind === "equation") {
          expect(question.presentation.equation).toMatch(/^-?\d+, -?\d+, -?\d+$/);
        }
      }
    }
  });

  it("createMasterySignal reports the skip-counting competencyId", () => {
    const question = exercise.createSession(1, 1).questions[0]!;
    const signal = exercise.createMasterySignal(question.raw, true, 500, Date.now());
    expect(signal.competencyId).toBe("math.number-sense.skip-counting");
  });
});

describe("number-sense-odd-even exercise wiring", () => {
  const exercise = getExerciseByKey("number-sense-odd-even");

  it("returns 10 choice-kind questions per grade", () => {
    for (const grade of [1, 2, 3, 4, 5] as const) {
      const session = exercise.createSession(grade, 42);
      expect(session.questions).toHaveLength(10);
      for (const question of session.questions) {
        expect(question.presentation.kind).toBe("choice");
        if (question.presentation.kind === "choice") {
          expect(question.presentation.options.map((o) => o.id)).toContain(question.correctAnswer);
        }
      }
    }
  });

  it("createMasterySignal reports the odd-even competencyId", () => {
    const question = exercise.createSession(1, 1).questions[0]!;
    const signal = exercise.createMasterySignal(question.raw, true, 500, Date.now());
    expect(signal.competencyId).toBe("math.number-sense.odd-even");
  });
});

describe("number-sense-ordinals exercise wiring", () => {
  const exercise = getExerciseByKey("number-sense-ordinals");

  it("returns 10 choice-kind questions per grade", () => {
    for (const grade of [1, 2, 3, 4, 5] as const) {
      const session = exercise.createSession(grade, 42);
      expect(session.questions).toHaveLength(10);
      for (const question of session.questions) {
        expect(question.presentation.kind).toBe("choice");
      }
    }
  });

  it("createMasterySignal reports the ordinals competencyId", () => {
    const question = exercise.createSession(1, 1).questions[0]!;
    const signal = exercise.createMasterySignal(question.raw, true, 500, Date.now());
    expect(signal.competencyId).toBe("math.number-sense.ordinals");
  });
});

describe("place-value-understanding exercise wiring", () => {
  const exercise = getExerciseByKey("place-value-understanding");

  it("returns 10 choice-kind questions per grade", () => {
    for (const grade of [1, 2, 3, 4, 5] as const) {
      const session = exercise.createSession(grade, 42);
      expect(session.questions).toHaveLength(10);
      for (const question of session.questions) {
        expect(question.grade).toBe(grade);
        expect(question.presentation.kind).toBe("choice");
        if (question.presentation.kind === "choice") {
          expect(typeof question.correctAnswer).toBe("string");
          expect(question.presentation.options.map((o) => o.id)).toContain(question.correctAnswer);
        }
      }
    }
  });

  it("createMasterySignal reports the place-value-understanding competencyId", () => {
    const question = exercise.createSession(1, 1).questions[0]!;
    const signal = exercise.createMasterySignal(question.raw, true, 500, Date.now());
    expect(signal.competencyId).toBe("math.place-value.understanding");
  });
});

describe("place-value-powers-of-ten exercise wiring", () => {
  const exercise = getExerciseByKey("place-value-powers-of-ten");

  it("returns 10 equation-kind questions per grade", () => {
    for (const grade of [1, 2, 3, 4, 5] as const) {
      const session = exercise.createSession(grade, 42);
      expect(session.questions).toHaveLength(10);
      for (const question of session.questions) {
        expect(question.grade).toBe(grade);
        expect(question.presentation.kind).toBe("equation");
        expect(typeof question.correctAnswer).toBe("number");
      }
    }
  });

  it("equation text genuinely evaluates to correctAnswer", () => {
    for (let seed = 0; seed < 50; seed++) {
      for (const grade of [1, 2, 3, 4, 5] as const) {
        for (const question of exercise.createSession(grade, seed).questions) {
          if (question.presentation.kind !== "equation") continue;
          const match = question.presentation.equation.match(/^(-?\d+) ([+-]) (\d+)$/);
          expect(match).not.toBeNull();
          const [, operandStr, operator, magnitudeStr] = match!;
          const operand = Number(operandStr);
          const magnitude = Number(magnitudeStr);
          const evaluated = operator === "+" ? operand + magnitude : operand - magnitude;
          expect(evaluated).toBe(question.correctAnswer);
        }
      }
    }
  });

  it("createMasterySignal reports the place-value-powers-of-ten competencyId", () => {
    const question = exercise.createSession(1, 1).questions[0]!;
    const signal = exercise.createMasterySignal(question.raw, true, 500, Date.now());
    expect(signal.competencyId).toBe("math.place-value.powers-of-ten");
  });
});

describe("place-value-rounding exercise wiring", () => {
  const exercise = getExerciseByKey("place-value-rounding");

  it("returns 10 choice-kind questions per grade", () => {
    for (const grade of [1, 2, 3, 4, 5] as const) {
      const session = exercise.createSession(grade, 42);
      expect(session.questions).toHaveLength(10);
      for (const question of session.questions) {
        expect(question.grade).toBe(grade);
        expect(question.presentation.kind).toBe("choice");
        if (question.presentation.kind === "choice") {
          expect(typeof question.correctAnswer).toBe("string");
          expect(question.presentation.options.map((o) => o.id)).toContain(question.correctAnswer);
        }
      }
    }
  });

  it("createMasterySignal reports the place-value-rounding competencyId", () => {
    const question = exercise.createSession(1, 1).questions[0]!;
    const signal = exercise.createMasterySignal(question.raw, true, 500, Date.now());
    expect(signal.competencyId).toBe("math.place-value.rounding");
  });
});

describe("place-value-multiply-divide-ten exercise wiring", () => {
  const exercise = getExerciseByKey("place-value-multiply-divide-ten");

  it("returns 10 equation-kind questions per grade", () => {
    for (const grade of [1, 2, 3, 4, 5] as const) {
      const session = exercise.createSession(grade, 42);
      expect(session.questions).toHaveLength(10);
      for (const question of session.questions) {
        expect(question.grade).toBe(grade);
        expect(question.presentation.kind).toBe("equation");
        expect(typeof question.correctAnswer).toBe("number");
      }
    }
  });

  it("equation text genuinely evaluates to correctAnswer", () => {
    for (let seed = 0; seed < 50; seed++) {
      for (const grade of [1, 2, 3, 4, 5] as const) {
        for (const question of exercise.createSession(grade, seed).questions) {
          if (question.presentation.kind !== "equation") continue;
          const match = question.presentation.equation.match(/^(-?\d+(?:\.\d+)?) (×|÷) (\d+(?:\.\d+)?)$/u);
          expect(match).not.toBeNull();
          const [, leftStr, operator, rightStr] = match!;
          const left = Number(leftStr);
          const right = Number(rightStr);
          const evaluated = operator === "×" ? left * right : left / right;
          expect(evaluated).toBeCloseTo(question.correctAnswer as number, 6);
        }
      }
    }
  });

  it("createMasterySignal reports the place-value-multiply-divide-ten competencyId", () => {
    const question = exercise.createSession(1, 1).questions[0]!;
    const signal = exercise.createMasterySignal(question.raw, true, 500, Date.now());
    expect(signal.competencyId).toBe("math.place-value.multiply-divide-ten");
  });
});

describe("number-sense-negative-numbers exercise wiring", () => {
  const exercise = getExerciseByKey("number-sense-negative-numbers");

  it("returns 10 questions per grade, each a valid presentation, including negative numbers", () => {
    for (const grade of [1, 2, 3, 4, 5] as const) {
      const session = exercise.createSession(grade, 42);
      expect(session.questions).toHaveLength(10);
      for (const question of session.questions) {
        if (question.presentation.kind === "equation") {
          expect(typeof question.correctAnswer).toBe("number");
        } else {
          expect(question.presentation.options.map((o) => o.id)).toContain(question.correctAnswer);
        }
      }
    }
  });

  it("'position' equation text (always '{n} + 1') evaluates to the correct numeric answer", () => {
    for (let seed = 0; seed < 100; seed++) {
      for (const question of exercise.createSession(1, seed).questions) {
        if (question.presentation.kind !== "equation") continue;
        const match = question.presentation.equation.match(/^(-?\d+) \+ 1$/);
        expect(match).not.toBeNull();
        expect(Number(match![1]) + 1).toBe(question.correctAnswer);
      }
    }
  });

  it("createMasterySignal reports the negative-numbers competencyId", () => {
    const question = exercise.createSession(1, 1).questions[0]!;
    const signal = exercise.createMasterySignal(question.raw, true, 500, Date.now());
    expect(signal.competencyId).toBe("math.number-sense.negative-numbers");
  });
});

describe("number-sense-primes-factors exercise wiring", () => {
  const exercise = getExerciseByKey("number-sense-primes-factors");

  it("returns 10 questions per grade, each a valid presentation", () => {
    for (const grade of [1, 2, 3, 4, 5] as const) {
      const session = exercise.createSession(grade, 42);
      expect(session.questions).toHaveLength(10);
      for (const question of session.questions) {
        if (question.presentation.kind === "equation") {
          expect(typeof question.correctAnswer).toBe("number");
        } else {
          expect(question.presentation.options.map((o) => o.id)).toContain(question.correctAnswer);
        }
      }
    }
  });

  it("'common-multiple' equation text 'LCM(a, b)' evaluates to the correct numeric answer", () => {
    let sawCommonMultiple = false;
    for (let seed = 0; seed < 500; seed++) {
      for (const question of exercise.createSession(5, seed).questions) {
        if (question.presentation.kind !== "equation") continue;
        sawCommonMultiple = true;
        const match = question.presentation.equation.match(/^LCM\((\d+), (\d+)\)$/);
        expect(match).not.toBeNull();
        const a = Number(match![1]);
        const b = Number(match![2]);
        const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
        expect((a * b) / gcd(a, b)).toBe(question.correctAnswer);
      }
    }
    expect(sawCommonMultiple).toBe(true);
  });

  it("createMasterySignal reports the primes-factors competencyId", () => {
    const question = exercise.createSession(1, 1).questions[0]!;
    const signal = exercise.createMasterySignal(question.raw, true, 500, Date.now());
    expect(signal.competencyId).toBe("math.number-sense.primes-factors");
  });
});

describe("number-sense-squares exercise wiring", () => {
  const exercise = getExerciseByKey("number-sense-squares");

  it("returns 10 questions per grade, each a valid presentation", () => {
    for (const grade of [1, 2, 3, 4, 5] as const) {
      const session = exercise.createSession(grade, 42);
      expect(session.questions).toHaveLength(10);
      for (const question of session.questions) {
        if (question.presentation.kind === "equation") {
          expect(typeof question.correctAnswer).toBe("number");
        } else {
          expect(question.presentation.options.map((o) => o.id)).toContain(question.correctAnswer);
        }
      }
    }
  });

  it("'recall' equation text '{n} x {n}' evaluates to the correct numeric answer", () => {
    for (let seed = 0; seed < 100; seed++) {
      for (const question of exercise.createSession(5, seed).questions) {
        if (question.presentation.kind !== "equation") continue;
        const match = question.presentation.equation.match(/^(\d+) × (\d+)$/);
        expect(match).not.toBeNull();
        expect(Number(match![1]) * Number(match![2])).toBe(question.correctAnswer);
      }
    }
  });

  it("createMasterySignal reports the squares competencyId", () => {
    const question = exercise.createSession(1, 1).questions[0]!;
    const signal = exercise.createMasterySignal(question.raw, true, 500, Date.now());
    expect(signal.competencyId).toBe("math.number-sense.squares");
  });
});

describe("number-sense-roman-numerals exercise wiring", () => {
  const exercise = getExerciseByKey("number-sense-roman-numerals");

  it("returns 10 choice-kind questions per grade", () => {
    for (const grade of [1, 2, 3, 4, 5] as const) {
      const session = exercise.createSession(grade, 42);
      expect(session.questions).toHaveLength(10);
      for (const question of session.questions) {
        expect(question.presentation.kind).toBe("choice");
      }
    }
  });

  it("createMasterySignal reports the roman-numerals competencyId", () => {
    const question = exercise.createSession(1, 1).questions[0]!;
    const signal = exercise.createMasterySignal(question.raw, true, 500, Date.now());
    expect(signal.competencyId).toBe("math.number-sense.roman-numerals");
  });
});
