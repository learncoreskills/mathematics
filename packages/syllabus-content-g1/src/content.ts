import { createFillInBlankPlugin } from "@learncoreskills/template-fill-in-the-blank";
import { createMultipleChoicePlugin } from "@learncoreskills/template-multiple-choice";
import { createNumericAnswerPlugin } from "@learncoreskills/template-numeric-answer";
import { createTrueFalsePlugin } from "@learncoreskills/template-true-false";

import {
  addSubtractWithin20MentallyCompetency,
  chooseAdditionOrSubtractionCompetency,
  continuesRepeatingPatternCompetency,
  describesRouteCompetency,
  halfAndQuarterCompetency,
  measuresLengthInCmCompetency,
  measurementVocabularyCompetency,
  monthsAndSeasonsCompetency,
  names2dAnd3dShapesCompetency,
  numberBondsWithin10Competency,
  readsSimplePictogramCompetency,
  readsWritesNumbersTo100Competency,
  shapeOrientationInvarianceCompetency,
  sortsObjectsByCriterionCompetency,
  tellsTimeHourHalfHourCompetency,
} from "./competencies.js";

/**
 * 031-syllabus-activities-coverage, Sub-phase 3.G1: one template-factory call per competency from
 * competencies.ts, each with a content bank spanning both of its two grade bands (1 and 2, mapped
 * to gradeCount 1..2 per Research Decision 3). Author judgment (FR-006) picked the fitting
 * template per item — no fixed rule.
 */

export const readsWritesNumbersTo100 = createNumericAnswerPlugin({
  pluginId: "syllabus-g1-reads-writes-to-100",
  competencyId: readsWritesNumbersTo100Competency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "Write the number: seventy-three" },
      fr: { prompt: "Écris le nombre : soixante-treize" },
      correctValue: 73,
    },
    {
      grade: 2,
      en: { prompt: "Write the number: ninety-six" },
      fr: { prompt: "Écris le nombre : quatre-vingt-seize" },
      correctValue: 96,
    },
  ],
});

export const numberBondsWithin10 = createNumericAnswerPlugin({
  pluginId: "syllabus-g1-number-bonds-within-10",
  competencyId: numberBondsWithin10Competency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "6 + ? = 10" },
      fr: { prompt: "6 + ? = 10" },
      correctValue: 4,
    },
    {
      grade: 2,
      en: { prompt: "What two numbers make 9? 9 = 2 + ?" },
      fr: { prompt: "Quels sont les deux nombres qui font 9 ? 9 = 2 + ?" },
      correctValue: 7,
    },
  ],
});

export const addSubtractWithin20Mentally = createNumericAnswerPlugin({
  pluginId: "syllabus-g1-add-subtract-within-20",
  competencyId: addSubtractWithin20MentallyCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "12 + 5 = ?" },
      fr: { prompt: "12 + 5 = ?" },
      correctValue: 17,
    },
    {
      grade: 2,
      en: { prompt: "18 - 9 = ?" },
      fr: { prompt: "18 - 9 = ?" },
      correctValue: 9,
    },
  ],
});

export const halfAndQuarter = createMultipleChoicePlugin({
  pluginId: "syllabus-g1-half-and-quarter",
  competencyId: halfAndQuarterCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "A pizza is cut into 2 equal pieces. What is one piece called?",
        options: ["A half", "A quarter", "A whole"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Une pizza est coupée en 2 parts égales. Comment s'appelle une part ?",
        options: ["Une moitié", "Un quart", "Un tout"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "A chocolate bar is cut into 4 equal pieces. What is one piece called?",
        options: ["A half", "A quarter", "A third"],
        correctIndex: 1,
      },
      fr: {
        prompt: "Une tablette de chocolat est coupée en 4 parts égales. Comment s'appelle une part ?",
        options: ["Une moitié", "Un quart", "Un tiers"],
        correctIndex: 1,
      },
    },
  ],
});

export const measuresLengthInCm = createNumericAnswerPlugin({
  pluginId: "syllabus-g1-length-in-cm",
  competencyId: measuresLengthInCmCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "A pencil measured from zero on a ruler ends at the 8 cm mark. How long is it, in cm?" },
      fr: { prompt: "Un crayon mesuré à partir de zéro sur une règle s'arrête à 8 cm. Quelle est sa longueur, en cm ?" },
      correctValue: 8,
    },
    {
      grade: 2,
      en: { prompt: "A ribbon measured from zero on a ruler ends at the 15 cm mark. How long is it, in cm?" },
      fr: { prompt: "Un ruban mesuré à partir de zéro sur une règle s'arrête à 15 cm. Quelle est sa longueur, en cm ?" },
      correctValue: 15,
    },
  ],
});

export const measurementVocabulary = createMultipleChoicePlugin({
  pluginId: "syllabus-g1-measurement-vocabulary",
  competencyId: measurementVocabularyCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "Which word describes how long something is?",
        options: ["Length", "Mass", "Capacity"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Quel mot décrit à quel point quelque chose est long ?",
        options: ["Longueur", "Masse", "Capacité"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "Which word describes how heavy something is?",
        options: ["Length", "Mass", "Time"],
        correctIndex: 1,
      },
      fr: {
        prompt: "Quel mot décrit à quel point quelque chose est lourd ?",
        options: ["Longueur", "Masse", "Temps"],
        correctIndex: 1,
      },
    },
  ],
});

export const tellsTimeHourHalfHour = createMultipleChoicePlugin({
  pluginId: "syllabus-g1-time-hour-half-hour",
  competencyId: tellsTimeHourHalfHourCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "The clock's hour hand is on 3 and the minute hand is on 12. What time is it?",
        options: ["3 o'clock", "Half past 3", "3:15"],
        correctIndex: 0,
      },
      fr: {
        prompt: "La petite aiguille est sur 3 et la grande aiguille est sur 12. Quelle heure est-il ?",
        options: ["3 heures", "3 heures et demie", "3h15"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "The clock's hour hand is between 7 and 8, and the minute hand is on 6. What time is it?",
        options: ["7 o'clock", "Half past 7", "8 o'clock"],
        correctIndex: 1,
      },
      fr: {
        prompt: "La petite aiguille est entre 7 et 8, et la grande aiguille est sur 6. Quelle heure est-il ?",
        options: ["7 heures", "7 heures et demie", "8 heures"],
        correctIndex: 1,
      },
    },
  ],
});

export const monthsAndSeasons = createFillInBlankPlugin({
  pluginId: "syllabus-g1-months-and-seasons",
  competencyId: monthsAndSeasonsCompetency.id,
  bank: [
    {
      grade: 1,
      en: { promptWithBlank: "The month after January is ___.", answer: "February" },
      fr: { promptWithBlank: "Le mois après janvier est ___.", answer: "février" },
    },
    {
      grade: 2,
      en: { promptWithBlank: "The season after winter is ___.", answer: "spring" },
      fr: { promptWithBlank: "La saison après l'hiver est ___.", answer: "printemps" },
    },
  ],
});

export const names2dAnd3dShapes = createMultipleChoicePlugin({
  pluginId: "syllabus-g1-names-2d-3d-shapes",
  competencyId: names2dAnd3dShapesCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "Which shape has 3 straight sides?",
        options: ["Triangle", "Circle", "Square"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Quelle forme a 3 côtés droits ?",
        options: ["Triangle", "Cercle", "Carré"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "Which 3D shape looks like a ball?",
        options: ["Cube", "Sphere", "Cylinder"],
        correctIndex: 1,
      },
      fr: {
        prompt: "Quelle forme en 3D ressemble à une balle ?",
        options: ["Cube", "Sphère", "Cylindre"],
        correctIndex: 1,
      },
    },
  ],
});

export const shapeOrientationInvariance = createTrueFalsePlugin({
  pluginId: "syllabus-g1-shape-orientation-invariance",
  competencyId: shapeOrientationInvarianceCompetency.id,
  bank: [
    {
      grade: 1,
      en: { statement: "A triangle turned upside down is still a triangle.", isTrue: true },
      fr: { statement: "Un triangle retourné est toujours un triangle.", isTrue: true },
    },
    {
      grade: 2,
      en: {
        statement: "A square becomes a triangle when it is made smaller.",
        isTrue: false,
      },
      fr: {
        statement: "Un carré devient un triangle quand on le rend plus petit.",
        isTrue: false,
      },
    },
  ],
});

export const describesRoute = createMultipleChoicePlugin({
  pluginId: "syllabus-g1-describes-route",
  competencyId: describesRouteCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "You are facing the door. To reach the window on your left, which way do you turn?",
        options: ["Turn left", "Turn right", "Go forward"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Tu fais face à la porte. Pour atteindre la fenêtre à ta gauche, de quel côté tournes-tu ?",
        options: ["Tourne à gauche", "Tourne à droite", "Avance"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "To go from the kitchen straight to the hallway with no turns, what do you do?",
        options: ["Turn left", "Turn right", "Go forward"],
        correctIndex: 2,
      },
      fr: {
        prompt: "Pour aller de la cuisine directement au couloir sans tourner, que fais-tu ?",
        options: ["Tourne à gauche", "Tourne à droite", "Avance"],
        correctIndex: 2,
      },
    },
  ],
});

export const sortsObjectsByCriterion = createMultipleChoicePlugin({
  pluginId: "syllabus-g1-sorts-objects-by-criterion",
  competencyId: sortsObjectsByCriterionCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "A red circle, a red square, and a blue circle are sorted into two groups by colour. Which two go together?",
        options: ["The red circle and the red square", "The red circle and the blue circle", "All three together"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Un cercle rouge, un carré rouge et un cercle bleu sont triés en deux groupes par couleur. Lesquels vont ensemble ?",
        options: ["Le cercle rouge et le carré rouge", "Le cercle rouge et le cercle bleu", "Les trois ensemble"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "A big dog, a small dog, and a big cat are sorted by size. Which two go together?",
        options: ["The big dog and the small dog", "The big dog and the big cat", "The small dog and the big cat"],
        correctIndex: 1,
      },
      fr: {
        prompt: "Un grand chien, un petit chien et un grand chat sont triés par taille. Lesquels vont ensemble ?",
        options: ["Le grand chien et le petit chien", "Le grand chien et le grand chat", "Le petit chien et le grand chat"],
        correctIndex: 1,
      },
    },
  ],
});

export const readsSimplePictogram = createNumericAnswerPlugin({
  pluginId: "syllabus-g1-reads-simple-pictogram",
  competencyId: readsSimplePictogramCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "A pictogram shows 4 apple pictures for Monday, each picture = 1 apple. How many apples were picked on Monday?" },
      fr: { prompt: "Un pictogramme montre 4 images de pommes pour lundi, chaque image = 1 pomme. Combien de pommes ont été cueillies lundi ?" },
      correctValue: 4,
    },
    {
      grade: 2,
      en: { prompt: "A pictogram shows 3 star pictures for Tuesday, each picture = 2 stars. How many stars in total for Tuesday?" },
      fr: { prompt: "Un pictogramme montre 3 images d'étoiles pour mardi, chaque image = 2 étoiles. Combien d'étoiles au total pour mardi ?" },
      correctValue: 6,
    },
  ],
});

export const continuesRepeatingPattern = createFillInBlankPlugin({
  pluginId: "syllabus-g1-continues-repeating-pattern",
  competencyId: continuesRepeatingPatternCompetency.id,
  bank: [
    {
      grade: 1,
      en: { promptWithBlank: "Red, blue, red, blue, ___", answer: "red" },
      fr: { promptWithBlank: "Rouge, bleu, rouge, bleu, ___", answer: "rouge" },
    },
    {
      grade: 2,
      en: { promptWithBlank: "1, 2, 3, 1, 2, 3, 1, ___", answer: "2" },
      fr: { promptWithBlank: "1, 2, 3, 1, 2, 3, 1, ___", answer: "2" },
    },
  ],
});

export const chooseAdditionOrSubtraction = createMultipleChoicePlugin({
  pluginId: "syllabus-g1-choose-addition-or-subtraction",
  competencyId: chooseAdditionOrSubtractionCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "Maya had 5 stickers and got 3 more. Which operation finds her new total?",
        options: ["Addition", "Subtraction", "Neither"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Maya avait 5 autocollants et en a reçu 3 de plus. Quelle opération donne son nouveau total ?",
        options: ["Addition", "Soustraction", "Aucune"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "Sam had 9 marbles and gave 4 away. Which operation finds how many he has left?",
        options: ["Addition", "Subtraction", "Neither"],
        correctIndex: 1,
      },
      fr: {
        prompt: "Sam avait 9 billes et en a donné 4. Quelle opération donne combien il lui en reste ?",
        options: ["Addition", "Soustraction", "Aucune"],
        correctIndex: 1,
      },
    },
  ],
});
