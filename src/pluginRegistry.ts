import { baselineCalendarTimeBasicsPlugin } from "@learncoreskills/baseline-calendar-time-basics";
import { baselineConcreteAdditionSubtractionPlugin } from "@learncoreskills/baseline-concrete-addition-subtraction";
import { baselineCountingQuantitiesPlugin } from "@learncoreskills/baseline-counting-quantities";
import { baselineDirectComparisonPlugin } from "@learncoreskills/baseline-direct-comparison";
import { baselinePositionalLanguagePlugin } from "@learncoreskills/baseline-positional-language";
import { baselineShapeRecognitionPlugin } from "@learncoreskills/baseline-shape-recognition";
import { mentalAdditionPlugin } from "@learncoreskills/mental-addition";
import { mentalDivisionPlugin } from "@learncoreskills/mental-division";
import { mentalMultiplicationPlugin } from "@learncoreskills/mental-multiplication";
import { mentalSubtractionPlugin } from "@learncoreskills/mental-subtraction";
import { numberSenseCountingRangePlugin } from "@learncoreskills/number-sense-counting-range";
import { numberSenseNegativeNumbersPlugin } from "@learncoreskills/number-sense-negative-numbers";
import { numberSenseOddEvenPlugin } from "@learncoreskills/number-sense-odd-even";
import { numberSenseOrdinalsPlugin } from "@learncoreskills/number-sense-ordinals";
import { numberSensePrimesFactorsPlugin } from "@learncoreskills/number-sense-primes-factors";
import { numberSenseRomanNumeralsPlugin } from "@learncoreskills/number-sense-roman-numerals";
import { numberSenseSkipCountingPlugin } from "@learncoreskills/number-sense-skip-counting";
import { numberSenseSquaresPlugin } from "@learncoreskills/number-sense-squares";
import { placeValueMultiplyDivideTenPlugin } from "@learncoreskills/place-value-multiply-divide-ten";
import { placeValuePowersOfTenPlugin } from "@learncoreskills/place-value-powers-of-ten";
import { placeValueRoundingPlugin } from "@learncoreskills/place-value-rounding";
import { placeValueUnderstandingPlugin } from "@learncoreskills/place-value-understanding";
import { createRegistry } from "@learncoreskills/plugin-engine";
import { g1Competencies, g1Plugins } from "@learncoreskills/syllabus-content-g1";
import { g2Competencies, g2Plugins } from "@learncoreskills/syllabus-content-g2";
import { g3Competencies, g3Plugins } from "@learncoreskills/syllabus-content-g3";
import { g4Competencies, g4Plugins } from "@learncoreskills/syllabus-content-g4";
import { g5Competencies, g5Plugins } from "@learncoreskills/syllabus-content-g5";

import {
  baselineCompareGroupsCompetency,
  baselineConcreteArithmeticCompetency,
  baselineCountingCompetency,
  baselineDayOrderCompetency,
  baselineDaysOfWeekCompetency,
  baselineDigitsCompetency,
  baselineDirectComparisonCompetency,
  baselinePositionCompetency,
  baselineShapesCompetency,
  baselineSubitizingCompetency,
  mentalAdditionCompetency,
  mentalDivisionCompetency,
  mentalMultiplicationCompetency,
  mentalSubtractionCompetency,
  numberSenseCountingRangeCompetency,
  numberSenseNegativeNumbersCompetency,
  numberSenseOddEvenCompetency,
  numberSenseOrdinalsCompetency,
  numberSensePrimesFactorsCompetency,
  numberSenseRomanNumeralsCompetency,
  numberSenseSkipCountingCompetency,
  numberSenseSquaresCompetency,
  placeValueMultiplyDivideTenCompetency,
  placeValuePowersOfTenCompetency,
  placeValueRoundingCompetency,
  placeValueUnderstandingCompetency,
} from "./curriculum.js";

/** This subject's own plugin registry — createRegistry/validatePluginRegistry reused unchanged
 *  from @learncoreskills/plugin-engine (Constitution Principle V), just fed this subject's own
 *  plugins/competencies instead of the framework importing them statically. */
export const mathPluginRegistry = createRegistry(
  [
    mentalAdditionPlugin,
    mentalSubtractionPlugin,
    mentalMultiplicationPlugin,
    mentalDivisionPlugin,
    baselineCountingQuantitiesPlugin,
    baselineConcreteAdditionSubtractionPlugin,
    baselineDirectComparisonPlugin,
    baselineCalendarTimeBasicsPlugin,
    baselineShapeRecognitionPlugin,
    baselinePositionalLanguagePlugin,
    numberSenseCountingRangePlugin,
    numberSenseSkipCountingPlugin,
    numberSenseOddEvenPlugin,
    numberSenseOrdinalsPlugin,
    numberSenseNegativeNumbersPlugin,
    numberSensePrimesFactorsPlugin,
    numberSenseSquaresPlugin,
    numberSenseRomanNumeralsPlugin,
    placeValueUnderstandingPlugin,
    placeValuePowersOfTenPlugin,
    placeValueRoundingPlugin,
    placeValueMultiplyDivideTenPlugin,
    // 031-syllabus-activities-coverage, Sub-phase 3.G1 (append only, per FR-008).
    ...g1Plugins,
    // 031-syllabus-activities-coverage, Sub-phase 3.G2 (append only, same rule).
    ...g2Plugins,
    // 031-syllabus-activities-coverage, Sub-phase 3.G3 (append only, same rule).
    ...g3Plugins,
    // 031-syllabus-activities-coverage, Sub-phase 3.G4 (append only, same rule).
    ...g4Plugins,
    // 031-syllabus-activities-coverage, Sub-phase 3.G5 (append only, same rule).
    ...g5Plugins,
  ],
  [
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
    // 031-syllabus-activities-coverage, Sub-phase 3.G1 (append only, per FR-008).
    ...g1Competencies,
    // 031-syllabus-activities-coverage, Sub-phase 3.G2 (append only, same rule).
    ...g2Competencies,
    // 031-syllabus-activities-coverage, Sub-phase 3.G3 (append only, same rule).
    ...g3Competencies,
    // 031-syllabus-activities-coverage, Sub-phase 3.G4 (append only, same rule).
    ...g4Competencies,
    // 031-syllabus-activities-coverage, Sub-phase 3.G5 (append only, same rule).
    ...g5Competencies,
  ],
);
