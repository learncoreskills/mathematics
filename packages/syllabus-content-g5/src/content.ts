import { createFillInBlankPlugin } from "@learncoreskills/template-fill-in-the-blank";
import { createMultipleChoicePlugin } from "@learncoreskills/template-multiple-choice";
import { createNumericAnswerPlugin } from "@learncoreskills/template-numeric-answer";
import { createTrueFalsePlugin } from "@learncoreskills/template-true-false";

import {
  addsSubtractsFractionsDifferentDenominatorsCompetency,
  addsSubtractsWholeDecimalsColumnsCompetency,
  appliesOrderOfOperationsCompetency,
  calculatesMeanCompetency,
  calculatesPercentageIncreaseDecreaseCompetency,
  calculatesVolumeCuboidCompetency,
  convertsFluentlyFractionsDecimalsPercentagesCompetency,
  convertsMetricUnitsTwoStepsCompetency,
  convertsSecondsMinutesHoursDaysYearsCompetency,
  dividesByTwoDigitExpressesRemainderCompetency,
  drawsShapeAccuratelyFromSpecificationCompetency,
  estimatesBeforeCalculatingCompetency,
  expressesGeneralRuleForSequenceCompetency,
  extendsPlaceValueRightOfDecimalCompetency,
  findsAnyPercentageOfQuantityCompetency,
  findsCommonPercentagesMentallyCompetency,
  findsFactorsCommonMultiplesCompetency,
  findsOwnMistakeInWrongAnswerCompetency,
  handlesTimeZoneDifferencesCompetency,
  hasReliableBodyRulerCompetency,
  identifiesNetOfCubeSolidsCompetency,
  judgesWhetherAnswerReasonableCompetency,
  knowsDivisibilityTestsCompetency,
  knowsImperialMetricRoughEquivalenceCompetency,
  multipliesDividesDecimalsByWholeNumbersCompetency,
  multipliesFourDigitByTwoDigitCompetency,
  multipliesFractionByWholeOrFractionCompetency,
  multipliesTwoDigitByOneDigitMentallyCompetency,
  namesPartsOfCircleCompetency,
  plotsCoordinatesAllFourQuadrantsCompetency,
  readsPieChartFractionsPercentagesCompetency,
  roundsDecimalsToGivenPlacesCompetency,
  rotatesShapeAboutPointCompetency,
  solvesOneStepEquationChecksCompetency,
  solvesProblemMissingSurplusInfoCompetency,
  solvesSimpleScalingProblemsCompetency,
  spotsMisleadingGraphCompetency,
  tacklesUnfamiliarProblemCompetency,
  understandsRatioSharesQuantityCompetency,
  usesCalculatorCorrectlyChecksEstimateCompetency,
  usesLanguageOfChanceCompetency,
  usesLetterForUnknownSubstitutesCompetency,
  usesScaleOnPlanOrMapCompetency,
} from "./competencies.js";

/**
 * 031-syllabus-activities-coverage, Sub-phase 3.G5: one template-factory call per competency from
 * competencies.ts, each with a content bank spanning both of its two grade bands (1 and 2, mapped
 * to gradeCount 1..2 per Research Decision 3). Author judgment (FR-006) picked the fitting
 * template per item — no fixed rule.
 *
 * Phase 4 (US3) flags — a single practice style under-serves these skills; left as a note for the
 * future second-activity pass (not built here, per task scope):
 * - dividesByTwoDigitExpressesRemainderCompetency: fill-in-the-blank drills the calculation, but
 *   the syllabus text explicitly asks for the remainder expressed as a whole number, a fraction,
 *   *or* a decimal depending on context — a multiple-choice "which form fits this situation" item
 *   would round out the judgment half of this skill.
 * - estimatesBeforeCalculatingCompetency: true-false checks recognition of a good/bad estimate,
 *   but the skill itself is "estimate first, then notice an impossible answer" — a second,
 *   numeric-answer "give your estimate" item would better drill the actual habit.
 * - judgesWhetherAnswerReasonableCompetency / findsOwnMistakeInWrongAnswerCompetency: both are
 *   true-false recognition items; the underlying skills are really about a learner's own working,
 *   which no current template can capture — a worked-example "spot the error" multiple-choice
 *   would be a natural second activity.
 * - tacklesUnfamiliarProblemCompetency: true-false checks recognition of a good strategy; the
 *   actual skill (persisting through an unfamiliar problem) would be better served by an actual
 *   multi-step numeric-answer problem with no signalled method.
 */

export const findsFactorsCommonMultiples = createFillInBlankPlugin({
  pluginId: "syllabus-g5-finds-factors-common-multiples",
  competencyId: findsFactorsCommonMultiplesCompetency.id,
  bank: [
    {
      grade: 1,
      en: { promptWithBlank: "List all the factors of 18: 1, 2, 3, 6, 9, ___.", answer: "18" },
      fr: {
        promptWithBlank: "Liste tous les diviseurs de 18 : 1, 2, 3, 6, 9, ___.",
        answer: "18",
      },
    },
    {
      grade: 2,
      en: {
        promptWithBlank: "The smallest common multiple of 4 and 6 (other than 0) is ___.",
        answer: "12",
      },
      fr: {
        promptWithBlank: "Le plus petit multiple commun de 4 et 6 (autre que 0) est ___.",
        answer: "12",
      },
    },
  ],
});

export const extendsPlaceValueRightOfDecimal = createMultipleChoicePlugin({
  pluginId: "syllabus-g5-extends-place-value-right-of-decimal",
  competencyId: extendsPlaceValueRightOfDecimalCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "In the number 4.627, what digit is in the hundredths place?",
        options: ["2", "6", "7"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Dans le nombre 4,627, quel chiffre est à la position des centièmes ?",
        options: ["2", "6", "7"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "In the number 0.359, what digit is in the thousandths place?",
        options: ["9", "3", "5"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Dans le nombre 0,359, quel chiffre est à la position des millièmes ?",
        options: ["9", "3", "5"],
        correctIndex: 0,
      },
    },
  ],
});

export const roundsDecimalsToGivenPlaces = createNumericAnswerPlugin({
  pluginId: "syllabus-g5-rounds-decimals-to-given-places",
  competencyId: roundsDecimalsToGivenPlacesCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "Round 3.482 to 2 decimal places." },
      fr: { prompt: "Arrondis 3,482 à 2 décimales." },
      correctValue: 3.48,
    },
    {
      grade: 2,
      en: { prompt: "Round 7.096 to 1 decimal place." },
      fr: { prompt: "Arrondis 7,096 à 1 décimale." },
      correctValue: 7.1,
    },
  ],
});

export const addsSubtractsWholeDecimalsColumns = createNumericAnswerPlugin({
  pluginId: "syllabus-g5-adds-subtracts-whole-decimals-columns",
  competencyId: addsSubtractsWholeDecimalsColumnsCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "348.6 + 27.35 = ?" },
      fr: { prompt: "348,6 + 27,35 = ?" },
      correctValue: 375.95,
    },
    {
      grade: 2,
      en: { prompt: "902.4 - 356.78 = ?" },
      fr: { prompt: "902,4 - 356,78 = ?" },
      correctValue: 545.62,
    },
  ],
});

export const multipliesFourDigitByTwoDigit = createNumericAnswerPlugin({
  pluginId: "syllabus-g5-multiplies-four-digit-by-two-digit",
  competencyId: multipliesFourDigitByTwoDigitCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "2,314 x 12 = ?" },
      fr: { prompt: "2 314 x 12 = ?" },
      correctValue: 27768,
    },
    {
      grade: 2,
      en: { prompt: "3,608 x 24 = ?" },
      fr: { prompt: "3 608 x 24 = ?" },
      correctValue: 86592,
    },
  ],
});

export const dividesByTwoDigitExpressesRemainder = createFillInBlankPlugin({
  pluginId: "syllabus-g5-divides-by-two-digit-expresses-remainder",
  competencyId: dividesByTwoDigitExpressesRemainderCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        promptWithBlank: "487 ÷ 15 = 32 remainder ___.",
        answer: "7",
      },
      fr: {
        promptWithBlank: "487 ÷ 15 = 32 reste ___.",
        answer: "7",
      },
    },
    {
      grade: 2,
      en: {
        promptWithBlank: "156 shared equally among 12: each gets ___ exactly (no remainder).",
        answer: "13",
      },
      fr: {
        promptWithBlank: "156 partagé également entre 12 : chacun reçoit ___ exactement (sans reste).",
        answer: "13",
      },
    },
  ],
});

export const knowsDivisibilityTests = createTrueFalsePlugin({
  pluginId: "syllabus-g5-knows-divisibility-tests",
  competencyId: knowsDivisibilityTestsCompetency.id,
  bank: [
    {
      grade: 1,
      en: { statement: "531 is divisible by 3, because 5 + 3 + 1 = 9, and 9 is divisible by 3.", isTrue: true },
      fr: { statement: "531 est divisible par 3, car 5 + 3 + 1 = 9, et 9 est divisible par 3.", isTrue: true },
    },
    {
      grade: 2,
      en: { statement: "The number 4,530 is divisible by both 9 and 10.", isTrue: false },
      fr: { statement: "Le nombre 4 530 est divisible à la fois par 9 et par 10.", isTrue: false },
    },
  ],
});

export const appliesOrderOfOperations = createNumericAnswerPlugin({
  pluginId: "syllabus-g5-applies-order-of-operations",
  competencyId: appliesOrderOfOperationsCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "(4 + 3) x 5 = ?" },
      fr: { prompt: "(4 + 3) x 5 = ?" },
      correctValue: 35,
    },
    {
      grade: 2,
      en: { prompt: "20 - (2 x 6) + 3 = ?" },
      fr: { prompt: "20 - (2 x 6) + 3 = ?" },
      correctValue: 11,
    },
  ],
});

export const multipliesTwoDigitByOneDigitMentally = createNumericAnswerPlugin({
  pluginId: "syllabus-g5-multiplies-two-digit-by-one-digit-mentally",
  competencyId: multipliesTwoDigitByOneDigitMentallyCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "34 x 6 = ? (do it mentally)" },
      fr: { prompt: "34 x 6 = ? (calcule-le mentalement)" },
      correctValue: 204,
    },
    {
      grade: 2,
      en: { prompt: "58 x 7 = ? (do it mentally)" },
      fr: { prompt: "58 x 7 = ? (calcule-le mentalement)" },
      correctValue: 406,
    },
  ],
});

export const findsCommonPercentagesMentally = createNumericAnswerPlugin({
  pluginId: "syllabus-g5-finds-common-percentages-mentally",
  competencyId: findsCommonPercentagesMentallyCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "What is 25% of 84? (do it mentally)" },
      fr: { prompt: "Combien font 25 % de 84 ? (calcule-le mentalement)" },
      correctValue: 21,
    },
    {
      grade: 2,
      en: { prompt: "What is 75% of 120? (do it mentally)" },
      fr: { prompt: "Combien font 75 % de 120 ? (calcule-le mentalement)" },
      correctValue: 90,
    },
  ],
});

export const estimatesBeforeCalculating = createTrueFalsePlugin({
  pluginId: "syllabus-g5-estimates-before-calculating",
  competencyId: estimatesBeforeCalculatingCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        statement: "Before calculating 198 x 5 exactly, rounding to 200 x 5 = 1000 gives a sensible estimate.",
        isTrue: true,
      },
      fr: {
        statement: "Avant de calculer exactement 198 x 5, arrondir à 200 x 5 = 1000 donne une estimation raisonnable.",
        isTrue: true,
      },
    },
    {
      grade: 2,
      en: {
        statement: "If your estimate is 40 and your calculator shows 4000 for the same problem, your calculated answer is probably right and the estimate is wrong.",
        isTrue: false,
      },
      fr: {
        statement: "Si ton estimation est 40 et que la calculatrice affiche 4000 pour le même problème, ta réponse calculée est probablement correcte et l'estimation est fausse.",
        isTrue: false,
      },
    },
  ],
});

export const addsSubtractsFractionsDifferentDenominators = createFillInBlankPlugin({
  pluginId: "syllabus-g5-adds-subtracts-fractions-different-denominators",
  competencyId: addsSubtractsFractionsDifferentDenominatorsCompetency.id,
  bank: [
    {
      grade: 1,
      en: { promptWithBlank: "1/2 + 1/3 = ___.", answer: "5/6" },
      fr: { promptWithBlank: "1/2 + 1/3 = ___.", answer: "5/6" },
    },
    {
      grade: 2,
      en: { promptWithBlank: "3/4 - 1/6 = ___.", answer: "7/12" },
      fr: { promptWithBlank: "3/4 - 1/6 = ___.", answer: "7/12" },
    },
  ],
});

export const multipliesFractionByWholeOrFraction = createNumericAnswerPlugin({
  pluginId: "syllabus-g5-multiplies-fraction-by-whole-or-fraction",
  competencyId: multipliesFractionByWholeOrFractionCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "2/5 x 15 = ?" },
      fr: { prompt: "2/5 x 15 = ?" },
      correctValue: 6,
    },
    {
      grade: 2,
      en: { prompt: "1/2 x 1/4 = ? (answer as a decimal)" },
      fr: { prompt: "1/2 x 1/4 = ? (réponds en décimal)" },
      correctValue: 0.125,
    },
  ],
});

export const convertsFluentlyFractionsDecimalsPercentages = createMultipleChoicePlugin({
  pluginId: "syllabus-g5-converts-fluently-fractions-decimals-percentages",
  competencyId: convertsFluentlyFractionsDecimalsPercentagesCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "Which percentage is the same as 1/4?",
        options: ["25%", "40%", "14%"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Quel pourcentage correspond à 1/4 ?",
        options: ["25 %", "40 %", "14 %"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "Which decimal is the same as 3/5?",
        options: ["0.6", "0.35", "0.53"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Quel décimal correspond à 3/5 ?",
        options: ["0,6", "0,35", "0,53"],
        correctIndex: 0,
      },
    },
  ],
});

export const multipliesDividesDecimalsByWholeNumbers = createNumericAnswerPlugin({
  pluginId: "syllabus-g5-multiplies-divides-decimals-by-whole-numbers",
  competencyId: multipliesDividesDecimalsByWholeNumbersCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "3.6 x 4 = ?" },
      fr: { prompt: "3,6 x 4 = ?" },
      correctValue: 14.4,
    },
    {
      grade: 2,
      en: { prompt: "9.6 ÷ 4 = ?" },
      fr: { prompt: "9,6 ÷ 4 = ?" },
      correctValue: 2.4,
    },
  ],
});

export const findsAnyPercentageOfQuantity = createNumericAnswerPlugin({
  pluginId: "syllabus-g5-finds-any-percentage-of-quantity",
  competencyId: findsAnyPercentageOfQuantityCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "What is 15% of 60?" },
      fr: { prompt: "Combien font 15 % de 60 ?" },
      correctValue: 9,
    },
    {
      grade: 2,
      en: { prompt: "What is 32% of 250?" },
      fr: { prompt: "Combien font 32 % de 250 ?" },
      correctValue: 80,
    },
  ],
});

export const calculatesPercentageIncreaseDecrease = createNumericAnswerPlugin({
  pluginId: "syllabus-g5-calculates-percentage-increase-decrease",
  competencyId: calculatesPercentageIncreaseDecreaseCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "A $40 jacket is reduced by 20%. What is the new price, in dollars?" },
      fr: { prompt: "Une veste à 40 $ est réduite de 20 %. Quel est le nouveau prix, en dollars ?" },
      correctValue: 32,
    },
    {
      grade: 2,
      en: { prompt: "A $150 bike price increases by 10%. What is the new price, in dollars?" },
      fr: { prompt: "Le prix d'un vélo à 150 $ augmente de 10 %. Quel est le nouveau prix, en dollars ?" },
      correctValue: 165,
    },
  ],
});

export const understandsRatioSharesQuantity = createFillInBlankPlugin({
  pluginId: "syllabus-g5-understands-ratio-shares-quantity",
  competencyId: understandsRatioSharesQuantityCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        promptWithBlank: "Share 20 in the ratio 3:1. The larger share is ___.",
        answer: "15",
      },
      fr: {
        promptWithBlank: "Partage 20 selon le rapport 3:1. La plus grande part est ___.",
        answer: "15",
      },
    },
    {
      grade: 2,
      en: {
        promptWithBlank: "Share 35 in the ratio 2:5. The smaller share is ___.",
        answer: "10",
      },
      fr: {
        promptWithBlank: "Partage 35 selon le rapport 2:5. La plus petite part est ___.",
        answer: "10",
      },
    },
  ],
});

export const solvesSimpleScalingProblems = createNumericAnswerPlugin({
  pluginId: "syllabus-g5-solves-simple-scaling-problems",
  competencyId: solvesSimpleScalingProblemsCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "If 3 items cost $12, how much do 7 items cost, in dollars?" },
      fr: { prompt: "Si 3 articles coûtent 12 $, combien coûtent 7 articles, en dollars ?" },
      correctValue: 28,
    },
    {
      grade: 2,
      en: { prompt: "If 5 pens cost $9, how much do 15 pens cost, in dollars?" },
      fr: { prompt: "Si 5 stylos coûtent 9 $, combien coûtent 15 stylos, en dollars ?" },
      correctValue: 27,
    },
  ],
});

export const calculatesVolumeCuboid = createNumericAnswerPlugin({
  pluginId: "syllabus-g5-calculates-volume-cuboid",
  competencyId: calculatesVolumeCuboidCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "A cuboid is 4 cm x 3 cm x 5 cm. What is its volume, in cm³?" },
      fr: { prompt: "Un parallélépipède mesure 4 cm x 3 cm x 5 cm. Quel est son volume, en cm³ ?" },
      correctValue: 60,
    },
    {
      grade: 2,
      en: { prompt: "A box holds 2,000 cm³ of water. How many litres is that?" },
      fr: { prompt: "Une boîte contient 2 000 cm³ d'eau. Combien de litres cela fait-il ?" },
      correctValue: 2,
    },
  ],
});

export const convertsMetricUnitsTwoSteps = createNumericAnswerPlugin({
  pluginId: "syllabus-g5-converts-metric-units-two-steps",
  competencyId: convertsMetricUnitsTwoStepsCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "Convert 3,450 mm to metres. How many metres is that?" },
      fr: { prompt: "Convertis 3 450 mm en mètres. Combien de mètres cela fait-il ?" },
      correctValue: 3.45,
    },
    {
      grade: 2,
      en: { prompt: "Convert 2.6 litres to centilitres. How many centilitres is that?" },
      fr: { prompt: "Convertis 2,6 litres en centilitres. Combien de centilitres cela fait-il ?" },
      correctValue: 260,
    },
  ],
});

export const knowsImperialMetricRoughEquivalence = createMultipleChoicePlugin({
  pluginId: "syllabus-g5-knows-imperial-metric-rough-equivalence",
  competencyId: knowsImperialMetricRoughEquivalenceCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "Roughly, one mile is closest to which metric distance?",
        options: ["1.6 kilometres", "160 metres", "16 kilometres"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Environ, un mile correspond le mieux à quelle distance métrique ?",
        options: ["1,6 kilomètre", "160 mètres", "16 kilomètres"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "Roughly, one pound (lb) is closest to which mass in metric units?",
        options: ["450 grams", "45 grams", "4.5 kilograms"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Environ, une livre (lb) correspond le mieux à quelle masse en unités métriques ?",
        options: ["450 grammes", "45 grammes", "4,5 kilogrammes"],
        correctIndex: 0,
      },
    },
  ],
});

export const hasReliableBodyRuler = createTrueFalsePlugin({
  pluginId: "syllabus-g5-has-reliable-body-ruler",
  competencyId: hasReliableBodyRulerCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        statement: "Knowing your own hand span lets you estimate the length of a table without a ruler.",
        isTrue: true,
      },
      fr: {
        statement: "Connaître l'envergure de sa propre main permet d'estimer la longueur d'une table sans règle.",
        isTrue: true,
      },
    },
    {
      grade: 2,
      en: {
        statement: "A single average pace length is a reliable way to estimate a long distance, like the length of a playground.",
        isTrue: true,
      },
      fr: {
        statement: "La longueur moyenne d'un pas est un moyen fiable d'estimer une longue distance, comme la longueur d'une cour de récréation.",
        isTrue: true,
      },
    },
  ],
});

export const convertsSecondsMinutesHoursDaysYears = createNumericAnswerPlugin({
  pluginId: "syllabus-g5-converts-seconds-minutes-hours-days-years",
  competencyId: convertsSecondsMinutesHoursDaysYearsCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "How many seconds are in 4 minutes?" },
      fr: { prompt: "Combien de secondes y a-t-il dans 4 minutes ?" },
      correctValue: 240,
    },
    {
      grade: 2,
      en: { prompt: "How many days are in 3 years (not counting leap years)?" },
      fr: { prompt: "Combien de jours y a-t-il dans 3 ans (sans compter les années bissextiles) ?" },
      correctValue: 1095,
    },
  ],
});

export const handlesTimeZoneDifferences = createNumericAnswerPlugin({
  pluginId: "syllabus-g5-handles-time-zone-differences",
  competencyId: handlesTimeZoneDifferencesCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "It is 14:00 where you are. A friend's city is 5 hours behind. What time is it there? (answer in 24-hour format as a number, e.g. 09:00 = 900)",
      },
      fr: {
        prompt: "Il est 14h00 chez toi. La ville d'un ami est 5 heures en retard. Quelle heure est-il là-bas ? (réponds au format 24h comme un nombre, par exemple 09h00 = 900)",
      },
      correctValue: 900,
    },
    {
      grade: 2,
      en: {
        prompt: "It is 09:00 where you are. A friend's city is 8 hours ahead. What time is it there? (answer in 24-hour format as a number, e.g. 17:00 = 1700)",
      },
      fr: {
        prompt: "Il est 09h00 chez toi. La ville d'un ami est 8 heures en avance. Quelle heure est-il là-bas ? (réponds au format 24h comme un nombre, par exemple 17h00 = 1700)",
      },
      correctValue: 1700,
    },
  ],
});

export const drawsShapeAccuratelyFromSpecification = createTrueFalsePlugin({
  pluginId: "syllabus-g5-draws-shape-accurately-from-specification",
  competencyId: drawsShapeAccuratelyFromSpecificationCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        statement: "To draw a triangle with a 5 cm side and a 40° angle accurately, you need both a ruler and a protractor.",
        isTrue: true,
      },
      fr: {
        statement: "Pour tracer avec précision un triangle avec un côté de 5 cm et un angle de 40°, tu as besoin d'une règle et d'un rapporteur.",
        isTrue: true,
      },
    },
    {
      grade: 2,
      en: {
        statement: "Compasses are used to draw a straight line of an exact length.",
        isTrue: false,
      },
      fr: {
        statement: "Le compas sert à tracer une ligne droite d'une longueur exacte.",
        isTrue: false,
      },
    },
  ],
});

export const namesPartsOfCircle = createMultipleChoicePlugin({
  pluginId: "syllabus-g5-names-parts-of-circle",
  competencyId: namesPartsOfCircleCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "The distance from the centre of a circle to its edge is called the:",
        options: ["Radius", "Diameter", "Circumference"],
        correctIndex: 0,
      },
      fr: {
        prompt: "La distance entre le centre d'un cercle et son bord s'appelle :",
        options: ["Le rayon", "Le diamètre", "La circonférence"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "If the radius of a circle is 6 cm, what is its diameter?",
        options: ["12 cm", "3 cm", "6 cm"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Si le rayon d'un cercle est 6 cm, quel est son diamètre ?",
        options: ["12 cm", "3 cm", "6 cm"],
        correctIndex: 0,
      },
    },
  ],
});

export const identifiesNetOfCubeSolids = createMultipleChoicePlugin({
  pluginId: "syllabus-g5-identifies-net-of-cube-solids",
  competencyId: identifiesNetOfCubeSolidsCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "How many square faces does the net of a cube have?",
        options: ["6", "4", "8"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Combien de faces carrées a le patron d'un cube ?",
        options: ["6", "4", "8"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "The net of a triangular prism includes which shapes?",
        options: ["2 triangles and 3 rectangles", "6 squares", "1 triangle and 1 rectangle"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Le patron d'un prisme triangulaire comprend quelles formes ?",
        options: ["2 triangles et 3 rectangles", "6 carrés", "1 triangle et 1 rectangle"],
        correctIndex: 0,
      },
    },
  ],
});

export const plotsCoordinatesAllFourQuadrants = createMultipleChoicePlugin({
  pluginId: "syllabus-g5-plots-coordinates-all-four-quadrants",
  competencyId: plotsCoordinatesAllFourQuadrantsCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "The point (-3, 4) is in which quadrant?",
        options: ["Top-left", "Top-right", "Bottom-left"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Le point (-3, 4) se trouve dans quel quadrant ?",
        options: ["En haut à gauche", "En haut à droite", "En bas à gauche"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "The point (2, -5) is in which quadrant?",
        options: ["Bottom-right", "Top-right", "Bottom-left"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Le point (2, -5) se trouve dans quel quadrant ?",
        options: ["En bas à droite", "En haut à droite", "En bas à gauche"],
        correctIndex: 0,
      },
    },
  ],
});

export const rotatesShapeAboutPoint = createMultipleChoicePlugin({
  pluginId: "syllabus-g5-rotates-shape-about-point",
  competencyId: rotatesShapeAboutPointCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "A shape is rotated 90° clockwise about a point. What stays the same?",
        options: ["Its distance from the point", "Its orientation", "Its position"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Une forme est tournée de 90° dans le sens horaire autour d'un point. Qu'est-ce qui reste identique ?",
        options: ["Sa distance par rapport au point", "Son orientation", "Sa position"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "A shape rotated 180° about a point ends up:",
        options: ["Upside down and reversed, same distance from the point", "In the same place", "Reflected, not rotated"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Une forme tournée de 180° autour d'un point se retrouve :",
        options: [
          "À l'envers et inversée, à la même distance du point",
          "Au même endroit",
          "Réfléchie, pas tournée",
        ],
        correctIndex: 0,
      },
    },
  ],
});

export const usesScaleOnPlanOrMap = createNumericAnswerPlugin({
  pluginId: "syllabus-g5-uses-scale-on-plan-or-map",
  competencyId: usesScaleOnPlanOrMapCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "A map has a scale of 1 cm : 100 m. Two towns are 4 cm apart on the map. How many metres apart are they in real life?" },
      fr: { prompt: "Une carte a une échelle de 1 cm : 100 m. Deux villes sont à 4 cm sur la carte. Combien de mètres les séparent en réalité ?" },
      correctValue: 400,
    },
    {
      grade: 2,
      en: { prompt: "A map has a scale of 1 cm : 100 m. A road is 2,500 m long in real life. How many cm is that on the map?" },
      fr: { prompt: "Une carte a une échelle de 1 cm : 100 m. Une route mesure 2 500 m en réalité. Combien de cm cela fait-il sur la carte ?" },
      correctValue: 25,
    },
  ],
});

export const calculatesMean = createNumericAnswerPlugin({
  pluginId: "syllabus-g5-calculates-mean",
  competencyId: calculatesMeanCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "Find the mean of: 4, 8, 6, 2." },
      fr: { prompt: "Trouve la moyenne de : 4, 8, 6, 2." },
      correctValue: 5,
    },
    {
      grade: 2,
      en: { prompt: "Find the mean of: 10, 15, 20, 25, 30." },
      fr: { prompt: "Trouve la moyenne de : 10, 15, 20, 25, 30." },
      correctValue: 20,
    },
  ],
});

export const readsPieChartFractionsPercentages = createMultipleChoicePlugin({
  pluginId: "syllabus-g5-reads-pie-chart-fractions-percentages",
  competencyId: readsPieChartFractionsPercentagesCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "A pie chart is split into 4 equal sectors. What fraction does each sector represent?",
        options: ["1/4", "1/2", "1/3"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Un diagramme circulaire est divisé en 4 secteurs égaux. Quelle fraction représente chaque secteur ?",
        options: ["1/4", "1/2", "1/3"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "A pie chart sector takes up half the circle. What percentage is that?",
        options: ["50%", "25%", "75%"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Un secteur de diagramme circulaire occupe la moitié du cercle. Quel pourcentage cela représente-t-il ?",
        options: ["50 %", "25 %", "75 %"],
        correctIndex: 0,
      },
    },
  ],
});

export const usesLanguageOfChance = createMultipleChoicePlugin({
  pluginId: "syllabus-g5-uses-language-of-chance",
  competencyId: usesLanguageOfChanceCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "Flipping a fair coin and getting heads is best described as:",
        options: ["Even chance", "Impossible", "Certain"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Lancer une pièce équilibrée et obtenir face se décrit le mieux comme :",
        options: ["Une chance sur deux", "Impossible", "Certain"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "Rolling a standard die and getting a number less than 7 is:",
        options: ["Certain", "Impossible", "Unlikely"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Lancer un dé standard et obtenir un nombre inférieur à 7 est :",
        options: ["Certain", "Impossible", "Improbable"],
        correctIndex: 0,
      },
    },
  ],
});

export const spotsMisleadingGraph = createTrueFalsePlugin({
  pluginId: "syllabus-g5-spots-misleading-graph",
  competencyId: spotsMisleadingGraphCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        statement: "A bar chart whose y-axis starts at 90 instead of 0 can make small differences look much bigger than they really are.",
        isTrue: true,
      },
      fr: {
        statement: "Un diagramme en barres dont l'axe des y commence à 90 au lieu de 0 peut faire paraître de petites différences bien plus grandes qu'elles ne le sont réellement.",
        isTrue: true,
      },
    },
    {
      grade: 2,
      en: {
        statement: "Choosing only the three best years out of ten to display on a graph gives a fair, unbiased picture of the overall trend.",
        isTrue: false,
      },
      fr: {
        statement: "Choisir seulement les trois meilleures années sur dix à afficher sur un graphique donne une image juste et impartiale de la tendance générale.",
        isTrue: false,
      },
    },
  ],
});

export const usesLetterForUnknownSubstitutes = createNumericAnswerPlugin({
  pluginId: "syllabus-g5-uses-letter-for-unknown-substitutes",
  competencyId: usesLetterForUnknownSubstitutesCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "If n = 8, what is 3n + 2?" },
      fr: { prompt: "Si n = 8, combien font 3n + 2 ?" },
      correctValue: 26,
    },
    {
      grade: 2,
      en: { prompt: "If x = 5, what is 2x² - 3?" },
      fr: { prompt: "Si x = 5, combien font 2x² - 3 ?" },
      correctValue: 47,
    },
  ],
});

export const solvesOneStepEquationChecks = createNumericAnswerPlugin({
  pluginId: "syllabus-g5-solves-one-step-equation-checks",
  competencyId: solvesOneStepEquationChecksCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "Solve for x: x + 14 = 23." },
      fr: { prompt: "Résous pour x : x + 14 = 23." },
      correctValue: 9,
    },
    {
      grade: 2,
      en: { prompt: "Solve for y: 6y = 42." },
      fr: { prompt: "Résous pour y : 6y = 42." },
      correctValue: 7,
    },
  ],
});

export const expressesGeneralRuleForSequence = createFillInBlankPlugin({
  pluginId: "syllabus-g5-expresses-general-rule-for-sequence",
  competencyId: expressesGeneralRuleForSequenceCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        promptWithBlank: "The sequence 3, 6, 9, 12, ... has the rule: the nth term is ___ x n.",
        answer: "3",
      },
      fr: {
        promptWithBlank: "La suite 3, 6, 9, 12, ... a la règle : le nième terme est ___ x n.",
        answer: "3",
      },
    },
    {
      grade: 2,
      en: {
        promptWithBlank: "The sequence 5, 8, 11, 14, ... has the rule: the nth term is 3n + ___.",
        answer: "2",
      },
      fr: {
        promptWithBlank: "La suite 5, 8, 11, 14, ... a la règle : le nième terme est 3n + ___.",
        answer: "2",
      },
    },
  ],
});

export const judgesWhetherAnswerReasonable = createTrueFalsePlugin({
  pluginId: "syllabus-g5-judges-whether-answer-reasonable",
  competencyId: judgesWhetherAnswerReasonableCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        statement: "If a question asks for the number of children in a class and your answer is 340, you should check your working, because that answer is not reasonable.",
        isTrue: true,
      },
      fr: {
        statement: "Si une question demande le nombre d'enfants dans une classe et que ta réponse est 340, tu dois vérifier ton travail, car cette réponse n'est pas raisonnable.",
        isTrue: true,
      },
    },
    {
      grade: 2,
      en: {
        statement: "Once you get an answer from a calculation, there is no need to check it against the original question.",
        isTrue: false,
      },
      fr: {
        statement: "Une fois qu'on obtient une réponse à un calcul, il n'est pas nécessaire de la vérifier par rapport à la question d'origine.",
        isTrue: false,
      },
    },
  ],
});

export const findsOwnMistakeInWrongAnswer = createTrueFalsePlugin({
  pluginId: "syllabus-g5-finds-own-mistake-in-wrong-answer",
  competencyId: findsOwnMistakeInWrongAnswerCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        statement: "If your answer doesn't match the expected result, checking each step of your working can help you find exactly where the mistake happened.",
        isTrue: true,
      },
      fr: {
        statement: "Si ta réponse ne correspond pas au résultat attendu, vérifier chaque étape de ton travail peut t'aider à trouver exactement où l'erreur s'est produite.",
        isTrue: true,
      },
    },
    {
      grade: 2,
      en: {
        statement: "The best way to deal with a wrong answer is always to start the whole problem over from scratch, without checking any of your working first.",
        isTrue: false,
      },
      fr: {
        statement: "La meilleure façon de traiter une réponse fausse est toujours de recommencer tout le problème depuis le début, sans vérifier son travail d'abord.",
        isTrue: false,
      },
    },
  ],
});

export const solvesProblemMissingSurplusInfo = createMultipleChoicePlugin({
  pluginId: "syllabus-g5-solves-problem-missing-surplus-info",
  competencyId: solvesProblemMissingSurplusInfoCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "A problem says: 'Sam has 12 apples and 5 oranges. He gives away some apples. How many apples does he have now?' What is missing?",
        options: ["How many apples he gave away", "How many oranges he has", "How many apples he started with"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Un problème dit : « Sam a 12 pommes et 5 oranges. Il donne quelques pommes. Combien de pommes a-t-il maintenant ? » Qu'est-ce qui manque ?",
        options: ["Combien de pommes il a données", "Combien d'oranges il a", "Combien de pommes il avait au départ"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "A problem says: 'A box has 24 pencils. There are 5 red, 8 blue, 6 green pencils, and the rest are yellow. Today is Tuesday. How many pencils are yellow?' Which piece of information is surplus (not needed)?",
        options: ["Today is Tuesday", "The box has 24 pencils", "There are 5 red pencils"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Un problème dit : « Une boîte contient 24 crayons. Il y a 5 rouges, 8 bleus, 6 verts, et le reste sont jaunes. Aujourd'hui, c'est mardi. Combien de crayons sont jaunes ? » Quelle information est superflue (pas nécessaire) ?",
        options: ["Aujourd'hui, c'est mardi", "La boîte contient 24 crayons", "Il y a 5 crayons rouges"],
        correctIndex: 0,
      },
    },
  ],
});

export const tacklesUnfamiliarProblem = createTrueFalsePlugin({
  pluginId: "syllabus-g5-tackles-unfamiliar-problem",
  competencyId: tacklesUnfamiliarProblemCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        statement: "When you don't know a taught method for a problem, trying an approach, checking if it works, and adjusting is a sensible strategy.",
        isTrue: true,
      },
      fr: {
        statement: "Quand tu ne connais pas de méthode enseignée pour un problème, essayer une approche, vérifier si elle fonctionne, et ajuster est une stratégie sensée.",
        isTrue: true,
      },
    },
    {
      grade: 2,
      en: {
        statement: "If a problem looks unfamiliar and you don't immediately know the method, the only sensible option is to leave it blank.",
        isTrue: false,
      },
      fr: {
        statement: "Si un problème semble inconnu et que tu ne connais pas immédiatement la méthode, la seule option sensée est de le laisser vide.",
        isTrue: false,
      },
    },
  ],
});

export const usesCalculatorCorrectlyChecksEstimate = createTrueFalsePlugin({
  pluginId: "syllabus-g5-uses-calculator-correctly-checks-estimate",
  competencyId: usesCalculatorCorrectlyChecksEstimateCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        statement: "After using a calculator to find an answer, comparing it to a quick mental estimate helps catch a mistyped calculation.",
        isTrue: true,
      },
      fr: {
        statement: "Après avoir utilisé une calculatrice pour trouver une réponse, la comparer à une estimation mentale rapide aide à repérer une erreur de frappe.",
        isTrue: true,
      },
    },
    {
      grade: 2,
      en: {
        statement: "A calculator result should always be trusted completely, even if it looks wildly different from what you expected.",
        isTrue: false,
      },
      fr: {
        statement: "Un résultat de calculatrice doit toujours être totalement fiable, même s'il semble très différent de ce à quoi tu t'attendais.",
        isTrue: false,
      },
    },
  ],
});
