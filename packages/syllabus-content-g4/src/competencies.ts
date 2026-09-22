import type { Competency } from "@learncoreskills/competency-model";

/**
 * 031-syllabus-activities-coverage, Sub-phase 3.G4: one `Competency` per T008-listed uncovered
 * `mathematics.G4.<index>` syllabus bullet. Every entry here is `targetGrade: 4` with
 * `gradeCount >= 2` (Constitution Principle III / FR-004 — no baseline exemption at this tier).
 * `frameworkSkillId` is the exact `mathematics.G4.<index>` linkage back to `skillsReference.ts`,
 * per data-model.md. `mathematics.G4.1` (negative numbers) and `mathematics.G4.3` (rounding to
 * nearest 10/100/1000) are already covered by pre-existing competencies in `curriculum.ts` and are
 * intentionally absent from this list.
 */

export const readsWritesOrdersToMillionCompetency: Competency = {
  id: "math.number-sense.reads-writes-orders-to-million",
  nameKey: "competency.math.number-sense.reads-writes-orders-to-million.name",
  descriptionKey: "competency.math.number-sense.reads-writes-orders-to-million.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.0",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.number-sense.reads-writes-orders-to-million" }],
};

export const extendsPlaceValueToMillionsCompetency: Competency = {
  id: "math.place-value.extends-place-value-to-millions",
  nameKey: "competency.math.place-value.extends-place-value-to-millions.name",
  descriptionKey: "competency.math.place-value.extends-place-value-to-millions.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.2",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.place-value.extends-place-value-to-millions" }],
};

export const addSubtractFourDigitAcrossZerosCompetency: Competency = {
  id: "math.subtraction.add-subtract-four-digit-across-zeros",
  nameKey: "competency.math.subtraction.add-subtract-four-digit-across-zeros.name",
  descriptionKey:
    "competency.math.subtraction.add-subtract-four-digit-across-zeros.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.4",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.subtraction.add-subtract-four-digit-across-zeros" },
  ],
};

export const knowsTablesTo12x12Competency: Competency = {
  id: "math.multiplication.knows-tables-to-12x12",
  nameKey: "competency.math.multiplication.knows-tables-to-12x12.name",
  descriptionKey: "competency.math.multiplication.knows-tables-to-12x12.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.5",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.multiplication.knows-tables-to-12x12" }],
};

export const multipliesThreeDigitByOneDigitCompetency: Competency = {
  id: "math.multiplication.multiplies-three-digit-by-one-digit",
  nameKey: "competency.math.multiplication.multiplies-three-digit-by-one-digit.name",
  descriptionKey:
    "competency.math.multiplication.multiplies-three-digit-by-one-digit.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.6",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.multiplication.multiplies-three-digit-by-one-digit" },
  ],
};

export const dividesThreeDigitByOneDigitWithRemainderCompetency: Competency = {
  id: "math.division.divides-three-digit-by-one-digit-with-remainder",
  nameKey: "competency.math.division.divides-three-digit-by-one-digit-with-remainder.name",
  descriptionKey:
    "competency.math.division.divides-three-digit-by-one-digit-with-remainder.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.7",
  prerequisiteIds: [],
  scoreInputs: [
    {
      kind: "activity",
      id: "math.division.divides-three-digit-by-one-digit-with-remainder",
    },
  ],
};

export const roundingCompensationMentallyCompetency: Competency = {
  id: "math.mental-mathematics.rounding-compensation-mentally",
  nameKey: "competency.math.mental-mathematics.rounding-compensation-mentally.name",
  descriptionKey:
    "competency.math.mental-mathematics.rounding-compensation-mentally.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.8",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.mental-mathematics.rounding-compensation-mentally" },
  ],
};

export const instantTableFactRecallCompetency: Competency = {
  id: "math.mental-mathematics.instant-table-fact-recall",
  nameKey: "competency.math.mental-mathematics.instant-table-fact-recall.name",
  descriptionKey: "competency.math.mental-mathematics.instant-table-fact-recall.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.9",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.mental-mathematics.instant-table-fact-recall" }],
};

export const comparesOrdersFractionsDifferentDenominatorsCompetency: Competency = {
  id: "math.fractions.compares-orders-fractions-different-denominators",
  nameKey:
    "competency.math.fractions.compares-orders-fractions-different-denominators.name",
  descriptionKey:
    "competency.math.fractions.compares-orders-fractions-different-denominators.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.10",
  prerequisiteIds: [],
  scoreInputs: [
    {
      kind: "activity",
      id: "math.fractions.compares-orders-fractions-different-denominators",
    },
  ],
};

export const convertsImproperFractionsMixedNumbersCompetency: Competency = {
  id: "math.fractions.converts-improper-fractions-mixed-numbers",
  nameKey: "competency.math.fractions.converts-improper-fractions-mixed-numbers.name",
  descriptionKey:
    "competency.math.fractions.converts-improper-fractions-mixed-numbers.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.11",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.fractions.converts-improper-fractions-mixed-numbers" },
  ],
};

export const findsFractionOfQuantityCompetency: Competency = {
  id: "math.fractions.finds-fraction-of-quantity",
  nameKey: "competency.math.fractions.finds-fraction-of-quantity.name",
  descriptionKey: "competency.math.fractions.finds-fraction-of-quantity.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.12",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.fractions.finds-fraction-of-quantity" }],
};

export const tenthsHundredthsAsDecimalsNumberLineCompetency: Competency = {
  id: "math.decimals.tenths-hundredths-as-decimals-number-line",
  nameKey: "competency.math.decimals.tenths-hundredths-as-decimals-number-line.name",
  descriptionKey:
    "competency.math.decimals.tenths-hundredths-as-decimals-number-line.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.13",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.decimals.tenths-hundredths-as-decimals-number-line" },
  ],
};

export const addSubtractDecimalsTwoPlacesCompetency: Competency = {
  id: "math.decimals.add-subtract-decimals-two-places",
  nameKey: "competency.math.decimals.add-subtract-decimals-two-places.name",
  descriptionKey: "competency.math.decimals.add-subtract-decimals-two-places.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.14",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.decimals.add-subtract-decimals-two-places" }],
};

export const understandsPercentageAsOutOf100Competency: Competency = {
  id: "math.percentages.understands-percentage-as-out-of-100",
  nameKey: "competency.math.percentages.understands-percentage-as-out-of-100.name",
  descriptionKey:
    "competency.math.percentages.understands-percentage-as-out-of-100.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.15",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.percentages.understands-percentage-as-out-of-100" },
  ],
};

export const calculatesAreaRectangleCompoundCompetency: Competency = {
  id: "math.measurement.calculates-area-rectangle-compound",
  nameKey: "competency.math.measurement.calculates-area-rectangle-compound.name",
  descriptionKey: "competency.math.measurement.calculates-area-rectangle-compound.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.16",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.measurement.calculates-area-rectangle-compound" },
  ],
};

export const estimatesLengthMassVolumeCompetency: Competency = {
  id: "math.measurement.estimates-length-mass-volume",
  nameKey: "competency.math.measurement.estimates-length-mass-volume.name",
  descriptionKey: "competency.math.measurement.estimates-length-mass-volume.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.17",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.measurement.estimates-length-mass-volume" }],
};

export const readsScaleWithUnlabelledDivisionsCompetency: Competency = {
  id: "math.measurement.reads-scale-with-unlabelled-divisions",
  nameKey: "competency.math.measurement.reads-scale-with-unlabelled-divisions.name",
  descriptionKey:
    "competency.math.measurement.reads-scale-with-unlabelled-divisions.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.18",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.measurement.reads-scale-with-unlabelled-divisions" },
  ],
};

export const calculatesDurationsCrossingHoursMidnightCompetency: Competency = {
  id: "math.time.calculates-durations-crossing-hours-midnight",
  nameKey: "competency.math.time.calculates-durations-crossing-hours-midnight.name",
  descriptionKey:
    "competency.math.time.calculates-durations-crossing-hours-midnight.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.19",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.time.calculates-durations-crossing-hours-midnight" },
  ],
};

export const usesCalendarDateWeeksAheadCompetency: Competency = {
  id: "math.time.uses-calendar-date-weeks-ahead",
  nameKey: "competency.math.time.uses-calendar-date-weeks-ahead.name",
  descriptionKey: "competency.math.time.uses-calendar-date-weeks-ahead.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.20",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.time.uses-calendar-date-weeks-ahead" }],
};

export const measuresDrawsAngleWithProtractorCompetency: Competency = {
  id: "math.geometry.measures-draws-angle-with-protractor",
  nameKey: "competency.math.geometry.measures-draws-angle-with-protractor.name",
  descriptionKey:
    "competency.math.geometry.measures-draws-angle-with-protractor.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.21",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.geometry.measures-draws-angle-with-protractor" },
  ],
};

export const anglesOnLineAndAroundPointCompetency: Competency = {
  id: "math.geometry.angles-on-line-and-around-point",
  nameKey: "competency.math.geometry.angles-on-line-and-around-point.name",
  descriptionKey: "competency.math.geometry.angles-on-line-and-around-point.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.22",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.geometry.angles-on-line-and-around-point" }],
};

export const triangleAnglesSum180Competency: Competency = {
  id: "math.geometry.triangle-angles-sum-180",
  nameKey: "competency.math.geometry.triangle-angles-sum-180.name",
  descriptionKey: "competency.math.geometry.triangle-angles-sum-180.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.23",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.geometry.triangle-angles-sum-180" }],
};

export const plotsReadsCoordinatesFirstQuadrantCompetency: Competency = {
  id: "math.geometry.plots-reads-coordinates-first-quadrant",
  nameKey: "competency.math.geometry.plots-reads-coordinates-first-quadrant.name",
  descriptionKey:
    "competency.math.geometry.plots-reads-coordinates-first-quadrant.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.24",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.geometry.plots-reads-coordinates-first-quadrant" },
  ],
};

export const translatesReflectsShapeOnGridCompetency: Competency = {
  id: "math.geometry.translates-reflects-shape-on-grid",
  nameKey: "competency.math.geometry.translates-reflects-shape-on-grid.name",
  descriptionKey: "competency.math.geometry.translates-reflects-shape-on-grid.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.25",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.geometry.translates-reflects-shape-on-grid" },
  ],
};

export const drawsReadsLineGraphTrendCompetency: Competency = {
  id: "math.data-graphs.draws-reads-line-graph-trend",
  nameKey: "competency.math.data-graphs.draws-reads-line-graph-trend.name",
  descriptionKey: "competency.math.data-graphs.draws-reads-line-graph-trend.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.26",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.data-graphs.draws-reads-line-graph-trend" }],
};

export const findsModeRangeDataSetCompetency: Competency = {
  id: "math.data-graphs.finds-mode-range-data-set",
  nameKey: "competency.math.data-graphs.finds-mode-range-data-set.name",
  descriptionKey: "competency.math.data-graphs.finds-mode-range-data-set.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.27",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.data-graphs.finds-mode-range-data-set" }],
};

export const usesSymbolBoxForUnknownCompetency: Competency = {
  id: "math.mathematical-reasoning.uses-symbol-box-for-unknown",
  nameKey: "competency.math.mathematical-reasoning.uses-symbol-box-for-unknown.name",
  descriptionKey:
    "competency.math.mathematical-reasoning.uses-symbol-box-for-unknown.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.28",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.mathematical-reasoning.uses-symbol-box-for-unknown" },
  ],
};

export const describesRelationshipBetweenColumnsCompetency: Competency = {
  id: "math.mathematical-reasoning.describes-relationship-between-columns",
  nameKey:
    "competency.math.mathematical-reasoning.describes-relationship-between-columns.name",
  descriptionKey:
    "competency.math.mathematical-reasoning.describes-relationship-between-columns.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.29",
  prerequisiteIds: [],
  scoreInputs: [
    {
      kind: "activity",
      id: "math.mathematical-reasoning.describes-relationship-between-columns",
    },
  ],
};

export const solvesMultiStepMixedOperationsUnitsCompetency: Competency = {
  id: "math.problem-solving.solves-multi-step-mixed-operations-units",
  nameKey: "competency.math.problem-solving.solves-multi-step-mixed-operations-units.name",
  descriptionKey:
    "competency.math.problem-solving.solves-multi-step-mixed-operations-units.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.30",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.problem-solving.solves-multi-step-mixed-operations-units" },
  ],
};

export const worksSystematicallyAllSolutionsCompetency: Competency = {
  id: "math.problem-solving.works-systematically-all-solutions",
  nameKey: "competency.math.problem-solving.works-systematically-all-solutions.name",
  descriptionKey:
    "competency.math.problem-solving.works-systematically-all-solutions.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.31",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.problem-solving.works-systematically-all-solutions" },
  ],
};

export const explainsMethodAloudCompetency: Competency = {
  id: "math.problem-solving.explains-method-aloud",
  nameKey: "competency.math.problem-solving.explains-method-aloud.name",
  descriptionKey: "competency.math.problem-solving.explains-method-aloud.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G4.32",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.problem-solving.explains-method-aloud" }],
};

/** Every new Grade 4 competency added by this sub-phase, in `skillsReference.ts` bullet order. */
export const g4Competencies: Competency[] = [
  readsWritesOrdersToMillionCompetency,
  extendsPlaceValueToMillionsCompetency,
  addSubtractFourDigitAcrossZerosCompetency,
  knowsTablesTo12x12Competency,
  multipliesThreeDigitByOneDigitCompetency,
  dividesThreeDigitByOneDigitWithRemainderCompetency,
  roundingCompensationMentallyCompetency,
  instantTableFactRecallCompetency,
  comparesOrdersFractionsDifferentDenominatorsCompetency,
  convertsImproperFractionsMixedNumbersCompetency,
  findsFractionOfQuantityCompetency,
  tenthsHundredthsAsDecimalsNumberLineCompetency,
  addSubtractDecimalsTwoPlacesCompetency,
  understandsPercentageAsOutOf100Competency,
  calculatesAreaRectangleCompoundCompetency,
  estimatesLengthMassVolumeCompetency,
  readsScaleWithUnlabelledDivisionsCompetency,
  calculatesDurationsCrossingHoursMidnightCompetency,
  usesCalendarDateWeeksAheadCompetency,
  measuresDrawsAngleWithProtractorCompetency,
  anglesOnLineAndAroundPointCompetency,
  triangleAnglesSum180Competency,
  plotsReadsCoordinatesFirstQuadrantCompetency,
  translatesReflectsShapeOnGridCompetency,
  drawsReadsLineGraphTrendCompetency,
  findsModeRangeDataSetCompetency,
  usesSymbolBoxForUnknownCompetency,
  describesRelationshipBetweenColumnsCompetency,
  solvesMultiStepMixedOperationsUnitsCompetency,
  worksSystematicallyAllSolutionsCompetency,
  explainsMethodAloudCompetency,
];
