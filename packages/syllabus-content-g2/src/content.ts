import { createFillInBlankPlugin } from "@learncoreskills/template-fill-in-the-blank";
import { createMultipleChoicePlugin } from "@learncoreskills/template-multiple-choice";
import { createNumericAnswerPlugin } from "@learncoreskills/template-numeric-answer";
import { createTrueFalsePlugin } from "@learncoreskills/template-true-false";

import {
  additionCommutativeSubtractionNotCompetency,
  addSubtractOneDigitToTwoDigitMentallyCompetency,
  addSubtractTwoDigitWithRegroupingCompetency,
  countsReadsWritesTo1000Competency,
  countsShapePropertiesCompetency,
  daysWeeksMonthsCountsCompetency,
  describesGridPositionCompetency,
  digitValueInThreeDigitNumberCompetency,
  divisionSharingGroupingRemaindersCompetency,
  doublesHalvesTo50MentallyCompetency,
  findsMissingNumberInEquationCompetency,
  measuresMassAndCapacityCompetency,
  metricUnitsRelationshipsCompetency,
  numberBondsWithin20Competency,
  ordersNumbersTo1000Competency,
  partitionsThreeDigitNumbersCompetency,
  readsTallyChartBarChartCompetency,
  recognisesLineOfSymmetryCompetency,
  solvesOneStepWordProblemCompetency,
  tellsTimeFiveMinutesQuarterHourCompetency,
  thirdsQuartersFifthsCompetency,
  timesTables2510Competency,
} from "./competencies.js";

/**
 * 031-syllabus-activities-coverage, Sub-phase 3.G2: one template-factory call per competency from
 * competencies.ts, each with a content bank spanning both of its two grade bands (1 and 2, mapped
 * to gradeCount 1..2 per Research Decision 3). Author judgment (FR-006) picked the fitting
 * template per item — no fixed rule.
 */

export const countsReadsWritesTo1000 = createNumericAnswerPlugin({
  pluginId: "syllabus-g2-counts-reads-writes-to-1000",
  competencyId: countsReadsWritesTo1000Competency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "Write the number: four hundred and twenty-six" },
      fr: { prompt: "Écris le nombre : quatre cent vingt-six" },
      correctValue: 426,
    },
    {
      grade: 2,
      en: { prompt: "Write the number: nine hundred and eight" },
      fr: { prompt: "Écris le nombre : neuf cent huit" },
      correctValue: 908,
    },
  ],
});

export const ordersNumbersTo1000 = createMultipleChoicePlugin({
  pluginId: "syllabus-g2-orders-numbers-to-1000",
  competencyId: ordersNumbersTo1000Competency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "Which number is the smallest: 245, 254, 199?",
        options: ["245", "254", "199"],
        correctIndex: 2,
      },
      fr: {
        prompt: "Quel est le plus petit nombre : 245, 254, 199 ?",
        options: ["245", "254", "199"],
        correctIndex: 2,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "Which number is the largest: 683, 638, 863?",
        options: ["683", "638", "863"],
        correctIndex: 2,
      },
      fr: {
        prompt: "Quel est le plus grand nombre : 683, 638, 863 ?",
        options: ["683", "638", "863"],
        correctIndex: 2,
      },
    },
  ],
});

export const partitionsThreeDigitNumbers = createNumericAnswerPlugin({
  pluginId: "syllabus-g2-partitions-three-digit-numbers",
  competencyId: partitionsThreeDigitNumbersCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "3 hundreds + 4 tens + 2 units = ?" },
      fr: { prompt: "3 centaines + 4 dizaines + 2 unités = ?" },
      correctValue: 342,
    },
    {
      grade: 2,
      en: { prompt: "6 hundreds + 0 tens + 7 units = ?" },
      fr: { prompt: "6 centaines + 0 dizaine + 7 unités = ?" },
      correctValue: 607,
    },
  ],
});

export const digitValueInThreeDigitNumber = createNumericAnswerPlugin({
  pluginId: "syllabus-g2-digit-value-in-three-digit-number",
  competencyId: digitValueInThreeDigitNumberCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "In the number 452, what is the value of the digit 5?" },
      fr: { prompt: "Dans le nombre 452, quelle est la valeur du chiffre 5 ?" },
      correctValue: 50,
    },
    {
      grade: 2,
      en: { prompt: "In the number 809, what is the value of the digit 8?" },
      fr: { prompt: "Dans le nombre 809, quelle est la valeur du chiffre 8 ?" },
      correctValue: 800,
    },
  ],
});

export const numberBondsWithin20 = createNumericAnswerPlugin({
  pluginId: "syllabus-g2-number-bonds-within-20",
  competencyId: numberBondsWithin20Competency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "14 + ? = 20" },
      fr: { prompt: "14 + ? = 20" },
      correctValue: 6,
    },
    {
      grade: 2,
      en: { prompt: "What two numbers make 17? 17 = 9 + ?" },
      fr: { prompt: "Quels sont les deux nombres qui font 17 ? 17 = 9 + ?" },
      correctValue: 8,
    },
  ],
});

export const addSubtractTwoDigitWithRegrouping = createNumericAnswerPlugin({
  pluginId: "syllabus-g2-add-subtract-two-digit-with-regrouping",
  competencyId: addSubtractTwoDigitWithRegroupingCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "37 + 26 = ?" },
      fr: { prompt: "37 + 26 = ?" },
      correctValue: 63,
    },
    {
      grade: 2,
      en: { prompt: "82 - 47 = ?" },
      fr: { prompt: "82 - 47 = ?" },
      correctValue: 35,
    },
  ],
});

export const additionCommutativeSubtractionNot = createTrueFalsePlugin({
  pluginId: "syllabus-g2-addition-commutative-subtraction-not",
  competencyId: additionCommutativeSubtractionNotCompetency.id,
  bank: [
    {
      grade: 1,
      en: { statement: "8 + 5 gives the same answer as 5 + 8.", isTrue: true },
      fr: { statement: "8 + 5 donne le même résultat que 5 + 8.", isTrue: true },
    },
    {
      grade: 2,
      en: { statement: "9 - 3 gives the same answer as 3 - 9.", isTrue: false },
      fr: { statement: "9 - 3 donne le même résultat que 3 - 9.", isTrue: false },
    },
  ],
});

export const timesTables2510 = createNumericAnswerPlugin({
  pluginId: "syllabus-g2-times-tables-2-5-10",
  competencyId: timesTables2510Competency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "5 x 4 = ?" },
      fr: { prompt: "5 x 4 = ?" },
      correctValue: 20,
    },
    {
      grade: 2,
      en: { prompt: "How many 2s make 18? 18 ÷ 2 = ?" },
      fr: { prompt: "Combien de fois 2 dans 18 ? 18 ÷ 2 = ?" },
      correctValue: 9,
    },
  ],
});

export const divisionSharingGroupingRemainders = createNumericAnswerPlugin({
  pluginId: "syllabus-g2-division-sharing-grouping-remainders",
  competencyId: divisionSharingGroupingRemaindersCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "Share 12 sweets equally between 3 children. How many does each get?" },
      fr: { prompt: "Partage 12 bonbons également entre 3 enfants. Combien chacun en reçoit-il ?" },
      correctValue: 4,
    },
    {
      grade: 2,
      en: { prompt: "13 buns are put into boxes of 4. How many buns are left over?" },
      fr: { prompt: "13 brioches sont mises dans des boîtes de 4. Combien de brioches restent-elles ?" },
      correctValue: 1,
    },
  ],
});

export const addSubtractOneDigitToTwoDigitMentally = createNumericAnswerPlugin({
  pluginId: "syllabus-g2-add-subtract-one-digit-to-two-digit",
  competencyId: addSubtractOneDigitToTwoDigitMentallyCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "34 + 8 = ?" },
      fr: { prompt: "34 + 8 = ?" },
      correctValue: 42,
    },
    {
      grade: 2,
      en: { prompt: "71 - 6 = ?" },
      fr: { prompt: "71 - 6 = ?" },
      correctValue: 65,
    },
  ],
});

export const doublesHalvesTo50Mentally = createNumericAnswerPlugin({
  pluginId: "syllabus-g2-doubles-halves-to-50",
  competencyId: doublesHalvesTo50MentallyCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "Double 14. What is the answer?" },
      fr: { prompt: "Double 14. Quel est le résultat ?" },
      correctValue: 28,
    },
    {
      grade: 2,
      en: { prompt: "Half of 46. What is the answer?" },
      fr: { prompt: "La moitié de 46. Quel est le résultat ?" },
      correctValue: 23,
    },
  ],
});

export const thirdsQuartersFifths = createMultipleChoicePlugin({
  pluginId: "syllabus-g2-thirds-quarters-fifths",
  competencyId: thirdsQuartersFifthsCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "A cake is cut into 3 equal pieces. What is one piece called?",
        options: ["A third", "A quarter", "A fifth"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Un gâteau est coupé en 3 parts égales. Comment s'appelle une part ?",
        options: ["Un tiers", "Un quart", "Un cinquième"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "Which fraction is the same amount as 2/4?",
        options: ["1/2", "1/3", "1/5"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Quelle fraction représente la même quantité que 2/4 ?",
        options: ["1/2", "1/3", "1/5"],
        correctIndex: 0,
      },
    },
  ],
});

export const measuresMassAndCapacity = createNumericAnswerPlugin({
  pluginId: "syllabus-g2-mass-and-capacity",
  competencyId: measuresMassAndCapacityCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "A scale's pointer stops exactly on the 300 g mark. What is the mass, in g?" },
      fr: { prompt: "L'aiguille de la balance s'arrête exactement sur 300 g. Quelle est la masse, en g ?" },
      correctValue: 300,
    },
    {
      grade: 2,
      en: { prompt: "A jug's water level is exactly on the 450 ml mark. What is the capacity, in ml?" },
      fr: { prompt: "Le niveau d'eau du récipient est exactement sur 450 ml. Quelle est la contenance, en ml ?" },
      correctValue: 450,
    },
  ],
});

export const metricUnitsRelationships = createMultipleChoicePlugin({
  pluginId: "syllabus-g2-metric-units-relationships",
  competencyId: metricUnitsRelationshipsCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "How many centimetres are in 1 metre?",
        options: ["10", "100", "1000"],
        correctIndex: 1,
      },
      fr: {
        prompt: "Combien de centimètres y a-t-il dans 1 mètre ?",
        options: ["10", "100", "1000"],
        correctIndex: 1,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "How many grams are in 1 kilogram?",
        options: ["10", "100", "1000"],
        correctIndex: 2,
      },
      fr: {
        prompt: "Combien de grammes y a-t-il dans 1 kilogramme ?",
        options: ["10", "100", "1000"],
        correctIndex: 2,
      },
    },
  ],
});

export const tellsTimeFiveMinutesQuarterHour = createMultipleChoicePlugin({
  pluginId: "syllabus-g2-time-five-minutes-quarter-hour",
  competencyId: tellsTimeFiveMinutesQuarterHourCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "The minute hand is on the 3. How many minutes past the hour is it?",
        options: ["5 minutes", "15 minutes", "30 minutes"],
        correctIndex: 1,
      },
      fr: {
        prompt: "La grande aiguille est sur le 3. Combien de minutes après l'heure est-il ?",
        options: ["5 minutes", "15 minutes", "30 minutes"],
        correctIndex: 1,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "The minute hand is on the 7. How many minutes past the hour is it?",
        options: ["7 minutes", "14 minutes", "35 minutes"],
        correctIndex: 2,
      },
      fr: {
        prompt: "La grande aiguille est sur le 7. Combien de minutes après l'heure est-il ?",
        options: ["7 minutes", "14 minutes", "35 minutes"],
        correctIndex: 2,
      },
    },
  ],
});

export const daysWeeksMonthsCounts = createNumericAnswerPlugin({
  pluginId: "syllabus-g2-days-weeks-months-counts",
  competencyId: daysWeeksMonthsCountsCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "How many days are in one week?" },
      fr: { prompt: "Combien de jours y a-t-il dans une semaine ?" },
      correctValue: 7,
    },
    {
      grade: 2,
      en: { prompt: "How many weeks are in one year?" },
      fr: { prompt: "Combien de semaines y a-t-il dans une année ?" },
      correctValue: 52,
    },
  ],
});

export const countsShapeProperties = createNumericAnswerPlugin({
  pluginId: "syllabus-g2-counts-shape-properties",
  competencyId: countsShapePropertiesCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "How many sides does a hexagon have?" },
      fr: { prompt: "Combien de côtés a un hexagone ?" },
      correctValue: 6,
    },
    {
      grade: 2,
      en: { prompt: "How many faces does a cube have?" },
      fr: { prompt: "Combien de faces a un cube ?" },
      correctValue: 6,
    },
  ],
});

export const recognisesLineOfSymmetry = createTrueFalsePlugin({
  pluginId: "syllabus-g2-recognises-line-of-symmetry",
  competencyId: recognisesLineOfSymmetryCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        statement: "A square has at least one line of symmetry.",
        isTrue: true,
      },
      fr: {
        statement: "Un carré a au moins un axe de symétrie.",
        isTrue: true,
      },
    },
    {
      grade: 2,
      en: {
        statement: "Folding a symmetrical figure along its line of symmetry always makes the two halves match exactly.",
        isTrue: true,
      },
      fr: {
        statement: "Plier une figure symétrique le long de son axe de symétrie fait toujours correspondre les deux moitiés exactement.",
        isTrue: true,
      },
    },
  ],
});

export const describesGridPosition = createFillInBlankPlugin({
  pluginId: "syllabus-g2-describes-grid-position",
  competencyId: describesGridPositionCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        promptWithBlank: "On a lettered-and-numbered grid, the square in column B, row 4 is written ___.",
        answer: "B4",
      },
      fr: {
        promptWithBlank: "Sur une grille avec lettres et nombres, la case colonne B, ligne 4 s'écrit ___.",
        answer: "B4",
      },
    },
    {
      grade: 2,
      en: {
        promptWithBlank: "On a lettered-and-numbered grid, the square in column D, row 2 is written ___.",
        answer: "D2",
      },
      fr: {
        promptWithBlank: "Sur une grille avec lettres et nombres, la case colonne D, ligne 2 s'écrit ___.",
        answer: "D2",
      },
    },
  ],
});

export const readsTallyChartBarChart = createNumericAnswerPlugin({
  pluginId: "syllabus-g2-tally-chart-bar-chart",
  competencyId: readsTallyChartBarChartCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "A tally chart shows |||| | for pets counted. How many pets is that?" },
      fr: { prompt: "Un tableau de pointage montre |||| | pour des animaux comptés. Combien d'animaux est-ce ?" },
      correctValue: 6,
    },
    {
      grade: 2,
      en: { prompt: "A bar chart bar for 'Apples' reaches the 9 mark on the scale. How many apples does the bar show?" },
      fr: { prompt: "La barre 'Pommes' d'un diagramme en barres atteint la marque 9 sur l'échelle. Combien de pommes la barre montre-t-elle ?" },
      correctValue: 9,
    },
  ],
});

export const findsMissingNumberInEquation = createNumericAnswerPlugin({
  pluginId: "syllabus-g2-finds-missing-number-in-equation",
  competencyId: findsMissingNumberInEquationCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "7 + ? = 12" },
      fr: { prompt: "7 + ? = 12" },
      correctValue: 5,
    },
    {
      grade: 2,
      en: { prompt: "? - 6 = 15" },
      fr: { prompt: "? - 6 = 15" },
      correctValue: 21,
    },
  ],
});

export const solvesOneStepWordProblem = createMultipleChoicePlugin({
  pluginId: "syllabus-g2-solves-one-step-word-problem",
  competencyId: solvesOneStepWordProblemCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "There are 8 birds on a fence. 3 fly away. Which number sentence finds how many are left?",
        options: ["8 - 3", "8 + 3", "8 x 3"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Il y a 8 oiseaux sur une clôture. 3 s'envolent. Quelle opération donne combien il en reste ?",
        options: ["8 - 3", "8 + 3", "8 x 3"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "6 tables each seat 4 people. Which number sentence finds the total number of seats?",
        options: ["6 x 4", "6 + 4", "6 - 4"],
        correctIndex: 0,
      },
      fr: {
        prompt: "6 tables accueillent chacune 4 personnes. Quelle opération donne le nombre total de places ?",
        options: ["6 x 4", "6 + 4", "6 - 4"],
        correctIndex: 0,
      },
    },
  ],
});
