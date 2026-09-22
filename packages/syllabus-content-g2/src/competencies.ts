import type { Competency } from "@learncoreskills/competency-model";

/**
 * 031-syllabus-activities-coverage, Sub-phase 3.G2: one `Competency` per T008-listed uncovered
 * `mathematics.G2.<index>` syllabus bullet. Every entry here is `targetGrade: 2` with
 * `gradeCount >= 2` (Constitution Principle III / FR-004 — no baseline exemption at this tier).
 * `frameworkSkillId` is the exact `mathematics.G2.<index>` linkage back to `skillsReference.ts`,
 * per data-model.md.
 */

export const countsReadsWritesTo1000Competency: Competency = {
  id: "math.number-sense.counts-reads-writes-to-1000",
  nameKey: "competency.math.number-sense.counts-reads-writes-to-1000.name",
  descriptionKey: "competency.math.number-sense.counts-reads-writes-to-1000.description",
  subjectId: "mathematics",
  targetGrade: 2,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G2.0",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.number-sense.counts-reads-writes-to-1000" }],
};

export const ordersNumbersTo1000Competency: Competency = {
  id: "math.number-sense.orders-numbers-to-1000",
  nameKey: "competency.math.number-sense.orders-numbers-to-1000.name",
  descriptionKey: "competency.math.number-sense.orders-numbers-to-1000.description",
  subjectId: "mathematics",
  targetGrade: 2,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G2.1",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.number-sense.orders-numbers-to-1000" }],
};

export const partitionsThreeDigitNumbersCompetency: Competency = {
  id: "math.place-value.partitions-three-digit-numbers",
  nameKey: "competency.math.place-value.partitions-three-digit-numbers.name",
  descriptionKey: "competency.math.place-value.partitions-three-digit-numbers.description",
  subjectId: "mathematics",
  targetGrade: 2,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G2.2",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.place-value.partitions-three-digit-numbers" }],
};

export const digitValueInThreeDigitNumberCompetency: Competency = {
  id: "math.place-value.digit-value-in-three-digit-number",
  nameKey: "competency.math.place-value.digit-value-in-three-digit-number.name",
  descriptionKey: "competency.math.place-value.digit-value-in-three-digit-number.description",
  subjectId: "mathematics",
  targetGrade: 2,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G2.3",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.place-value.digit-value-in-three-digit-number" }],
};

export const numberBondsWithin20Competency: Competency = {
  id: "math.addition.number-bonds-within-20",
  nameKey: "competency.math.addition.number-bonds-within-20.name",
  descriptionKey: "competency.math.addition.number-bonds-within-20.description",
  subjectId: "mathematics",
  targetGrade: 2,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G2.4",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.addition.number-bonds-within-20" }],
};

export const addSubtractTwoDigitWithRegroupingCompetency: Competency = {
  id: "math.addition.add-subtract-two-digit-with-regrouping",
  nameKey: "competency.math.addition.add-subtract-two-digit-with-regrouping.name",
  descriptionKey: "competency.math.addition.add-subtract-two-digit-with-regrouping.description",
  subjectId: "mathematics",
  targetGrade: 2,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G2.5",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.addition.add-subtract-two-digit-with-regrouping" },
  ],
};

export const additionCommutativeSubtractionNotCompetency: Competency = {
  id: "math.mathematical-reasoning.addition-commutative-subtraction-not",
  nameKey: "competency.math.mathematical-reasoning.addition-commutative-subtraction-not.name",
  descriptionKey:
    "competency.math.mathematical-reasoning.addition-commutative-subtraction-not.description",
  subjectId: "mathematics",
  targetGrade: 2,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G2.6",
  prerequisiteIds: [],
  scoreInputs: [
    {
      kind: "activity",
      id: "math.mathematical-reasoning.addition-commutative-subtraction-not",
    },
  ],
};

export const timesTables2510Competency: Competency = {
  id: "math.multiplication.times-tables-2-5-10",
  nameKey: "competency.math.multiplication.times-tables-2-5-10.name",
  descriptionKey: "competency.math.multiplication.times-tables-2-5-10.description",
  subjectId: "mathematics",
  targetGrade: 2,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G2.7",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.multiplication.times-tables-2-5-10" }],
};

export const divisionSharingGroupingRemaindersCompetency: Competency = {
  id: "math.division.sharing-grouping-remainders",
  nameKey: "competency.math.division.sharing-grouping-remainders.name",
  descriptionKey: "competency.math.division.sharing-grouping-remainders.description",
  subjectId: "mathematics",
  targetGrade: 2,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G2.8",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.division.sharing-grouping-remainders" }],
};

export const addSubtractOneDigitToTwoDigitMentallyCompetency: Competency = {
  id: "math.mental-mathematics.add-subtract-one-digit-to-two-digit",
  nameKey: "competency.math.mental-mathematics.add-subtract-one-digit-to-two-digit.name",
  descriptionKey:
    "competency.math.mental-mathematics.add-subtract-one-digit-to-two-digit.description",
  subjectId: "mathematics",
  targetGrade: 2,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G2.9",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.mental-mathematics.add-subtract-one-digit-to-two-digit" },
  ],
};

export const doublesHalvesTo50MentallyCompetency: Competency = {
  id: "math.mental-mathematics.doubles-halves-to-50",
  nameKey: "competency.math.mental-mathematics.doubles-halves-to-50.name",
  descriptionKey: "competency.math.mental-mathematics.doubles-halves-to-50.description",
  subjectId: "mathematics",
  targetGrade: 2,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G2.10",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.mental-mathematics.doubles-halves-to-50" }],
};

export const thirdsQuartersFifthsCompetency: Competency = {
  id: "math.fractions.thirds-quarters-fifths",
  nameKey: "competency.math.fractions.thirds-quarters-fifths.name",
  descriptionKey: "competency.math.fractions.thirds-quarters-fifths.description",
  subjectId: "mathematics",
  targetGrade: 2,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G2.11",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.fractions.thirds-quarters-fifths" }],
};

export const measuresMassAndCapacityCompetency: Competency = {
  id: "math.measurement.mass-and-capacity",
  nameKey: "competency.math.measurement.mass-and-capacity.name",
  descriptionKey: "competency.math.measurement.mass-and-capacity.description",
  subjectId: "mathematics",
  targetGrade: 2,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G2.12",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.measurement.mass-and-capacity" }],
};

export const metricUnitsRelationshipsCompetency: Competency = {
  id: "math.measurement.metric-units-relationships",
  nameKey: "competency.math.measurement.metric-units-relationships.name",
  descriptionKey: "competency.math.measurement.metric-units-relationships.description",
  subjectId: "mathematics",
  targetGrade: 2,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G2.13",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.measurement.metric-units-relationships" }],
};

export const tellsTimeFiveMinutesQuarterHourCompetency: Competency = {
  id: "math.time.five-minutes-quarter-hour",
  nameKey: "competency.math.time.five-minutes-quarter-hour.name",
  descriptionKey: "competency.math.time.five-minutes-quarter-hour.description",
  subjectId: "mathematics",
  targetGrade: 2,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G2.14",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.time.five-minutes-quarter-hour" }],
};

export const daysWeeksMonthsCountsCompetency: Competency = {
  id: "math.time.days-weeks-months-counts",
  nameKey: "competency.math.time.days-weeks-months-counts.name",
  descriptionKey: "competency.math.time.days-weeks-months-counts.description",
  subjectId: "mathematics",
  targetGrade: 2,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G2.15",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.time.days-weeks-months-counts" }],
};

export const countsShapePropertiesCompetency: Competency = {
  id: "math.geometry.counts-shape-properties",
  nameKey: "competency.math.geometry.counts-shape-properties.name",
  descriptionKey: "competency.math.geometry.counts-shape-properties.description",
  subjectId: "mathematics",
  targetGrade: 2,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G2.16",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.geometry.counts-shape-properties" }],
};

export const recognisesLineOfSymmetryCompetency: Competency = {
  id: "math.geometry.recognises-line-of-symmetry",
  nameKey: "competency.math.geometry.recognises-line-of-symmetry.name",
  descriptionKey: "competency.math.geometry.recognises-line-of-symmetry.description",
  subjectId: "mathematics",
  targetGrade: 2,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G2.17",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.geometry.recognises-line-of-symmetry" }],
};

export const describesGridPositionCompetency: Competency = {
  id: "math.geometry.describes-grid-position",
  nameKey: "competency.math.geometry.describes-grid-position.name",
  descriptionKey: "competency.math.geometry.describes-grid-position.description",
  subjectId: "mathematics",
  targetGrade: 2,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G2.18",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.geometry.describes-grid-position" }],
};

export const readsTallyChartBarChartCompetency: Competency = {
  id: "math.data-graphs.tally-chart-bar-chart",
  nameKey: "competency.math.data-graphs.tally-chart-bar-chart.name",
  descriptionKey: "competency.math.data-graphs.tally-chart-bar-chart.description",
  subjectId: "mathematics",
  targetGrade: 2,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G2.19",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.data-graphs.tally-chart-bar-chart" }],
};

export const findsMissingNumberInEquationCompetency: Competency = {
  id: "math.mathematical-reasoning.finds-missing-number-in-equation",
  nameKey: "competency.math.mathematical-reasoning.finds-missing-number-in-equation.name",
  descriptionKey:
    "competency.math.mathematical-reasoning.finds-missing-number-in-equation.description",
  subjectId: "mathematics",
  targetGrade: 2,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G2.20",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.mathematical-reasoning.finds-missing-number-in-equation" },
  ],
};

export const solvesOneStepWordProblemCompetency: Competency = {
  id: "math.problem-solving.solves-one-step-word-problem",
  nameKey: "competency.math.problem-solving.solves-one-step-word-problem.name",
  descriptionKey: "competency.math.problem-solving.solves-one-step-word-problem.description",
  subjectId: "mathematics",
  targetGrade: 2,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G2.21",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.problem-solving.solves-one-step-word-problem" }],
};

/** Every new Grade 2 competency added by this sub-phase, in `skillsReference.ts` bullet order. */
export const g2Competencies: Competency[] = [
  countsReadsWritesTo1000Competency,
  ordersNumbersTo1000Competency,
  partitionsThreeDigitNumbersCompetency,
  digitValueInThreeDigitNumberCompetency,
  numberBondsWithin20Competency,
  addSubtractTwoDigitWithRegroupingCompetency,
  additionCommutativeSubtractionNotCompetency,
  timesTables2510Competency,
  divisionSharingGroupingRemaindersCompetency,
  addSubtractOneDigitToTwoDigitMentallyCompetency,
  doublesHalvesTo50MentallyCompetency,
  thirdsQuartersFifthsCompetency,
  measuresMassAndCapacityCompetency,
  metricUnitsRelationshipsCompetency,
  tellsTimeFiveMinutesQuarterHourCompetency,
  daysWeeksMonthsCountsCompetency,
  countsShapePropertiesCompetency,
  recognisesLineOfSymmetryCompetency,
  describesGridPositionCompetency,
  readsTallyChartBarChartCompetency,
  findsMissingNumberInEquationCompetency,
  solvesOneStepWordProblemCompetency,
];
