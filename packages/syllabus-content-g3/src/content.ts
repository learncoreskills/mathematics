import { createFillInBlankPlugin } from "@learncoreskills/template-fill-in-the-blank";
import { createMultipleChoicePlugin } from "@learncoreskills/template-multiple-choice";
import { createNumericAnswerPlugin } from "@learncoreskills/template-numeric-answer";
import { createTrueFalsePlugin } from "@learncoreskills/template-true-false";

import {
  addSubtractFractionsSameDenominatorCompetency,
  addSubtractThreeDigitColumnsCompetency,
  addSubtractTwoTwoDigitMentallyCompetency,
  answersComparisonQuestionsFromTableCompetency,
  bridgesThrough10And100Competency,
  calculatesDurationWithinHourCompetency,
  checksSubtractionWithInverseAdditionCompetency,
  classifiesQuadrilateralsCompetency,
  classifiesTrianglesCompetency,
  continuesNumberSequenceStatesRuleCompetency,
  convertsBetweenAdjacentMetricUnitsCompetency,
  drawsBarModelToRepresentProblemCompetency,
  findsEquivalentFractionsSimplifiesCompetency,
  fractionAsNumberOnNumberLineCompetency,
  identifiesRightAnglesCompetency,
  measuresPerimeterRectangleCompoundCompetency,
  multipliesTwoDigitByOneDigitWrittenCompetency,
  multiplicationCommutativeDivisionNotCompetency,
  readsBarChartPictogramScaleCompetency,
  readsDecimalInPriceAndMeasurementCompetency,
  readsWritesOrdersTo10000Competency,
  solvesTwoStepWordProblemCompetency,
  tellsTimeToMinuteConverts1224Competency,
  timesTables348Competency,
  usesCompassDirectionsQuarterHalfTurnsCompetency,
} from "./competencies.js";

/**
 * 031-syllabus-activities-coverage, Sub-phase 3.G3: one template-factory call per competency from
 * competencies.ts, each with a content bank spanning both of its two grade bands (1 and 2, mapped
 * to gradeCount 1..2 per Research Decision 3). Author judgment (FR-006) picked the fitting
 * template per item — no fixed rule.
 */

export const readsWritesOrdersTo10000 = createNumericAnswerPlugin({
  pluginId: "syllabus-g3-reads-writes-orders-to-10000",
  competencyId: readsWritesOrdersTo10000Competency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "Write the number: three thousand, two hundred and fifteen" },
      fr: { prompt: "Écris le nombre : trois mille deux cent quinze" },
      correctValue: 3215,
    },
    {
      grade: 2,
      en: { prompt: "Write the number: nine thousand and six" },
      fr: { prompt: "Écris le nombre : neuf mille six" },
      correctValue: 9006,
    },
  ],
});

export const addSubtractThreeDigitColumns = createNumericAnswerPlugin({
  pluginId: "syllabus-g3-add-subtract-three-digit-columns",
  competencyId: addSubtractThreeDigitColumnsCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "245 + 387 = ?" },
      fr: { prompt: "245 + 387 = ?" },
      correctValue: 632,
    },
    {
      grade: 2,
      en: { prompt: "603 - 258 = ?" },
      fr: { prompt: "603 - 258 = ?" },
      correctValue: 345,
    },
  ],
});

export const checksSubtractionWithInverseAddition = createTrueFalsePlugin({
  pluginId: "syllabus-g3-checks-subtraction-with-inverse-addition",
  competencyId: checksSubtractionWithInverseAdditionCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        statement: "To check that 82 - 35 = 47, you can add 47 + 35 and see if it makes 82.",
        isTrue: true,
      },
      fr: {
        statement: "Pour vérifier que 82 - 35 = 47, on peut calculer 47 + 35 et voir si ça fait 82.",
        isTrue: true,
      },
    },
    {
      grade: 2,
      en: {
        statement: "To check that 91 - 46 = 45, adding 45 + 46 should make 91.",
        isTrue: true,
      },
      fr: {
        statement: "Pour vérifier que 91 - 46 = 45, additionner 45 + 46 devrait faire 91.",
        isTrue: true,
      },
    },
  ],
});

export const timesTables348 = createNumericAnswerPlugin({
  pluginId: "syllabus-g3-times-tables-3-4-8",
  competencyId: timesTables348Competency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "3 x 7 = ?" },
      fr: { prompt: "3 x 7 = ?" },
      correctValue: 21,
    },
    {
      grade: 2,
      en: { prompt: "8 x 6 = ?" },
      fr: { prompt: "8 x 6 = ?" },
      correctValue: 48,
    },
  ],
});

export const multipliesTwoDigitByOneDigitWritten = createNumericAnswerPlugin({
  pluginId: "syllabus-g3-multiplies-two-digit-by-one-digit-written",
  competencyId: multipliesTwoDigitByOneDigitWrittenCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "23 x 4 = ?" },
      fr: { prompt: "23 x 4 = ?" },
      correctValue: 92,
    },
    {
      grade: 2,
      en: { prompt: "37 x 6 = ?" },
      fr: { prompt: "37 x 6 = ?" },
      correctValue: 222,
    },
  ],
});

export const multiplicationCommutativeDivisionNot = createTrueFalsePlugin({
  pluginId: "syllabus-g3-multiplication-commutative-division-not",
  competencyId: multiplicationCommutativeDivisionNotCompetency.id,
  bank: [
    {
      grade: 1,
      en: { statement: "6 x 4 gives the same answer as 4 x 6.", isTrue: true },
      fr: { statement: "6 x 4 donne le même résultat que 4 x 6.", isTrue: true },
    },
    {
      grade: 2,
      en: { statement: "12 ÷ 3 gives the same answer as 3 ÷ 12.", isTrue: false },
      fr: { statement: "12 ÷ 3 donne le même résultat que 3 ÷ 12.", isTrue: false },
    },
  ],
});

export const addSubtractTwoTwoDigitMentally = createNumericAnswerPlugin({
  pluginId: "syllabus-g3-add-subtract-two-two-digit-mentally",
  competencyId: addSubtractTwoTwoDigitMentallyCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "34 + 28 = ?" },
      fr: { prompt: "34 + 28 = ?" },
      correctValue: 62,
    },
    {
      grade: 2,
      en: { prompt: "71 - 39 = ?" },
      fr: { prompt: "71 - 39 = ?" },
      correctValue: 32,
    },
  ],
});

export const bridgesThrough10And100 = createNumericAnswerPlugin({
  pluginId: "syllabus-g3-bridges-through-10-and-100",
  competencyId: bridgesThrough10And100Competency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "8 + 5 = ? (bridge through 10: 8 + 2 + 3)" },
      fr: { prompt: "8 + 5 = ? (passer par 10 : 8 + 2 + 3)" },
      correctValue: 13,
    },
    {
      grade: 2,
      en: { prompt: "96 + 7 = ? (bridge through 100: 96 + 4 + 3)" },
      fr: { prompt: "96 + 7 = ? (passer par 100 : 96 + 4 + 3)" },
      correctValue: 103,
    },
  ],
});

export const fractionAsNumberOnNumberLine = createMultipleChoicePlugin({
  pluginId: "syllabus-g3-fraction-as-number-on-number-line",
  competencyId: fractionAsNumberOnNumberLineCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "A number line runs from 0 to 1. Which mark shows 1/2?",
        options: ["The mark exactly halfway between 0 and 1", "The mark at 0", "The mark at 1"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Une droite numérique va de 0 à 1. Quelle marque montre 1/2 ?",
        options: [
          "La marque exactement à mi-chemin entre 0 et 1",
          "La marque à 0",
          "La marque à 1",
        ],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "On a number line from 0 to 2, where does 3/2 sit?",
        options: ["Halfway between 1 and 2", "At 0", "Halfway between 0 and 1"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Sur une droite numérique de 0 à 2, où se trouve 3/2 ?",
        options: ["À mi-chemin entre 1 et 2", "À 0", "À mi-chemin entre 0 et 1"],
        correctIndex: 0,
      },
    },
  ],
});

export const findsEquivalentFractionsSimplifies = createFillInBlankPlugin({
  pluginId: "syllabus-g3-finds-equivalent-fractions-simplifies",
  competencyId: findsEquivalentFractionsSimplifiesCompetency.id,
  bank: [
    {
      grade: 1,
      en: { promptWithBlank: "2/4 simplified to its lowest terms is ___.", answer: "1/2" },
      fr: {
        promptWithBlank: "2/4 simplifié à sa forme la plus simple est ___.",
        answer: "1/2",
      },
    },
    {
      grade: 2,
      en: { promptWithBlank: "6/8 simplified to its lowest terms is ___.", answer: "3/4" },
      fr: {
        promptWithBlank: "6/8 simplifié à sa forme la plus simple est ___.",
        answer: "3/4",
      },
    },
  ],
});

export const addSubtractFractionsSameDenominator = createFillInBlankPlugin({
  pluginId: "syllabus-g3-add-subtract-fractions-same-denominator",
  competencyId: addSubtractFractionsSameDenominatorCompetency.id,
  bank: [
    {
      grade: 1,
      en: { promptWithBlank: "1/5 + 2/5 = ___.", answer: "3/5" },
      fr: { promptWithBlank: "1/5 + 2/5 = ___.", answer: "3/5" },
    },
    {
      grade: 2,
      en: { promptWithBlank: "7/8 - 3/8 = ___.", answer: "4/8" },
      fr: { promptWithBlank: "7/8 - 3/8 = ___.", answer: "4/8" },
    },
  ],
});

export const readsDecimalInPriceAndMeasurement = createNumericAnswerPlugin({
  pluginId: "syllabus-g3-reads-decimal-in-price-and-measurement",
  competencyId: readsDecimalInPriceAndMeasurementCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "A price tag reads $3.50. How many cents is that in total?" },
      fr: { prompt: "Une étiquette indique 3,50 $. Combien de centimes cela fait-il au total ?" },
      correctValue: 350,
    },
    {
      grade: 2,
      en: { prompt: "A ribbon measures 2.75 m. How many centimetres is that?" },
      fr: { prompt: "Un ruban mesure 2,75 m. Combien de centimètres cela fait-il ?" },
      correctValue: 275,
    },
  ],
});

export const convertsBetweenAdjacentMetricUnits = createNumericAnswerPlugin({
  pluginId: "syllabus-g3-converts-between-adjacent-metric-units",
  competencyId: convertsBetweenAdjacentMetricUnitsCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "Convert 250 cm to metres. How many metres is that?" },
      fr: { prompt: "Convertis 250 cm en mètres. Combien de mètres cela fait-il ?" },
      correctValue: 2.5,
    },
    {
      grade: 2,
      en: { prompt: "Convert 1.4 kg to grams. How many grams is that?" },
      fr: { prompt: "Convertis 1,4 kg en grammes. Combien de grammes cela fait-il ?" },
      correctValue: 1400,
    },
  ],
});

export const measuresPerimeterRectangleCompound = createNumericAnswerPlugin({
  pluginId: "syllabus-g3-measures-perimeter-rectangle-compound",
  competencyId: measuresPerimeterRectangleCompoundCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "A rectangle is 8 cm long and 3 cm wide. What is its perimeter, in cm?" },
      fr: {
        prompt: "Un rectangle mesure 8 cm de long et 3 cm de large. Quel est son périmètre, en cm ?",
      },
      correctValue: 22,
    },
    {
      grade: 2,
      en: {
        prompt:
          "An L-shape is made from a 6 cm x 4 cm rectangle with a 2 cm x 2 cm corner cut out. Its perimeter is 24 cm. What is the perimeter, in cm?",
      },
      fr: {
        prompt:
          "Une forme en L est formée d'un rectangle 6 cm x 4 cm avec un coin de 2 cm x 2 cm retiré. Son périmètre est 24 cm. Quel est le périmètre, en cm ?",
      },
      correctValue: 24,
    },
  ],
});

export const tellsTimeToMinuteConverts1224 = createMultipleChoicePlugin({
  pluginId: "syllabus-g3-tells-time-to-minute-converts-12-24",
  competencyId: tellsTimeToMinuteConverts1224Competency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "An analogue clock shows 4:37. What is this written digitally?",
        options: ["4:37", "3:47", "7:34"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Une horloge analogique affiche 4h37. Comment cela s'écrit-il en chiffres ?",
        options: ["4:37", "3:47", "7:34"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "15:20 on a 24-hour clock is which time on a 12-hour clock?",
        options: ["3:20 pm", "3:20 am", "5:20 pm"],
        correctIndex: 0,
      },
      fr: {
        prompt: "15h20 sur une horloge de 24 heures correspond à quelle heure sur 12 heures ?",
        options: ["15h20 (3h20 de l'après-midi)", "3h20 du matin", "17h20"],
        correctIndex: 0,
      },
    },
  ],
});

export const calculatesDurationWithinHour = createNumericAnswerPlugin({
  pluginId: "syllabus-g3-calculates-duration-within-hour",
  competencyId: calculatesDurationWithinHourCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "A film starts at 2:10 and ends at 2:45. How many minutes long is it?" },
      fr: {
        prompt: "Un film commence à 14h10 et se termine à 14h45. Combien de minutes dure-t-il ?",
      },
      correctValue: 35,
    },
    {
      grade: 2,
      en: { prompt: "A lesson runs from 9:05 to 9:50. How many minutes long is it?" },
      fr: { prompt: "Un cours dure de 9h05 à 9h50. Combien de minutes dure-t-il ?" },
      correctValue: 45,
    },
  ],
});

export const classifiesTriangles = createMultipleChoicePlugin({
  pluginId: "syllabus-g3-classifies-triangles",
  competencyId: classifiesTrianglesCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "A triangle has all three sides the same length. What is it called?",
        options: ["Equilateral", "Isosceles", "Scalene"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Un triangle a ses trois côtés de même longueur. Comment s'appelle-t-il ?",
        options: ["Équilatéral", "Isocèle", "Scalène"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "A triangle has one 90° angle. What is it called?",
        options: ["Right-angled", "Equilateral", "Isosceles"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Un triangle a un angle de 90°. Comment s'appelle-t-il ?",
        options: ["Rectangle", "Équilatéral", "Isocèle"],
        correctIndex: 0,
      },
    },
  ],
});

export const classifiesQuadrilaterals = createTrueFalsePlugin({
  pluginId: "syllabus-g3-classifies-quadrilaterals",
  competencyId: classifiesQuadrilateralsCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        statement: "A square is also a rectangle, because it has four right angles.",
        isTrue: true,
      },
      fr: {
        statement: "Un carré est aussi un rectangle, car il a quatre angles droits.",
        isTrue: true,
      },
    },
    {
      grade: 2,
      en: {
        statement: "A rhombus always has four right angles.",
        isTrue: false,
      },
      fr: {
        statement: "Un losange a toujours quatre angles droits.",
        isTrue: false,
      },
    },
  ],
});

export const identifiesRightAngles = createMultipleChoicePlugin({
  pluginId: "syllabus-g3-identifies-right-angles",
  competencyId: identifiesRightAnglesCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "Which of these is a right angle?",
        options: ["An angle of exactly 90°", "An angle of 45°", "An angle of 150°"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Lequel de ces angles est un angle droit ?",
        options: ["Un angle de exactement 90°", "Un angle de 45°", "Un angle de 150°"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "An angle measures 120°. Is it greater or smaller than a right angle?",
        options: ["Greater than a right angle", "Smaller than a right angle", "Exactly a right angle"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Un angle mesure 120°. Est-il plus grand ou plus petit qu'un angle droit ?",
        options: [
          "Plus grand qu'un angle droit",
          "Plus petit qu'un angle droit",
          "Exactement un angle droit",
        ],
        correctIndex: 0,
      },
    },
  ],
});

export const usesCompassDirectionsQuarterHalfTurns = createMultipleChoicePlugin({
  pluginId: "syllabus-g3-uses-compass-directions-quarter-half-turns",
  competencyId: usesCompassDirectionsQuarterHalfTurnsCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "Facing North, you make a quarter turn clockwise. Which direction do you now face?",
        options: ["East", "West", "South"],
        correctIndex: 0,
      },
      fr: {
        prompt:
          "Face au Nord, tu fais un quart de tour dans le sens des aiguilles d'une montre. Quelle direction regardes-tu maintenant ?",
        options: ["Est", "Ouest", "Sud"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "Facing East, you make a half turn. Which direction do you now face?",
        options: ["West", "North", "South"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Face à l'Est, tu fais un demi-tour. Quelle direction regardes-tu maintenant ?",
        options: ["Ouest", "Nord", "Sud"],
        correctIndex: 0,
      },
    },
  ],
});

export const readsBarChartPictogramScale = createNumericAnswerPlugin({
  pluginId: "syllabus-g3-reads-bar-chart-pictogram-scale",
  competencyId: readsBarChartPictogramScaleCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "A bar for 'Oranges' reaches the 12 mark on a bar chart scale. How many oranges does the bar show?" },
      fr: {
        prompt:
          "La barre 'Oranges' d'un diagramme en barres atteint la marque 12. Combien d'oranges la barre montre-t-elle ?",
      },
      correctValue: 12,
    },
    {
      grade: 2,
      en: {
        prompt: "A pictogram uses one symbol for 5 pets. A row shows 3 whole symbols. How many pets is that?",
      },
      fr: {
        prompt:
          "Un pictogramme utilise un symbole pour 5 animaux. Une ligne montre 3 symboles entiers. Combien d'animaux cela fait-il ?",
      },
      correctValue: 15,
    },
  ],
});

export const answersComparisonQuestionsFromTable = createMultipleChoicePlugin({
  pluginId: "syllabus-g3-answers-comparison-questions-from-table",
  competencyId: answersComparisonQuestionsFromTableCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "A table shows: Apples 8, Pears 5, Bananas 11. Which fruit has the most?",
        options: ["Bananas", "Apples", "Pears"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Un tableau montre : Pommes 8, Poires 5, Bananes 11. Quel fruit est le plus nombreux ?",
        options: ["Bananes", "Pommes", "Poires"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "A table shows: Monday 14, Tuesday 9, Wednesday 20. How many more on Wednesday than Tuesday?",
        options: ["11", "6", "14"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Un tableau montre : Lundi 14, Mardi 9, Mercredi 20. Combien de plus mercredi que mardi ?",
        options: ["11", "6", "14"],
        correctIndex: 0,
      },
    },
  ],
});

export const continuesNumberSequenceStatesRule = createFillInBlankPlugin({
  pluginId: "syllabus-g3-continues-number-sequence-states-rule",
  competencyId: continuesNumberSequenceStatesRuleCompetency.id,
  bank: [
    {
      grade: 1,
      en: { promptWithBlank: "3, 6, 9, 12, ___", answer: "15" },
      fr: { promptWithBlank: "3, 6, 9, 12, ___", answer: "15" },
    },
    {
      grade: 2,
      en: { promptWithBlank: "50, 43, 36, 29, ___", answer: "22" },
      fr: { promptWithBlank: "50, 43, 36, 29, ___", answer: "22" },
    },
  ],
});

export const solvesTwoStepWordProblem = createNumericAnswerPlugin({
  pluginId: "syllabus-g3-solves-two-step-word-problem",
  competencyId: solvesTwoStepWordProblemCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "A shop has 40 apples. It sells 15, then receives a delivery of 8 more. How many apples now?",
      },
      fr: {
        prompt:
          "Un magasin a 40 pommes. Il en vend 15, puis reçoit une livraison de 8 de plus. Combien de pommes maintenant ?",
      },
      correctValue: 33,
    },
    {
      grade: 2,
      en: {
        prompt: "Tickets cost $4 each. Sam buys 5 tickets and pays with a $50 note. How much change does Sam get?",
      },
      fr: {
        prompt:
          "Les billets coûtent 4 $ chacun. Sam en achète 5 et paie avec un billet de 50 $. Combien de monnaie Sam reçoit-il ?",
      },
      correctValue: 30,
    },
  ],
});

export const drawsBarModelToRepresentProblem = createMultipleChoicePlugin({
  pluginId: "syllabus-g3-draws-bar-model-to-represent-problem",
  competencyId: drawsBarModelToRepresentProblemCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt:
          "A bar model shows a whole bar of 24 split into two parts, one part is 9. Which number sentence finds the other part?",
        options: ["24 - 9", "24 + 9", "24 x 9"],
        correctIndex: 0,
      },
      fr: {
        prompt:
          "Un modèle en barre montre un tout de 24 divisé en deux parties, une partie vaut 9. Quelle opération donne l'autre partie ?",
        options: ["24 - 9", "24 + 9", "24 x 9"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt:
          "A bar model shows 3 equal bars totalling 27. Which number sentence finds the value of one bar?",
        options: ["27 ÷ 3", "27 x 3", "27 - 3"],
        correctIndex: 0,
      },
      fr: {
        prompt:
          "Un modèle en barre montre 3 barres égales totalisant 27. Quelle opération donne la valeur d'une barre ?",
        options: ["27 ÷ 3", "27 x 3", "27 - 3"],
        correctIndex: 0,
      },
    },
  ],
});
