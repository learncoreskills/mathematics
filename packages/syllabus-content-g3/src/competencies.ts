import type { Competency } from "@learncoreskills/competency-model";

/**
 * 031-syllabus-activities-coverage, Sub-phase 3.G3: one `Competency` per T008-listed uncovered
 * `mathematics.G3.<index>` syllabus bullet. Every entry here is `targetGrade: 3` with
 * `gradeCount >= 2` (Constitution Principle III / FR-004 — no baseline exemption at this tier).
 * `frameworkSkillId` is the exact `mathematics.G3.<index>` linkage back to `skillsReference.ts`,
 * per data-model.md. `mathematics.G3.1` (powers-of-ten place value) is already covered by a
 * pre-existing competency in `curriculum.ts` and is intentionally absent from this list.
 */

export const readsWritesOrdersTo10000Competency: Competency = {
  id: "math.number-sense.reads-writes-orders-to-10000",
  nameKey: "competency.math.number-sense.reads-writes-orders-to-10000.name",
  descriptionKey: "competency.math.number-sense.reads-writes-orders-to-10000.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.0",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.number-sense.reads-writes-orders-to-10000" }],
};

export const addSubtractThreeDigitColumnsCompetency: Competency = {
  id: "math.addition.add-subtract-three-digit-columns",
  nameKey: "competency.math.addition.add-subtract-three-digit-columns.name",
  descriptionKey: "competency.math.addition.add-subtract-three-digit-columns.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.2",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.addition.add-subtract-three-digit-columns" }],
};

export const checksSubtractionWithInverseAdditionCompetency: Competency = {
  id: "math.mathematical-reasoning.checks-subtraction-with-inverse-addition",
  nameKey:
    "competency.math.mathematical-reasoning.checks-subtraction-with-inverse-addition.name",
  descriptionKey:
    "competency.math.mathematical-reasoning.checks-subtraction-with-inverse-addition.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.3",
  prerequisiteIds: [],
  scoreInputs: [
    {
      kind: "activity",
      id: "math.mathematical-reasoning.checks-subtraction-with-inverse-addition",
    },
  ],
};

export const timesTables348Competency: Competency = {
  id: "math.multiplication.times-tables-3-4-8",
  nameKey: "competency.math.multiplication.times-tables-3-4-8.name",
  descriptionKey: "competency.math.multiplication.times-tables-3-4-8.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.4",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.multiplication.times-tables-3-4-8" }],
};

export const multipliesTwoDigitByOneDigitWrittenCompetency: Competency = {
  id: "math.multiplication.multiplies-two-digit-by-one-digit-written",
  nameKey: "competency.math.multiplication.multiplies-two-digit-by-one-digit-written.name",
  descriptionKey:
    "competency.math.multiplication.multiplies-two-digit-by-one-digit-written.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.5",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.multiplication.multiplies-two-digit-by-one-digit-written" },
  ],
};

export const multiplicationCommutativeDivisionNotCompetency: Competency = {
  id: "math.mathematical-reasoning.multiplication-commutative-division-not",
  nameKey: "competency.math.mathematical-reasoning.multiplication-commutative-division-not.name",
  descriptionKey:
    "competency.math.mathematical-reasoning.multiplication-commutative-division-not.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.6",
  prerequisiteIds: [],
  scoreInputs: [
    {
      kind: "activity",
      id: "math.mathematical-reasoning.multiplication-commutative-division-not",
    },
  ],
};

export const addSubtractTwoTwoDigitMentallyCompetency: Competency = {
  id: "math.mental-mathematics.add-subtract-two-two-digit-mentally",
  nameKey: "competency.math.mental-mathematics.add-subtract-two-two-digit-mentally.name",
  descriptionKey:
    "competency.math.mental-mathematics.add-subtract-two-two-digit-mentally.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.7",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.mental-mathematics.add-subtract-two-two-digit-mentally" },
  ],
};

export const bridgesThrough10And100Competency: Competency = {
  id: "math.mental-mathematics.bridges-through-10-and-100",
  nameKey: "competency.math.mental-mathematics.bridges-through-10-and-100.name",
  descriptionKey: "competency.math.mental-mathematics.bridges-through-10-and-100.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.8",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.mental-mathematics.bridges-through-10-and-100" }],
};

export const fractionAsNumberOnNumberLineCompetency: Competency = {
  id: "math.fractions.fraction-as-number-on-number-line",
  nameKey: "competency.math.fractions.fraction-as-number-on-number-line.name",
  descriptionKey: "competency.math.fractions.fraction-as-number-on-number-line.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.9",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.fractions.fraction-as-number-on-number-line" }],
};

export const findsEquivalentFractionsSimplifiesCompetency: Competency = {
  id: "math.fractions.finds-equivalent-fractions-simplifies",
  nameKey: "competency.math.fractions.finds-equivalent-fractions-simplifies.name",
  descriptionKey: "competency.math.fractions.finds-equivalent-fractions-simplifies.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.10",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.fractions.finds-equivalent-fractions-simplifies" },
  ],
};

export const addSubtractFractionsSameDenominatorCompetency: Competency = {
  id: "math.fractions.add-subtract-fractions-same-denominator",
  nameKey: "competency.math.fractions.add-subtract-fractions-same-denominator.name",
  descriptionKey:
    "competency.math.fractions.add-subtract-fractions-same-denominator.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.11",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.fractions.add-subtract-fractions-same-denominator" },
  ],
};

export const readsDecimalInPriceAndMeasurementCompetency: Competency = {
  id: "math.number-sense.reads-decimal-in-price-and-measurement",
  nameKey: "competency.math.number-sense.reads-decimal-in-price-and-measurement.name",
  descriptionKey:
    "competency.math.number-sense.reads-decimal-in-price-and-measurement.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.12",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.number-sense.reads-decimal-in-price-and-measurement" },
  ],
};

export const convertsBetweenAdjacentMetricUnitsCompetency: Competency = {
  id: "math.measurement.converts-between-adjacent-metric-units",
  nameKey: "competency.math.measurement.converts-between-adjacent-metric-units.name",
  descriptionKey:
    "competency.math.measurement.converts-between-adjacent-metric-units.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.13",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.measurement.converts-between-adjacent-metric-units" },
  ],
};

export const measuresPerimeterRectangleCompoundCompetency: Competency = {
  id: "math.measurement.measures-perimeter-rectangle-compound",
  nameKey: "competency.math.measurement.measures-perimeter-rectangle-compound.name",
  descriptionKey:
    "competency.math.measurement.measures-perimeter-rectangle-compound.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.14",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.measurement.measures-perimeter-rectangle-compound" },
  ],
};

export const tellsTimeToMinuteConverts1224Competency: Competency = {
  id: "math.time.tells-time-to-minute-converts-12-24",
  nameKey: "competency.math.time.tells-time-to-minute-converts-12-24.name",
  descriptionKey: "competency.math.time.tells-time-to-minute-converts-12-24.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.15",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.time.tells-time-to-minute-converts-12-24" }],
};

export const calculatesDurationWithinHourCompetency: Competency = {
  id: "math.time.calculates-duration-within-hour",
  nameKey: "competency.math.time.calculates-duration-within-hour.name",
  descriptionKey: "competency.math.time.calculates-duration-within-hour.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.16",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.time.calculates-duration-within-hour" }],
};

export const classifiesTrianglesCompetency: Competency = {
  id: "math.geometry.classifies-triangles",
  nameKey: "competency.math.geometry.classifies-triangles.name",
  descriptionKey: "competency.math.geometry.classifies-triangles.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.17",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.geometry.classifies-triangles" }],
};

export const classifiesQuadrilateralsCompetency: Competency = {
  id: "math.geometry.classifies-quadrilaterals",
  nameKey: "competency.math.geometry.classifies-quadrilaterals.name",
  descriptionKey: "competency.math.geometry.classifies-quadrilaterals.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.18",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.geometry.classifies-quadrilaterals" }],
};

export const identifiesRightAnglesCompetency: Competency = {
  id: "math.geometry.identifies-right-angles",
  nameKey: "competency.math.geometry.identifies-right-angles.name",
  descriptionKey: "competency.math.geometry.identifies-right-angles.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.19",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.geometry.identifies-right-angles" }],
};

export const usesCompassDirectionsQuarterHalfTurnsCompetency: Competency = {
  id: "math.geometry.uses-compass-directions-quarter-half-turns",
  nameKey: "competency.math.geometry.uses-compass-directions-quarter-half-turns.name",
  descriptionKey:
    "competency.math.geometry.uses-compass-directions-quarter-half-turns.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.20",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.geometry.uses-compass-directions-quarter-half-turns" },
  ],
};

export const readsBarChartPictogramScaleCompetency: Competency = {
  id: "math.data-graphs.reads-bar-chart-pictogram-scale",
  nameKey: "competency.math.data-graphs.reads-bar-chart-pictogram-scale.name",
  descriptionKey: "competency.math.data-graphs.reads-bar-chart-pictogram-scale.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.21",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.data-graphs.reads-bar-chart-pictogram-scale" },
  ],
};

export const answersComparisonQuestionsFromTableCompetency: Competency = {
  id: "math.data-graphs.answers-comparison-questions-from-table",
  nameKey: "competency.math.data-graphs.answers-comparison-questions-from-table.name",
  descriptionKey:
    "competency.math.data-graphs.answers-comparison-questions-from-table.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.22",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.data-graphs.answers-comparison-questions-from-table" },
  ],
};

export const continuesNumberSequenceStatesRuleCompetency: Competency = {
  id: "math.mathematical-reasoning.continues-number-sequence-states-rule",
  nameKey: "competency.math.mathematical-reasoning.continues-number-sequence-states-rule.name",
  descriptionKey:
    "competency.math.mathematical-reasoning.continues-number-sequence-states-rule.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.23",
  prerequisiteIds: [],
  scoreInputs: [
    {
      kind: "activity",
      id: "math.mathematical-reasoning.continues-number-sequence-states-rule",
    },
  ],
};

export const solvesTwoStepWordProblemCompetency: Competency = {
  id: "math.problem-solving.solves-two-step-word-problem",
  nameKey: "competency.math.problem-solving.solves-two-step-word-problem.name",
  descriptionKey: "competency.math.problem-solving.solves-two-step-word-problem.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.24",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.problem-solving.solves-two-step-word-problem" }],
};

export const drawsBarModelToRepresentProblemCompetency: Competency = {
  id: "math.problem-solving.draws-bar-model-to-represent-problem",
  nameKey: "competency.math.problem-solving.draws-bar-model-to-represent-problem.name",
  descriptionKey:
    "competency.math.problem-solving.draws-bar-model-to-represent-problem.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G3.25",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.problem-solving.draws-bar-model-to-represent-problem" },
  ],
};

/** Every new Grade 3 competency added by this sub-phase, in `skillsReference.ts` bullet order. */
export const g3Competencies: Competency[] = [
  readsWritesOrdersTo10000Competency,
  addSubtractThreeDigitColumnsCompetency,
  checksSubtractionWithInverseAdditionCompetency,
  timesTables348Competency,
  multipliesTwoDigitByOneDigitWrittenCompetency,
  multiplicationCommutativeDivisionNotCompetency,
  addSubtractTwoTwoDigitMentallyCompetency,
  bridgesThrough10And100Competency,
  fractionAsNumberOnNumberLineCompetency,
  findsEquivalentFractionsSimplifiesCompetency,
  addSubtractFractionsSameDenominatorCompetency,
  readsDecimalInPriceAndMeasurementCompetency,
  convertsBetweenAdjacentMetricUnitsCompetency,
  measuresPerimeterRectangleCompoundCompetency,
  tellsTimeToMinuteConverts1224Competency,
  calculatesDurationWithinHourCompetency,
  classifiesTrianglesCompetency,
  classifiesQuadrilateralsCompetency,
  identifiesRightAnglesCompetency,
  usesCompassDirectionsQuarterHalfTurnsCompetency,
  readsBarChartPictogramScaleCompetency,
  answersComparisonQuestionsFromTableCompetency,
  continuesNumberSequenceStatesRuleCompetency,
  solvesTwoStepWordProblemCompetency,
  drawsBarModelToRepresentProblemCompetency,
];
