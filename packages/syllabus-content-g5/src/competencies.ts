import type { Competency } from "@learncoreskills/competency-model";

/**
 * 031-syllabus-activities-coverage, Sub-phase 3.G5: one `Competency` per T008-listed uncovered
 * `mathematics.G5.<index>` syllabus bullet. Every entry here is `targetGrade: 5` with
 * `gradeCount >= 2` (Constitution Principle III / FR-004 — no baseline exemption at this tier).
 * `frameworkSkillId` is the exact `mathematics.G5.<index>` linkage back to `skillsReference.ts`,
 * per data-model.md. `mathematics.G5.0` (primes), `mathematics.G5.2` (square numbers),
 * `mathematics.G5.3` (Roman numerals) and `mathematics.G5.6` (multiply/divide by 10/100/1000) are
 * already covered by pre-existing competencies in `curriculum.ts` and are intentionally absent.
 */

export const findsFactorsCommonMultiplesCompetency: Competency = {
  id: "math.number-sense.finds-factors-common-multiples",
  nameKey: "competency.math.number-sense.finds-factors-common-multiples.name",
  descriptionKey: "competency.math.number-sense.finds-factors-common-multiples.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.1",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.number-sense.finds-factors-common-multiples" }],
};

export const extendsPlaceValueRightOfDecimalCompetency: Competency = {
  id: "math.place-value.extends-place-value-right-of-decimal",
  nameKey: "competency.math.place-value.extends-place-value-right-of-decimal.name",
  descriptionKey:
    "competency.math.place-value.extends-place-value-right-of-decimal.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.4",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.place-value.extends-place-value-right-of-decimal" },
  ],
};

export const roundsDecimalsToGivenPlacesCompetency: Competency = {
  id: "math.decimals.rounds-decimals-to-given-places",
  nameKey: "competency.math.decimals.rounds-decimals-to-given-places.name",
  descriptionKey: "competency.math.decimals.rounds-decimals-to-given-places.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.5",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.decimals.rounds-decimals-to-given-places" }],
};

export const addsSubtractsWholeDecimalsColumnsCompetency: Competency = {
  id: "math.addition.adds-subtracts-whole-decimals-columns",
  nameKey: "competency.math.addition.adds-subtracts-whole-decimals-columns.name",
  descriptionKey:
    "competency.math.addition.adds-subtracts-whole-decimals-columns.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.7",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.addition.adds-subtracts-whole-decimals-columns" },
  ],
};

export const multipliesFourDigitByTwoDigitCompetency: Competency = {
  id: "math.multiplication.multiplies-four-digit-by-two-digit",
  nameKey: "competency.math.multiplication.multiplies-four-digit-by-two-digit.name",
  descriptionKey:
    "competency.math.multiplication.multiplies-four-digit-by-two-digit.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.8",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.multiplication.multiplies-four-digit-by-two-digit" },
  ],
};

export const dividesByTwoDigitExpressesRemainderCompetency: Competency = {
  id: "math.division.divides-by-two-digit-expresses-remainder",
  nameKey: "competency.math.division.divides-by-two-digit-expresses-remainder.name",
  descriptionKey:
    "competency.math.division.divides-by-two-digit-expresses-remainder.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.9",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.division.divides-by-two-digit-expresses-remainder" },
  ],
};

export const knowsDivisibilityTestsCompetency: Competency = {
  id: "math.number-sense.knows-divisibility-tests",
  nameKey: "competency.math.number-sense.knows-divisibility-tests.name",
  descriptionKey: "competency.math.number-sense.knows-divisibility-tests.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.10",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.number-sense.knows-divisibility-tests" }],
};

export const appliesOrderOfOperationsCompetency: Competency = {
  id: "math.mathematical-reasoning.applies-order-of-operations",
  nameKey: "competency.math.mathematical-reasoning.applies-order-of-operations.name",
  descriptionKey:
    "competency.math.mathematical-reasoning.applies-order-of-operations.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.11",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.mathematical-reasoning.applies-order-of-operations" },
  ],
};

export const multipliesTwoDigitByOneDigitMentallyCompetency: Competency = {
  id: "math.mental-mathematics.multiplies-two-digit-by-one-digit-mentally",
  nameKey:
    "competency.math.mental-mathematics.multiplies-two-digit-by-one-digit-mentally.name",
  descriptionKey:
    "competency.math.mental-mathematics.multiplies-two-digit-by-one-digit-mentally.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.12",
  prerequisiteIds: [],
  scoreInputs: [
    {
      kind: "activity",
      id: "math.mental-mathematics.multiplies-two-digit-by-one-digit-mentally",
    },
  ],
};

export const findsCommonPercentagesMentallyCompetency: Competency = {
  id: "math.percentages.finds-common-percentages-mentally",
  nameKey: "competency.math.percentages.finds-common-percentages-mentally.name",
  descriptionKey:
    "competency.math.percentages.finds-common-percentages-mentally.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.13",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.percentages.finds-common-percentages-mentally" },
  ],
};

export const estimatesBeforeCalculatingCompetency: Competency = {
  id: "math.mathematical-reasoning.estimates-before-calculating",
  nameKey: "competency.math.mathematical-reasoning.estimates-before-calculating.name",
  descriptionKey:
    "competency.math.mathematical-reasoning.estimates-before-calculating.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.14",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.mathematical-reasoning.estimates-before-calculating" },
  ],
};

export const addsSubtractsFractionsDifferentDenominatorsCompetency: Competency = {
  id: "math.fractions.adds-subtracts-fractions-different-denominators",
  nameKey:
    "competency.math.fractions.adds-subtracts-fractions-different-denominators.name",
  descriptionKey:
    "competency.math.fractions.adds-subtracts-fractions-different-denominators.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.15",
  prerequisiteIds: [],
  scoreInputs: [
    {
      kind: "activity",
      id: "math.fractions.adds-subtracts-fractions-different-denominators",
    },
  ],
};

export const multipliesFractionByWholeOrFractionCompetency: Competency = {
  id: "math.fractions.multiplies-fraction-by-whole-or-fraction",
  nameKey: "competency.math.fractions.multiplies-fraction-by-whole-or-fraction.name",
  descriptionKey:
    "competency.math.fractions.multiplies-fraction-by-whole-or-fraction.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.16",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.fractions.multiplies-fraction-by-whole-or-fraction" },
  ],
};

export const convertsFluentlyFractionsDecimalsPercentagesCompetency: Competency = {
  id: "math.percentages.converts-fluently-fractions-decimals-percentages",
  nameKey:
    "competency.math.percentages.converts-fluently-fractions-decimals-percentages.name",
  descriptionKey:
    "competency.math.percentages.converts-fluently-fractions-decimals-percentages.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.17",
  prerequisiteIds: [],
  scoreInputs: [
    {
      kind: "activity",
      id: "math.percentages.converts-fluently-fractions-decimals-percentages",
    },
  ],
};

export const multipliesDividesDecimalsByWholeNumbersCompetency: Competency = {
  id: "math.decimals.multiplies-divides-decimals-by-whole-numbers",
  nameKey: "competency.math.decimals.multiplies-divides-decimals-by-whole-numbers.name",
  descriptionKey:
    "competency.math.decimals.multiplies-divides-decimals-by-whole-numbers.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.18",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.decimals.multiplies-divides-decimals-by-whole-numbers" },
  ],
};

export const findsAnyPercentageOfQuantityCompetency: Competency = {
  id: "math.percentages.finds-any-percentage-of-quantity",
  nameKey: "competency.math.percentages.finds-any-percentage-of-quantity.name",
  descriptionKey:
    "competency.math.percentages.finds-any-percentage-of-quantity.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.19",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.percentages.finds-any-percentage-of-quantity" },
  ],
};

export const calculatesPercentageIncreaseDecreaseCompetency: Competency = {
  id: "math.percentages.calculates-percentage-increase-decrease",
  nameKey: "competency.math.percentages.calculates-percentage-increase-decrease.name",
  descriptionKey:
    "competency.math.percentages.calculates-percentage-increase-decrease.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.20",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.percentages.calculates-percentage-increase-decrease" },
  ],
};

export const understandsRatioSharesQuantityCompetency: Competency = {
  id: "math.number-sense.understands-ratio-shares-quantity",
  nameKey: "competency.math.number-sense.understands-ratio-shares-quantity.name",
  descriptionKey:
    "competency.math.number-sense.understands-ratio-shares-quantity.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.21",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.number-sense.understands-ratio-shares-quantity" },
  ],
};

export const solvesSimpleScalingProblemsCompetency: Competency = {
  id: "math.mathematical-reasoning.solves-simple-scaling-problems",
  nameKey: "competency.math.mathematical-reasoning.solves-simple-scaling-problems.name",
  descriptionKey:
    "competency.math.mathematical-reasoning.solves-simple-scaling-problems.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.22",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.mathematical-reasoning.solves-simple-scaling-problems" },
  ],
};

export const calculatesVolumeCuboidCompetency: Competency = {
  id: "math.measurement.calculates-volume-cuboid",
  nameKey: "competency.math.measurement.calculates-volume-cuboid.name",
  descriptionKey: "competency.math.measurement.calculates-volume-cuboid.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.23",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.measurement.calculates-volume-cuboid" }],
};

export const convertsMetricUnitsTwoStepsCompetency: Competency = {
  id: "math.measurement.converts-metric-units-two-steps",
  nameKey: "competency.math.measurement.converts-metric-units-two-steps.name",
  descriptionKey: "competency.math.measurement.converts-metric-units-two-steps.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.24",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.measurement.converts-metric-units-two-steps" },
  ],
};

export const knowsImperialMetricRoughEquivalenceCompetency: Competency = {
  id: "math.measurement.knows-imperial-metric-rough-equivalence",
  nameKey: "competency.math.measurement.knows-imperial-metric-rough-equivalence.name",
  descriptionKey:
    "competency.math.measurement.knows-imperial-metric-rough-equivalence.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.25",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.measurement.knows-imperial-metric-rough-equivalence" },
  ],
};

export const hasReliableBodyRulerCompetency: Competency = {
  id: "math.measurement.has-reliable-body-ruler",
  nameKey: "competency.math.measurement.has-reliable-body-ruler.name",
  descriptionKey: "competency.math.measurement.has-reliable-body-ruler.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.26",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.measurement.has-reliable-body-ruler" }],
};

export const convertsSecondsMinutesHoursDaysYearsCompetency: Competency = {
  id: "math.time.converts-seconds-minutes-hours-days-years",
  nameKey: "competency.math.time.converts-seconds-minutes-hours-days-years.name",
  descriptionKey:
    "competency.math.time.converts-seconds-minutes-hours-days-years.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.27",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.time.converts-seconds-minutes-hours-days-years" },
  ],
};

export const handlesTimeZoneDifferencesCompetency: Competency = {
  id: "math.time.handles-time-zone-differences",
  nameKey: "competency.math.time.handles-time-zone-differences.name",
  descriptionKey: "competency.math.time.handles-time-zone-differences.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.28",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.time.handles-time-zone-differences" }],
};

export const drawsShapeAccuratelyFromSpecificationCompetency: Competency = {
  id: "math.geometry.draws-shape-accurately-from-specification",
  nameKey: "competency.math.geometry.draws-shape-accurately-from-specification.name",
  descriptionKey:
    "competency.math.geometry.draws-shape-accurately-from-specification.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.29",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.geometry.draws-shape-accurately-from-specification" },
  ],
};

export const namesPartsOfCircleCompetency: Competency = {
  id: "math.geometry.names-parts-of-circle",
  nameKey: "competency.math.geometry.names-parts-of-circle.name",
  descriptionKey: "competency.math.geometry.names-parts-of-circle.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.30",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.geometry.names-parts-of-circle" }],
};

export const identifiesNetOfCubeSolidsCompetency: Competency = {
  id: "math.geometry.identifies-net-of-cube-solids",
  nameKey: "competency.math.geometry.identifies-net-of-cube-solids.name",
  descriptionKey: "competency.math.geometry.identifies-net-of-cube-solids.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.31",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.geometry.identifies-net-of-cube-solids" }],
};

export const plotsCoordinatesAllFourQuadrantsCompetency: Competency = {
  id: "math.geometry.plots-coordinates-all-four-quadrants",
  nameKey: "competency.math.geometry.plots-coordinates-all-four-quadrants.name",
  descriptionKey:
    "competency.math.geometry.plots-coordinates-all-four-quadrants.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.32",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.geometry.plots-coordinates-all-four-quadrants" },
  ],
};

export const rotatesShapeAboutPointCompetency: Competency = {
  id: "math.geometry.rotates-shape-about-point",
  nameKey: "competency.math.geometry.rotates-shape-about-point.name",
  descriptionKey: "competency.math.geometry.rotates-shape-about-point.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.33",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.geometry.rotates-shape-about-point" }],
};

export const usesScaleOnPlanOrMapCompetency: Competency = {
  id: "math.measurement.uses-scale-on-plan-or-map",
  nameKey: "competency.math.measurement.uses-scale-on-plan-or-map.name",
  descriptionKey: "competency.math.measurement.uses-scale-on-plan-or-map.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.34",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.measurement.uses-scale-on-plan-or-map" }],
};

export const calculatesMeanCompetency: Competency = {
  id: "math.data-graphs.calculates-mean",
  nameKey: "competency.math.data-graphs.calculates-mean.name",
  descriptionKey: "competency.math.data-graphs.calculates-mean.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.35",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.data-graphs.calculates-mean" }],
};

export const readsPieChartFractionsPercentagesCompetency: Competency = {
  id: "math.data-graphs.reads-pie-chart-fractions-percentages",
  nameKey: "competency.math.data-graphs.reads-pie-chart-fractions-percentages.name",
  descriptionKey:
    "competency.math.data-graphs.reads-pie-chart-fractions-percentages.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.36",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.data-graphs.reads-pie-chart-fractions-percentages" },
  ],
};

export const usesLanguageOfChanceCompetency: Competency = {
  id: "math.data-graphs.uses-language-of-chance",
  nameKey: "competency.math.data-graphs.uses-language-of-chance.name",
  descriptionKey: "competency.math.data-graphs.uses-language-of-chance.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.37",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.data-graphs.uses-language-of-chance" }],
};

export const spotsMisleadingGraphCompetency: Competency = {
  id: "math.data-graphs.spots-misleading-graph",
  nameKey: "competency.math.data-graphs.spots-misleading-graph.name",
  descriptionKey: "competency.math.data-graphs.spots-misleading-graph.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.38",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.data-graphs.spots-misleading-graph" }],
};

export const usesLetterForUnknownSubstitutesCompetency: Competency = {
  id: "math.mathematical-reasoning.uses-letter-for-unknown-substitutes",
  nameKey:
    "competency.math.mathematical-reasoning.uses-letter-for-unknown-substitutes.name",
  descriptionKey:
    "competency.math.mathematical-reasoning.uses-letter-for-unknown-substitutes.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.39",
  prerequisiteIds: [],
  scoreInputs: [
    {
      kind: "activity",
      id: "math.mathematical-reasoning.uses-letter-for-unknown-substitutes",
    },
  ],
};

export const solvesOneStepEquationChecksCompetency: Competency = {
  id: "math.mathematical-reasoning.solves-one-step-equation-checks",
  nameKey: "competency.math.mathematical-reasoning.solves-one-step-equation-checks.name",
  descriptionKey:
    "competency.math.mathematical-reasoning.solves-one-step-equation-checks.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.40",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.mathematical-reasoning.solves-one-step-equation-checks" },
  ],
};

export const expressesGeneralRuleForSequenceCompetency: Competency = {
  id: "math.mathematical-reasoning.expresses-general-rule-for-sequence",
  nameKey:
    "competency.math.mathematical-reasoning.expresses-general-rule-for-sequence.name",
  descriptionKey:
    "competency.math.mathematical-reasoning.expresses-general-rule-for-sequence.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.41",
  prerequisiteIds: [],
  scoreInputs: [
    {
      kind: "activity",
      id: "math.mathematical-reasoning.expresses-general-rule-for-sequence",
    },
  ],
};

export const judgesWhetherAnswerReasonableCompetency: Competency = {
  id: "math.mathematical-reasoning.judges-whether-answer-reasonable",
  nameKey: "competency.math.mathematical-reasoning.judges-whether-answer-reasonable.name",
  descriptionKey:
    "competency.math.mathematical-reasoning.judges-whether-answer-reasonable.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.42",
  prerequisiteIds: [],
  scoreInputs: [
    {
      kind: "activity",
      id: "math.mathematical-reasoning.judges-whether-answer-reasonable",
    },
  ],
};

export const findsOwnMistakeInWrongAnswerCompetency: Competency = {
  id: "math.mathematical-reasoning.finds-own-mistake-in-wrong-answer",
  nameKey:
    "competency.math.mathematical-reasoning.finds-own-mistake-in-wrong-answer.name",
  descriptionKey:
    "competency.math.mathematical-reasoning.finds-own-mistake-in-wrong-answer.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.43",
  prerequisiteIds: [],
  scoreInputs: [
    {
      kind: "activity",
      id: "math.mathematical-reasoning.finds-own-mistake-in-wrong-answer",
    },
  ],
};

export const solvesProblemMissingSurplusInfoCompetency: Competency = {
  id: "math.problem-solving.solves-problem-missing-surplus-info",
  nameKey: "competency.math.problem-solving.solves-problem-missing-surplus-info.name",
  descriptionKey:
    "competency.math.problem-solving.solves-problem-missing-surplus-info.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.44",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.problem-solving.solves-problem-missing-surplus-info" },
  ],
};

export const tacklesUnfamiliarProblemCompetency: Competency = {
  id: "math.problem-solving.tackles-unfamiliar-problem",
  nameKey: "competency.math.problem-solving.tackles-unfamiliar-problem.name",
  descriptionKey: "competency.math.problem-solving.tackles-unfamiliar-problem.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.45",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.problem-solving.tackles-unfamiliar-problem" },
  ],
};

export const usesCalculatorCorrectlyChecksEstimateCompetency: Competency = {
  id: "math.mathematical-reasoning.uses-calculator-correctly-checks-estimate",
  nameKey:
    "competency.math.mathematical-reasoning.uses-calculator-correctly-checks-estimate.name",
  descriptionKey:
    "competency.math.mathematical-reasoning.uses-calculator-correctly-checks-estimate.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G5.46",
  prerequisiteIds: [],
  scoreInputs: [
    {
      kind: "activity",
      id: "math.mathematical-reasoning.uses-calculator-correctly-checks-estimate",
    },
  ],
};

/** Every new Grade 5 competency added by this sub-phase, in `skillsReference.ts` bullet order. */
export const g5Competencies: Competency[] = [
  findsFactorsCommonMultiplesCompetency,
  extendsPlaceValueRightOfDecimalCompetency,
  roundsDecimalsToGivenPlacesCompetency,
  addsSubtractsWholeDecimalsColumnsCompetency,
  multipliesFourDigitByTwoDigitCompetency,
  dividesByTwoDigitExpressesRemainderCompetency,
  knowsDivisibilityTestsCompetency,
  appliesOrderOfOperationsCompetency,
  multipliesTwoDigitByOneDigitMentallyCompetency,
  findsCommonPercentagesMentallyCompetency,
  estimatesBeforeCalculatingCompetency,
  addsSubtractsFractionsDifferentDenominatorsCompetency,
  multipliesFractionByWholeOrFractionCompetency,
  convertsFluentlyFractionsDecimalsPercentagesCompetency,
  multipliesDividesDecimalsByWholeNumbersCompetency,
  findsAnyPercentageOfQuantityCompetency,
  calculatesPercentageIncreaseDecreaseCompetency,
  understandsRatioSharesQuantityCompetency,
  solvesSimpleScalingProblemsCompetency,
  calculatesVolumeCuboidCompetency,
  convertsMetricUnitsTwoStepsCompetency,
  knowsImperialMetricRoughEquivalenceCompetency,
  hasReliableBodyRulerCompetency,
  convertsSecondsMinutesHoursDaysYearsCompetency,
  handlesTimeZoneDifferencesCompetency,
  drawsShapeAccuratelyFromSpecificationCompetency,
  namesPartsOfCircleCompetency,
  identifiesNetOfCubeSolidsCompetency,
  plotsCoordinatesAllFourQuadrantsCompetency,
  rotatesShapeAboutPointCompetency,
  usesScaleOnPlanOrMapCompetency,
  calculatesMeanCompetency,
  readsPieChartFractionsPercentagesCompetency,
  usesLanguageOfChanceCompetency,
  spotsMisleadingGraphCompetency,
  usesLetterForUnknownSubstitutesCompetency,
  solvesOneStepEquationChecksCompetency,
  expressesGeneralRuleForSequenceCompetency,
  judgesWhetherAnswerReasonableCompetency,
  findsOwnMistakeInWrongAnswerCompetency,
  solvesProblemMissingSurplusInfoCompetency,
  tacklesUnfamiliarProblemCompetency,
  usesCalculatorCorrectlyChecksEstimateCompetency,
];
