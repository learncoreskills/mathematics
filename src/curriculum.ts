import type { Competency } from "@learncoreskills/competency-model";
import { validateCompetencyModel } from "@learncoreskills/competency-model";
import packageCompetencies from "./competencies.json" with { type: "json" };
import { ACTIVITY_IDS } from "./syllabus/activityIds.js";

/** 017-baseline-mastery-tracking: soft prerequisite on the baseline concrete-arithmetic skill. */
export const mentalAdditionCompetency: Competency = {
  id: "math.addition.mental",
  nameKey: "competency.math.addition.mental.name",
  descriptionKey: "competency.math.addition.mental.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 5,
  /** Best-effort match: the framework has no separate mental-fluency bullet per operation at G1,
   *  only "Adds and subtracts within 20." (index 7) — closest single bullet, not an exact 1:1. */
  frameworkSkillId: "mathematics.G1.12",
  prerequisiteIds: ["math.addition.baseline-concrete"],
  scoreInputs: [
    { kind: "activity", id: "math.addition.mental" },
    { kind: "competency", id: "math.addition.baseline-concrete" },
  ],
};

/**
 * 014-mental-subtraction-multiplication-division-exercise FR-012: soft prerequisite on addition.
 * 017-baseline-mastery-tracking: also a soft prerequisite on the baseline concrete-arithmetic skill.
 */
export const mentalSubtractionCompetency: Competency = {
  id: "math.subtraction.mental",
  nameKey: "competency.math.subtraction.mental.name",
  descriptionKey: "competency.math.subtraction.mental.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 5,
  /** Best-effort match: closest single G1 bullet describing subtraction as a concept, since the
   *  framework has no separate mental-fluency bullet per operation at G1 — not an exact 1:1. */
  frameworkSkillId: "mathematics.G1.17",
  prerequisiteIds: ["math.addition.mental", "math.addition.baseline-concrete"],
  scoreInputs: [
    { kind: "activity", id: "math.subtraction.mental" },
    { kind: "competency", id: "math.addition.mental" },
    { kind: "competency", id: "math.addition.baseline-concrete" },
  ],
};

export const mentalMultiplicationCompetency: Competency = {
  id: "math.multiplication.mental",
  nameKey: "competency.math.multiplication.mental.name",
  descriptionKey: "competency.math.multiplication.mental.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 5,
  /** Best-effort match: closest single G1 bullet describing multiplication as a concept, since the
   *  framework has no separate mental-fluency bullet per operation at G1 — not an exact 1:1. */
  frameworkSkillId: "mathematics.G1.18",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.multiplication.mental" }],
};

/** 014-mental-subtraction-multiplication-division-exercise FR-012: soft prerequisite on multiplication. */
export const mentalDivisionCompetency: Competency = {
  id: "math.division.mental",
  nameKey: "competency.math.division.mental.name",
  descriptionKey: "competency.math.division.mental.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 5,
  /** Best-effort match: closest single G1 bullet describing division as a concept (sharing
   *  equally), since the framework has no separate mental-fluency bullet per operation — not an
   *  exact 1:1. */
  frameworkSkillId: "mathematics.G1.19",
  prerequisiteIds: ["math.multiplication.mental"],
  scoreInputs: [
    { kind: "activity", id: "math.division.mental" },
    { kind: "competency", id: "math.multiplication.mental" },
  ],
};

/**
 * The ten pre-school baseline ("P" tier) mathematics competencies (017-baseline-mastery-tracking).
 * Each has a single difficulty level (gradeCount: 1, per the feature's Clarifications and the
 * v1.7.0 constitution amendment) and no prerequisites of its own — baseline is the earliest tier.
 * `frameworkSkillId` deliberately matches the laddered `preschool-*` competency (syllabus-content-p)
 * that superseded this one's ground, on the framework's now-34-bullet P list (E1-E34,
 * docs/product/PRESCHOOL-READINESS.md) — same collision as before that expansion, still resolved
 * in `allCompetencies`'s favour of the later, laddered entry (buildMathematicsSyllabusGrade).
 */
export const baselineCountingCompetency: Competency = {
  id: "math.number-sense.baseline-counting",
  nameKey: "competency.math.number-sense.baseline-counting.name",
  descriptionKey: "competency.math.number-sense.baseline-counting.description",
  subjectId: "mathematics",
  targetGrade: "P",
  gradeCount: 1,
  frameworkSkillId: "mathematics.P.2", // E3, shared with preschoolCardinalityCompetency
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.number-sense.baseline-counting" }],
};

export const baselineSubitizingCompetency: Competency = {
  id: "math.number-sense.baseline-subitizing",
  nameKey: "competency.math.number-sense.baseline-subitizing.name",
  descriptionKey: "competency.math.number-sense.baseline-subitizing.description",
  subjectId: "mathematics",
  targetGrade: "P",
  gradeCount: 1,
  frameworkSkillId: "mathematics.P.4", // E5, shared with preschoolSubitizingCompetency
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.number-sense.baseline-subitizing" }],
};

export const baselineDigitsCompetency: Competency = {
  id: "math.number-sense.baseline-digits",
  nameKey: "competency.math.number-sense.baseline-digits.name",
  descriptionKey: "competency.math.number-sense.baseline-digits.description",
  subjectId: "mathematics",
  targetGrade: "P",
  gradeCount: 1,
  frameworkSkillId: "mathematics.P.7", // E8, shared with preschoolNumeralsCompetency
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.number-sense.baseline-digits" }],
};

export const baselineCompareGroupsCompetency: Competency = {
  id: "math.comparing-ordering.baseline-groups",
  nameKey: "competency.math.comparing-ordering.baseline-groups.name",
  descriptionKey: "competency.math.comparing-ordering.baseline-groups.description",
  subjectId: "mathematics",
  targetGrade: "P",
  gradeCount: 1,
  frameworkSkillId: "mathematics.P.11", // E12, shared with preschoolMoreFewerSameCompetency
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.comparing-ordering.baseline-groups" }],
};

export const baselineConcreteArithmeticCompetency: Competency = {
  id: "math.addition.baseline-concrete",
  nameKey: "competency.math.addition.baseline-concrete.name",
  descriptionKey: "competency.math.addition.baseline-concrete.description",
  subjectId: "mathematics",
  targetGrade: "P",
  gradeCount: 1,
  frameworkSkillId: "mathematics.P.15", // E16, shared with preschoolCombineCompetency
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.addition.baseline-concrete" }],
};

export const baselineDirectComparisonCompetency: Competency = {
  id: "math.measurement.baseline-comparison",
  nameKey: "competency.math.measurement.baseline-comparison.name",
  descriptionKey: "competency.math.measurement.baseline-comparison.description",
  subjectId: "mathematics",
  targetGrade: "P",
  gradeCount: 1,
  frameworkSkillId: "mathematics.P.24", // E25, shared with preschoolDirectComparisonCompetency
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.measurement.baseline-comparison" }],
};

export const baselineDayOrderCompetency: Competency = {
  id: "math.time.baseline-day-order",
  nameKey: "competency.math.time.baseline-day-order.name",
  descriptionKey: "competency.math.time.baseline-day-order.description",
  subjectId: "mathematics",
  targetGrade: "P",
  gradeCount: 1,
  frameworkSkillId: "mathematics.P.30", // E31, shared with preschoolPartsOfDayCompetency
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.time.baseline-day-order" }],
};

export const baselineDaysOfWeekCompetency: Competency = {
  id: "math.time.baseline-days-of-week",
  nameKey: "competency.math.time.baseline-days-of-week.name",
  descriptionKey: "competency.math.time.baseline-days-of-week.description",
  subjectId: "mathematics",
  targetGrade: "P",
  gradeCount: 1,
  frameworkSkillId: "mathematics.P.31", // E32, shared with preschoolDaysOfWeekCompetency
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.time.baseline-days-of-week" }],
};

export const baselineShapesCompetency: Competency = {
  id: "math.geometry.baseline-shapes",
  nameKey: "competency.math.geometry.baseline-shapes.name",
  descriptionKey: "competency.math.geometry.baseline-shapes.description",
  subjectId: "mathematics",
  targetGrade: "P",
  gradeCount: 1,
  frameworkSkillId: "mathematics.P.19", // E20, shared with preschoolShapes2dCompetency
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.geometry.baseline-shapes" }],
};

export const baselinePositionCompetency: Competency = {
  id: "math.geometry.baseline-position",
  nameKey: "competency.math.geometry.baseline-position.name",
  descriptionKey: "competency.math.geometry.baseline-position.description",
  subjectId: "mathematics",
  targetGrade: "P",
  gradeCount: 1,
  frameworkSkillId: "mathematics.P.22", // E23, shared with preschoolPositionWordsCompetency
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.geometry.baseline-position" }],
};

/**
 * The eight Grade 1-5 number-sense competencies (020-number-sense-g1-g5). Unlike the baseline
 * ("P") tier above, none of these is a single-flat-level competency — Constitution Principle III
 * requires every competency positioned within the Grade 1-5 scale to expose multiple internal
 * difficulty levels, so each `gradeCount` is > 1 and adapts automatically per child via the
 * existing per-topic grade progression (019-per-topic-grade-progression), exactly like the four
 * mental-arithmetic competencies below. `targetGrade` records the framework grade each skill is
 * introduced/grouped under for radar/report display, independent of its internal difficulty ramp.
 */
export const numberSenseCountingRangeCompetency: Competency = {
  id: "math.number-sense.counting-range",
  nameKey: "competency.math.number-sense.counting-range.name",
  descriptionKey: "competency.math.number-sense.counting-range.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 4,
  frameworkSkillId: "mathematics.G1.0",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.number-sense.counting-range" }],
};

export const numberSenseSkipCountingCompetency: Competency = {
  id: "math.number-sense.skip-counting",
  nameKey: "competency.math.number-sense.skip-counting.name",
  descriptionKey: "competency.math.number-sense.skip-counting.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 5,
  frameworkSkillId: "mathematics.G1.3",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.number-sense.skip-counting" }],
};

export const numberSenseOddEvenCompetency: Competency = {
  id: "math.number-sense.odd-even",
  nameKey: "competency.math.number-sense.odd-even.name",
  descriptionKey: "competency.math.number-sense.odd-even.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 5,
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.number-sense.odd-even" }],
};

export const numberSenseOrdinalsCompetency: Competency = {
  id: "math.number-sense.ordinals",
  nameKey: "competency.math.number-sense.ordinals.name",
  descriptionKey: "competency.math.number-sense.ordinals.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 5,
  frameworkSkillId: "mathematics.G1.7",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.number-sense.ordinals" }],
};

export const numberSenseNegativeNumbersCompetency: Competency = {
  id: "math.number-sense.negative-numbers",
  nameKey: "competency.math.number-sense.negative-numbers.name",
  descriptionKey: "competency.math.number-sense.negative-numbers.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 5,
  frameworkSkillId: "mathematics.G4.1",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.number-sense.negative-numbers" }],
};

export const numberSensePrimesFactorsCompetency: Competency = {
  id: "math.number-sense.primes-factors",
  nameKey: "competency.math.number-sense.primes-factors.name",
  descriptionKey: "competency.math.number-sense.primes-factors.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 5,
  frameworkSkillId: "mathematics.G5.1",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.number-sense.primes-factors" }],
};

export const numberSenseSquaresCompetency: Competency = {
  id: "math.number-sense.squares",
  nameKey: "competency.math.number-sense.squares.name",
  descriptionKey: "competency.math.number-sense.squares.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 5,
  frameworkSkillId: "mathematics.G5.3",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.number-sense.squares" }],
};

export const numberSenseRomanNumeralsCompetency: Competency = {
  id: "math.number-sense.roman-numerals",
  nameKey: "competency.math.number-sense.roman-numerals.name",
  descriptionKey: "competency.math.number-sense.roman-numerals.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 5,
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.number-sense.roman-numerals" }],
};

/**
 * The four Grade 1-5 place-value competencies (021-place-value-g1-g5). Same rationale as the
 * number-sense competencies above: every one is positioned within the Grade 1-5 scale, so per
 * Constitution Principle III each exposes multiple internal difficulty levels (`gradeCount: 5`)
 * rather than the baseline tier's single-flat-level exemption.
 */
export const placeValueUnderstandingCompetency: Competency = {
  id: "math.place-value.understanding",
  nameKey: "competency.math.place-value.understanding.name",
  descriptionKey: "competency.math.place-value.understanding.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 5,
  frameworkSkillId: "mathematics.G1.9",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.place-value.understanding" }],
};

export const placeValuePowersOfTenCompetency: Competency = {
  id: "math.place-value.powers-of-ten",
  nameKey: "competency.math.place-value.powers-of-ten.name",
  descriptionKey: "competency.math.place-value.powers-of-ten.description",
  subjectId: "mathematics",
  targetGrade: 3,
  gradeCount: 5,
  frameworkSkillId: "mathematics.G3.5",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.place-value.powers-of-ten" }],
};

export const placeValueRoundingCompetency: Competency = {
  id: "math.place-value.rounding",
  nameKey: "competency.math.place-value.rounding.name",
  descriptionKey: "competency.math.place-value.rounding.description",
  subjectId: "mathematics",
  targetGrade: 4,
  gradeCount: 5,
  frameworkSkillId: "mathematics.G4.6",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.place-value.rounding" }],
};

export const placeValueMultiplyDivideTenCompetency: Competency = {
  id: "math.place-value.multiply-divide-ten",
  nameKey: "competency.math.place-value.multiply-divide-ten.name",
  descriptionKey: "competency.math.place-value.multiply-divide-ten.description",
  subjectId: "mathematics",
  targetGrade: 5,
  gradeCount: 5,
  frameworkSkillId: "mathematics.G5.7",
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "math.place-value.multiply-divide-ten" }],
};

/**
 * Every competency this subject defines (029-independent-deployment: relocated verbatim from the
 * framework's former curriculum.ts, which owned this data before mathematics became an
 * independently-deployed subject — SubjectModule.competencies, contracts/subject-contract.md §2).
 */
export const allCompetencies: Competency[] = [
  mentalAdditionCompetency,
  mentalSubtractionCompetency,
  mentalMultiplicationCompetency,
  mentalDivisionCompetency,
  baselineCountingCompetency,
  baselineSubitizingCompetency,
  baselineDigitsCompetency,
  baselineCompareGroupsCompetency,
  baselineConcreteArithmeticCompetency,
  baselineDirectComparisonCompetency,
  baselineDayOrderCompetency,
  baselineDaysOfWeekCompetency,
  baselineShapesCompetency,
  baselinePositionCompetency,
  numberSenseCountingRangeCompetency,
  numberSenseSkipCountingCompetency,
  numberSenseOddEvenCompetency,
  numberSenseOrdinalsCompetency,
  numberSenseNegativeNumbersCompetency,
  numberSensePrimesFactorsCompetency,
  numberSenseSquaresCompetency,
  numberSenseRomanNumeralsCompetency,
  placeValueUnderstandingCompetency,
  placeValuePowersOfTenCompetency,
  placeValueRoundingCompetency,
  placeValueMultiplyDivideTenCompetency,
  // Grade, preschool and per-skill competencies (data, see competencies.json).
  ...(packageCompetencies as unknown as Competency[]),
];

/**
 * Fails fast at import time if this subject's own data (prerequisiteIds, scoreInputs) is
 * malformed (024-syllabus-competency-score) — a `kind: "activity"` scoreInput's `id` is a
 * Competency.id (this file's own self-referencing convention: an activity's score is scoped by
 * the competency its questions are tagged with, not by ExerciseDefinition.key, since
 * MasterySignal only carries competencyId), so the known-competency-id list doubles as the
 * known-activity-id list here.
 */
const curriculumValidation = validateCompetencyModel(
  [{ id: "mathematics", nameKey: "subject.mathematics.name" }],
  allCompetencies,
  [...allCompetencies.map((c) => c.id), ...new Set(Object.values(ACTIVITY_IDS))],
);
/* v8 ignore start -- the shipped data is valid; this guards future edits */
if (!curriculumValidation.valid) {
  throw new Error(
    `curriculum.ts: invalid competency model: ${JSON.stringify(curriculumValidation.errors)}`,
  );
}
/* v8 ignore stop */

export interface MathematicsArea {
  /** Stable key, also the second segment of a `math.<areaKey>.*` competency id (see below). */
  areaKey: string;
  /** Translation key (Constitution Principle VII), resolved by apps/web's
   *  `resolveContent()`/`i18n/contentStrings.ts` (someimprovements.md #13). */
  nameKey: string;
  /** English fallback display text, used when `nameKey` has no translation entry yet. */
  label: string;
}

/**
 * The top-level mathematics areas from `docs/product/CURRICULUM.md`, in that document's order
 * (012-progression-radar-chart, one radar axis per area). `docs/product/CURRICULUM.md` is
 * explicitly a placeholder ("the exact competency tree still needs to be defined in detail") — as
 * more of it is broken into real competencies, `allCompetencies` grows without this list needing
 * to change.
 */
export const mathematicsAreas: MathematicsArea[] = [
  { areaKey: "number-sense", nameKey: "curriculum.area.number-sense", label: "Number sense" },
  { areaKey: "place-value", nameKey: "curriculum.area.place-value", label: "Place value" },
  {
    areaKey: "comparing-ordering",
    nameKey: "curriculum.area.comparing-ordering",
    label: "Comparing & ordering",
  },
  { areaKey: "addition", nameKey: "curriculum.area.addition", label: "Addition" },
  { areaKey: "subtraction", nameKey: "curriculum.area.subtraction", label: "Subtraction" },
  { areaKey: "multiplication", nameKey: "curriculum.area.multiplication", label: "Multiplication" },
  { areaKey: "division", nameKey: "curriculum.area.division", label: "Division" },
  {
    areaKey: "mental-mathematics",
    nameKey: "curriculum.area.mental-mathematics",
    label: "Mental mathematics",
  },
  { areaKey: "fractions", nameKey: "curriculum.area.fractions", label: "Fractions" },
  { areaKey: "decimals", nameKey: "curriculum.area.decimals", label: "Decimals" },
  { areaKey: "percentages", nameKey: "curriculum.area.percentages", label: "Percentages" },
  { areaKey: "measurement", nameKey: "curriculum.area.measurement", label: "Measurement" },
  { areaKey: "money", nameKey: "curriculum.area.money", label: "Money" },
  { areaKey: "time", nameKey: "curriculum.area.time", label: "Time" },
  { areaKey: "geometry", nameKey: "curriculum.area.geometry", label: "Geometry" },
  { areaKey: "data-graphs", nameKey: "curriculum.area.data-graphs", label: "Data and graphs" },
  {
    areaKey: "mathematical-reasoning",
    nameKey: "curriculum.area.mathematical-reasoning",
    label: "Mathematical reasoning",
  },
  { areaKey: "problem-solving", nameKey: "curriculum.area.problem-solving", label: "Problem solving" },
];

/**
 * Maps a competency to one of `mathematicsAreas`'s keys, derived from the second segment of its
 * namespaced id (e.g. `math.addition.mental` -> `"addition"`) — content-authoring convention, not
 * a schema field (research.md: keeps `@learncoreskills/competency-model` untouched). Returns
 * `undefined` for a competency whose id doesn't follow this convention or names an unknown area.
 */
export function getMathematicsAreaForCompetency(competency: Competency): string | undefined {
  const [subject, areaKey] = competency.id.split(".");
  if (subject !== "math") return undefined;
  return mathematicsAreas.some((area) => area.areaKey === areaKey) ? areaKey : undefined;
}
