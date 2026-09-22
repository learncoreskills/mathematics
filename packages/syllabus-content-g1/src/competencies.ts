import type { Competency } from "@learncoreskills/competency-model";

/**
 * 031-syllabus-activities-coverage, Sub-phase 3.G1: one `Competency` per T008-listed uncovered
 * `mathematics.G1.<index>` syllabus bullet. Every entry here is `targetGrade: 1` with
 * `gradeCount >= 2` (Constitution Principle III / FR-004 — no baseline exemption at this tier).
 * `frameworkSkillId` is the exact `mathematics.G1.<index>` linkage back to `skillsReference.ts`,
 * per data-model.md.
 */

export const readsWritesNumbersTo100Competency: Competency = {
  id: "math.number-sense.reads-writes-to-100",
  nameKey: "competency.math.number-sense.reads-writes-to-100.name",
  descriptionKey: "competency.math.number-sense.reads-writes-to-100.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G1.1",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.number-sense.reads-writes-to-100" }],
};

export const numberBondsWithin10Competency: Competency = {
  id: "math.addition.number-bonds-within-10",
  nameKey: "competency.math.addition.number-bonds-within-10.name",
  descriptionKey: "competency.math.addition.number-bonds-within-10.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G1.6",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.addition.number-bonds-within-10" }],
};

export const addSubtractWithin20MentallyCompetency: Competency = {
  id: "math.mental-mathematics.add-subtract-within-20",
  nameKey: "competency.math.mental-mathematics.add-subtract-within-20.name",
  descriptionKey: "competency.math.mental-mathematics.add-subtract-within-20.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G1.11",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.mental-mathematics.add-subtract-within-20" }],
};

export const halfAndQuarterCompetency: Competency = {
  id: "math.fractions.half-and-quarter",
  nameKey: "competency.math.fractions.half-and-quarter.name",
  descriptionKey: "competency.math.fractions.half-and-quarter.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G1.12",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.fractions.half-and-quarter" }],
};

export const measuresLengthInCmCompetency: Competency = {
  id: "math.measurement.length-in-cm",
  nameKey: "competency.math.measurement.length-in-cm.name",
  descriptionKey: "competency.math.measurement.length-in-cm.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G1.13",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.measurement.length-in-cm" }],
};

export const measurementVocabularyCompetency: Competency = {
  id: "math.measurement.vocabulary",
  nameKey: "competency.math.measurement.vocabulary.name",
  descriptionKey: "competency.math.measurement.vocabulary.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G1.14",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.measurement.vocabulary" }],
};

export const tellsTimeHourHalfHourCompetency: Competency = {
  id: "math.time.hour-half-hour",
  nameKey: "competency.math.time.hour-half-hour.name",
  descriptionKey: "competency.math.time.hour-half-hour.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G1.15",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.time.hour-half-hour" }],
};

export const monthsAndSeasonsCompetency: Competency = {
  id: "math.time.months-and-seasons",
  nameKey: "competency.math.time.months-and-seasons.name",
  descriptionKey: "competency.math.time.months-and-seasons.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G1.16",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.time.months-and-seasons" }],
};

export const names2dAnd3dShapesCompetency: Competency = {
  id: "math.geometry.names-2d-3d-shapes",
  nameKey: "competency.math.geometry.names-2d-3d-shapes.name",
  descriptionKey: "competency.math.geometry.names-2d-3d-shapes.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G1.17",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.geometry.names-2d-3d-shapes" }],
};

export const shapeOrientationInvarianceCompetency: Competency = {
  id: "math.geometry.shape-orientation-invariance",
  nameKey: "competency.math.geometry.shape-orientation-invariance.name",
  descriptionKey: "competency.math.geometry.shape-orientation-invariance.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G1.18",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.geometry.shape-orientation-invariance" }],
};

export const describesRouteCompetency: Competency = {
  id: "math.geometry.describes-route",
  nameKey: "competency.math.geometry.describes-route.name",
  descriptionKey: "competency.math.geometry.describes-route.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G1.19",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.geometry.describes-route" }],
};

export const sortsObjectsByCriterionCompetency: Competency = {
  id: "math.mathematical-reasoning.sorts-objects-by-criterion",
  nameKey: "competency.math.mathematical-reasoning.sorts-objects-by-criterion.name",
  descriptionKey: "competency.math.mathematical-reasoning.sorts-objects-by-criterion.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G1.20",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.mathematical-reasoning.sorts-objects-by-criterion" }],
};

export const readsSimplePictogramCompetency: Competency = {
  id: "math.data-graphs.reads-simple-pictogram",
  nameKey: "competency.math.data-graphs.reads-simple-pictogram.name",
  descriptionKey: "competency.math.data-graphs.reads-simple-pictogram.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G1.21",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.data-graphs.reads-simple-pictogram" }],
};

export const continuesRepeatingPatternCompetency: Competency = {
  id: "math.mathematical-reasoning.continues-repeating-pattern",
  nameKey: "competency.math.mathematical-reasoning.continues-repeating-pattern.name",
  descriptionKey:
    "competency.math.mathematical-reasoning.continues-repeating-pattern.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G1.22",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.mathematical-reasoning.continues-repeating-pattern" },
  ],
};

export const chooseAdditionOrSubtractionCompetency: Competency = {
  id: "math.problem-solving.choose-addition-or-subtraction",
  nameKey: "competency.math.problem-solving.choose-addition-or-subtraction.name",
  descriptionKey: "competency.math.problem-solving.choose-addition-or-subtraction.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 2,
  frameworkSkillId: "mathematics.G1.23",
  prerequisiteIds: [],
  scoreInputs: [
    { kind: "activity", id: "math.problem-solving.choose-addition-or-subtraction" },
  ],
};

/** Every new Grade 1 competency added by this sub-phase, in `skillsReference.ts` bullet order. */
export const g1Competencies: Competency[] = [
  readsWritesNumbersTo100Competency,
  numberBondsWithin10Competency,
  addSubtractWithin20MentallyCompetency,
  halfAndQuarterCompetency,
  measuresLengthInCmCompetency,
  measurementVocabularyCompetency,
  tellsTimeHourHalfHourCompetency,
  monthsAndSeasonsCompetency,
  names2dAnd3dShapesCompetency,
  shapeOrientationInvarianceCompetency,
  describesRouteCompetency,
  sortsObjectsByCriterionCompetency,
  readsSimplePictogramCompetency,
  continuesRepeatingPatternCompetency,
  chooseAdditionOrSubtractionCompetency,
];
