import { createFillInBlankPlugin } from "@learncoreskills/template-fill-in-the-blank";
import { createMultipleChoicePlugin } from "@learncoreskills/template-multiple-choice";
import { createNumericAnswerPlugin } from "@learncoreskills/template-numeric-answer";
import { createTrueFalsePlugin } from "@learncoreskills/template-true-false";

import {
  addSubtractDecimalsTwoPlacesCompetency,
  addSubtractFourDigitAcrossZerosCompetency,
  anglesOnLineAndAroundPointCompetency,
  calculatesAreaRectangleCompoundCompetency,
  calculatesDurationsCrossingHoursMidnightCompetency,
  comparesOrdersFractionsDifferentDenominatorsCompetency,
  convertsImproperFractionsMixedNumbersCompetency,
  describesRelationshipBetweenColumnsCompetency,
  dividesThreeDigitByOneDigitWithRemainderCompetency,
  drawsReadsLineGraphTrendCompetency,
  estimatesLengthMassVolumeCompetency,
  explainsMethodAloudCompetency,
  extendsPlaceValueToMillionsCompetency,
  findsFractionOfQuantityCompetency,
  findsModeRangeDataSetCompetency,
  instantTableFactRecallCompetency,
  knowsTablesTo12x12Competency,
  measuresDrawsAngleWithProtractorCompetency,
  multipliesThreeDigitByOneDigitCompetency,
  plotsReadsCoordinatesFirstQuadrantCompetency,
  readsScaleWithUnlabelledDivisionsCompetency,
  readsWritesOrdersToMillionCompetency,
  roundingCompensationMentallyCompetency,
  solvesMultiStepMixedOperationsUnitsCompetency,
  tenthsHundredthsAsDecimalsNumberLineCompetency,
  translatesReflectsShapeOnGridCompetency,
  triangleAnglesSum180Competency,
  understandsPercentageAsOutOf100Competency,
  usesCalendarDateWeeksAheadCompetency,
  usesSymbolBoxForUnknownCompetency,
  worksSystematicallyAllSolutionsCompetency,
} from "./competencies.js";

/**
 * 031-syllabus-activities-coverage, Sub-phase 3.G4: one template-factory call per competency from
 * competencies.ts, each with a content bank spanning both of its two grade bands (1 and 2, mapped
 * to gradeCount 1..2 per Research Decision 3). Author judgment (FR-006) picked the fitting
 * template per item — no fixed rule.
 *
 * Phase 4 (US3) flags — a single practice style under-serves these skills; left as a note for the
 * future second-activity pass (not built here, per task scope):
 * - dividesThreeDigitByOneDigitWithRemainderCompetency: numeric-answer drills the division fact,
 *   but the syllabus text also asks the learner to *interpret* what the remainder means in
 *   context — a multiple-choice "what does the remainder represent" item would round this out.
 * - estimatesLengthMassVolumeCompetency: multiple-choice checks recognition of a sensible
 *   estimate, but the skill is fundamentally a hands-on "estimate before measuring" habit that a
 *   second, more open item (e.g. numeric-answer "give your estimate") would serve better.
 * - explainsMethodAloudCompetency: true-false only checks recognition of a good explanation; the
 *   actual skill (explaining aloud) cannot be captured by any current template and would benefit
 *   from a distinct free-response-style activity if one is ever added.
 */

export const readsWritesOrdersToMillion = createNumericAnswerPlugin({
  pluginId: "syllabus-g4-reads-writes-orders-to-million",
  competencyId: readsWritesOrdersToMillionCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "Write the number: four hundred twelve thousand, six hundred" },
      fr: { prompt: "Écris le nombre : quatre cent douze mille six cents" },
      correctValue: 412600,
    },
    {
      grade: 2,
      en: { prompt: "Write the number: two million, thirty thousand and five" },
      fr: { prompt: "Écris le nombre : deux millions trente mille cinq" },
      correctValue: 2030005,
    },
  ],
});

export const extendsPlaceValueToMillions = createNumericAnswerPlugin({
  pluginId: "syllabus-g4-extends-place-value-to-millions",
  competencyId: extendsPlaceValueToMillionsCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "In the number 3,482,109, what is the value of the digit 8?" },
      fr: { prompt: "Dans le nombre 3 482 109, quelle est la valeur du chiffre 8 ?" },
      correctValue: 80000,
    },
    {
      grade: 2,
      en: { prompt: "In the number 6,057,341, what is the value of the digit 6?" },
      fr: { prompt: "Dans le nombre 6 057 341, quelle est la valeur du chiffre 6 ?" },
      correctValue: 6000000,
    },
  ],
});

export const addSubtractFourDigitAcrossZeros = createNumericAnswerPlugin({
  pluginId: "syllabus-g4-add-subtract-four-digit-across-zeros",
  competencyId: addSubtractFourDigitAcrossZerosCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "4,002 - 1,586 = ?" },
      fr: { prompt: "4 002 - 1 586 = ?" },
      correctValue: 2416,
    },
    {
      grade: 2,
      en: { prompt: "5,000 - 2,347 = ?" },
      fr: { prompt: "5 000 - 2 347 = ?" },
      correctValue: 2653,
    },
  ],
});

export const knowsTablesTo12x12 = createNumericAnswerPlugin({
  pluginId: "syllabus-g4-knows-tables-to-12x12",
  competencyId: knowsTablesTo12x12Competency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "9 x 11 = ?" },
      fr: { prompt: "9 x 11 = ?" },
      correctValue: 99,
    },
    {
      grade: 2,
      en: { prompt: "144 ÷ 12 = ?" },
      fr: { prompt: "144 ÷ 12 = ?" },
      correctValue: 12,
    },
  ],
});

export const multipliesThreeDigitByOneDigit = createNumericAnswerPlugin({
  pluginId: "syllabus-g4-multiplies-three-digit-by-one-digit",
  competencyId: multipliesThreeDigitByOneDigitCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "213 x 4 = ?" },
      fr: { prompt: "213 x 4 = ?" },
      correctValue: 852,
    },
    {
      grade: 2,
      en: { prompt: "348 x 6 = ?" },
      fr: { prompt: "348 x 6 = ?" },
      correctValue: 2088,
    },
  ],
});

export const dividesThreeDigitByOneDigitWithRemainder = createFillInBlankPlugin({
  pluginId: "syllabus-g4-divides-three-digit-by-one-digit-with-remainder",
  competencyId: dividesThreeDigitByOneDigitWithRemainderCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        promptWithBlank: "317 shared equally among 5 people: each gets 63, with ___ left over.",
        answer: "2",
      },
      fr: {
        promptWithBlank:
          "317 partagé également entre 5 personnes : chacun reçoit 63, avec ___ en trop.",
        answer: "2",
      },
    },
    {
      grade: 2,
      en: {
        promptWithBlank:
          "A minibus seats 8. To carry 250 people, you need ___ full minibuses plus one more partly full.",
        answer: "31",
      },
      fr: {
        promptWithBlank:
          "Un minibus a 8 places. Pour transporter 250 personnes, il faut ___ minibus pleins, plus un autre partiellement plein.",
        answer: "31",
      },
    },
  ],
});

export const roundingCompensationMentally = createNumericAnswerPlugin({
  pluginId: "syllabus-g4-rounding-compensation-mentally",
  competencyId: roundingCompensationMentallyCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "356 + 99 = ? (think: +100 then -1)" },
      fr: { prompt: "356 + 99 = ? (pense : +100 puis -1)" },
      correctValue: 455,
    },
    {
      grade: 2,
      en: { prompt: "482 - 199 = ? (think: -200 then +1)" },
      fr: { prompt: "482 - 199 = ? (pense : -200 puis +1)" },
      correctValue: 283,
    },
  ],
});

export const instantTableFactRecall = createNumericAnswerPlugin({
  pluginId: "syllabus-g4-instant-table-fact-recall",
  competencyId: instantTableFactRecallCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "7 x 8 = ?" },
      fr: { prompt: "7 x 8 = ?" },
      correctValue: 56,
    },
    {
      grade: 2,
      en: { prompt: "108 ÷ 9 = ?" },
      fr: { prompt: "108 ÷ 9 = ?" },
      correctValue: 12,
    },
  ],
});

export const comparesOrdersFractionsDifferentDenominators = createMultipleChoicePlugin({
  pluginId: "syllabus-g4-compares-orders-fractions-different-denominators",
  competencyId: comparesOrdersFractionsDifferentDenominatorsCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "Which fraction is larger: 2/3 or 3/5?",
        options: ["2/3", "3/5", "They are equal"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Quelle fraction est la plus grande : 2/3 ou 3/5 ?",
        options: ["2/3", "3/5", "Elles sont égales"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "Put in order from smallest to largest: 1/2, 1/4, 3/4 — which is smallest?",
        options: ["1/4", "1/2", "3/4"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Range du plus petit au plus grand : 1/2, 1/4, 3/4 — lequel est le plus petit ?",
        options: ["1/4", "1/2", "3/4"],
        correctIndex: 0,
      },
    },
  ],
});

export const convertsImproperFractionsMixedNumbers = createFillInBlankPlugin({
  pluginId: "syllabus-g4-converts-improper-fractions-mixed-numbers",
  competencyId: convertsImproperFractionsMixedNumbersCompetency.id,
  bank: [
    {
      grade: 1,
      en: { promptWithBlank: "7/2 as a mixed number is ___.", answer: "3 1/2" },
      fr: { promptWithBlank: "7/2 en nombre fractionnaire est ___.", answer: "3 1/2" },
    },
    {
      grade: 2,
      en: { promptWithBlank: "2 3/4 as an improper fraction is ___.", answer: "11/4" },
      fr: { promptWithBlank: "2 3/4 en fraction impropre est ___.", answer: "11/4" },
    },
  ],
});

export const findsFractionOfQuantity = createNumericAnswerPlugin({
  pluginId: "syllabus-g4-finds-fraction-of-quantity",
  competencyId: findsFractionOfQuantityCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "What is 3/5 of 40?" },
      fr: { prompt: "Combien font 3/5 de 40 ?" },
      correctValue: 24,
    },
    {
      grade: 2,
      en: { prompt: "What is 5/6 of 72?" },
      fr: { prompt: "Combien font 5/6 de 72 ?" },
      correctValue: 60,
    },
  ],
});

export const tenthsHundredthsAsDecimalsNumberLine = createMultipleChoicePlugin({
  pluginId: "syllabus-g4-tenths-hundredths-as-decimals-number-line",
  competencyId: tenthsHundredthsAsDecimalsNumberLineCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "Which decimal is the same as 7/10?",
        options: ["0.7", "0.07", "7.0"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Quel décimal correspond à 7/10 ?",
        options: ["0,7", "0,07", "7,0"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "On a number line from 0 to 1, where does 0.35 sit?",
        options: [
          "Between 0.3 and 0.4, closer to 0.4",
          "Between 0.5 and 0.6",
          "Between 0 and 0.1",
        ],
        correctIndex: 0,
      },
      fr: {
        prompt: "Sur une droite numérique de 0 à 1, où se trouve 0,35 ?",
        options: [
          "Entre 0,3 et 0,4, plus proche de 0,4",
          "Entre 0,5 et 0,6",
          "Entre 0 et 0,1",
        ],
        correctIndex: 0,
      },
    },
  ],
});

export const addSubtractDecimalsTwoPlaces = createNumericAnswerPlugin({
  pluginId: "syllabus-g4-add-subtract-decimals-two-places",
  competencyId: addSubtractDecimalsTwoPlacesCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "12.45 + 3.60 = ?" },
      fr: { prompt: "12,45 + 3,60 = ?" },
      correctValue: 16.05,
    },
    {
      grade: 2,
      en: { prompt: "20.30 - 8.75 = ?" },
      fr: { prompt: "20,30 - 8,75 = ?" },
      correctValue: 11.55,
    },
  ],
});

export const understandsPercentageAsOutOf100 = createMultipleChoicePlugin({
  pluginId: "syllabus-g4-understands-percentage-as-out-of-100",
  competencyId: understandsPercentageAsOutOf100Competency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "What does 45% mean?",
        options: ["45 out of every 100", "45 out of every 10", "45 out of every 1000"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Que signifie 45 % ?",
        options: ["45 sur 100", "45 sur 10", "45 sur 1000"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "A grid of 100 squares has 60 shaded. What percentage is shaded?",
        options: ["60%", "6%", "16%"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Une grille de 100 cases a 60 cases colorées. Quel pourcentage est colorié ?",
        options: ["60 %", "6 %", "16 %"],
        correctIndex: 0,
      },
    },
  ],
});

export const calculatesAreaRectangleCompound = createNumericAnswerPlugin({
  pluginId: "syllabus-g4-calculates-area-rectangle-compound",
  competencyId: calculatesAreaRectangleCompoundCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "A rectangle is 9 cm long and 4 cm wide. What is its area, in cm²?" },
      fr: {
        prompt: "Un rectangle mesure 9 cm de long et 4 cm de large. Quelle est son aire, en cm² ?",
      },
      correctValue: 36,
    },
    {
      grade: 2,
      en: {
        prompt:
          "An L-shape is made of a 6 cm x 5 cm rectangle with a 2 cm x 3 cm rectangle removed from one corner. What is its area, in cm²?",
      },
      fr: {
        prompt:
          "Une forme en L est formée d'un rectangle 6 cm x 5 cm auquel on retire un rectangle 2 cm x 3 cm dans un coin. Quelle est son aire, en cm² ?",
      },
      correctValue: 24,
    },
  ],
});

export const estimatesLengthMassVolume = createMultipleChoicePlugin({
  pluginId: "syllabus-g4-estimates-length-mass-volume",
  competencyId: estimatesLengthMassVolumeCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "Which is the best estimate for the length of a classroom door?",
        options: ["2 metres", "20 centimetres", "20 metres"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Quelle est la meilleure estimation pour la longueur d'une porte de classe ?",
        options: ["2 mètres", "20 centimètres", "20 mètres"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "Which is the best estimate for the mass of a bag of apples?",
        options: ["1 kilogram", "1 gram", "100 kilograms"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Quelle est la meilleure estimation pour la masse d'un sac de pommes ?",
        options: ["1 kilogramme", "1 gramme", "100 kilogrammes"],
        correctIndex: 0,
      },
    },
  ],
});

export const readsScaleWithUnlabelledDivisions = createNumericAnswerPlugin({
  pluginId: "syllabus-g4-reads-scale-with-unlabelled-divisions",
  competencyId: readsScaleWithUnlabelledDivisionsCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt:
          "A scale has marks at 0, 10 and 20 with two unlabelled marks evenly spaced between them. What number does the first unlabelled mark show?",
      },
      fr: {
        prompt:
          "Une échelle a des marques à 0, 10 et 20 avec deux marques non étiquetées également espacées entre elles. Quel nombre montre la première marque non étiquetée ?",
      },
      correctValue: 10,
    },
    {
      grade: 2,
      en: {
        prompt:
          "A measuring jug has marks at 0 ml, 100 ml and 200 ml with four unlabelled marks evenly spaced between 100 and 200. What does the second unlabelled mark after 100 show?",
      },
      fr: {
        prompt:
          "Un verre doseur a des marques à 0 ml, 100 ml et 200 ml avec quatre marques non étiquetées également espacées entre 100 et 200. Que montre la deuxième marque non étiquetée après 100 ?",
      },
      correctValue: 140,
    },
  ],
});

export const calculatesDurationsCrossingHoursMidnight = createNumericAnswerPlugin({
  pluginId: "syllabus-g4-calculates-durations-crossing-hours-midnight",
  competencyId: calculatesDurationsCrossingHoursMidnightCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "A train leaves at 23:40 and arrives at 00:15. How many minutes is the journey?" },
      fr: {
        prompt: "Un train part à 23h40 et arrive à 00h15. Combien de minutes dure le trajet ?",
      },
      correctValue: 35,
    },
    {
      grade: 2,
      en: {
        prompt: "A bus leaves at 21:50 and the timetable says the journey takes 55 minutes. What time does it arrive?",
      },
      fr: {
        prompt:
          "Un bus part à 21h50 et l'horaire indique que le trajet dure 55 minutes. À quelle heure arrive-t-il ? (Réponds en minutes après minuit, par exemple 22h45 = 1365)",
      },
      correctValue: 1365,
    },
  ],
});

export const usesCalendarDateWeeksAhead = createFillInBlankPlugin({
  pluginId: "syllabus-g4-uses-calendar-date-weeks-ahead",
  competencyId: usesCalendarDateWeeksAheadCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        promptWithBlank: "Today is March 3rd. Three weeks from today is March ___.",
        answer: "24",
      },
      fr: {
        promptWithBlank: "Aujourd'hui, c'est le 3 mars. Dans trois semaines, ce sera le ___ mars.",
        answer: "24",
      },
    },
    {
      grade: 2,
      en: {
        promptWithBlank: "Today is April 18th. Five weeks from today is May ___.",
        answer: "23",
      },
      fr: {
        promptWithBlank: "Aujourd'hui, c'est le 18 avril. Dans cinq semaines, ce sera le ___ mai.",
        answer: "23",
      },
    },
  ],
});

export const measuresDrawsAngleWithProtractor = createNumericAnswerPlugin({
  pluginId: "syllabus-g4-measures-draws-angle-with-protractor",
  competencyId: measuresDrawsAngleWithProtractorCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "A protractor reading shows an angle starting at 0° and ending at 47°. What is the angle, in degrees?",
      },
      fr: {
        prompt:
          "Un rapporteur montre un angle commençant à 0° et se terminant à 47°. Quel est l'angle, en degrés ?",
      },
      correctValue: 47,
    },
    {
      grade: 2,
      en: {
        prompt: "You need to draw an angle of 132° with a protractor. What number do you mark on the scale?",
      },
      fr: {
        prompt: "Tu dois tracer un angle de 132° avec un rapporteur. Quel nombre marques-tu sur l'échelle ?",
      },
      correctValue: 132,
    },
  ],
});

export const anglesOnLineAndAroundPoint = createTrueFalsePlugin({
  pluginId: "syllabus-g4-angles-on-line-and-around-point",
  competencyId: anglesOnLineAndAroundPointCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        statement: "Angles on a straight line always add up to 180°.",
        isTrue: true,
      },
      fr: {
        statement: "Les angles sur une droite totalisent toujours 180°.",
        isTrue: true,
      },
    },
    {
      grade: 2,
      en: {
        statement:
          "If three angles around a point measure 100°, 150° and 100°, they add up to 360°.",
        isTrue: false,
      },
      fr: {
        statement:
          "Si trois angles autour d'un point mesurent 100°, 150° et 100°, ils totalisent 360°.",
        isTrue: false,
      },
    },
  ],
});

export const triangleAnglesSum180 = createNumericAnswerPlugin({
  pluginId: "syllabus-g4-triangle-angles-sum-180",
  competencyId: triangleAnglesSum180Competency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "A triangle has angles of 60° and 70°. What is the third angle, in degrees?" },
      fr: { prompt: "Un triangle a des angles de 60° et 70°. Quel est le troisième angle, en degrés ?" },
      correctValue: 50,
    },
    {
      grade: 2,
      en: { prompt: "A triangle has angles of 35° and 95°. What is the third angle, in degrees?" },
      fr: { prompt: "Un triangle a des angles de 35° et 95°. Quel est le troisième angle, en degrés ?" },
      correctValue: 50,
    },
  ],
});

export const plotsReadsCoordinatesFirstQuadrant = createMultipleChoicePlugin({
  pluginId: "syllabus-g4-plots-reads-coordinates-first-quadrant",
  competencyId: plotsReadsCoordinatesFirstQuadrantCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "A point is 3 across and 5 up from the origin. What are its coordinates?",
        options: ["(3, 5)", "(5, 3)", "(3, 3)"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Un point est à 3 à droite et 5 en haut de l'origine. Quelles sont ses coordonnées ?",
        options: ["(3, 5)", "(5, 3)", "(3, 3)"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "The point (6, 2) is plotted. How far up from the x-axis is it?",
        options: ["2 units", "6 units", "8 units"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Le point (6, 2) est tracé. À quelle distance de l'axe des x se trouve-t-il ?",
        options: ["2 unités", "6 unités", "8 unités"],
        correctIndex: 0,
      },
    },
  ],
});

export const translatesReflectsShapeOnGrid = createMultipleChoicePlugin({
  pluginId: "syllabus-g4-translates-reflects-shape-on-grid",
  competencyId: translatesReflectsShapeOnGridCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "A shape at (2, 2) is translated 3 right and 1 up. What are its new coordinates?",
        options: ["(5, 3)", "(1, 5)", "(2, 5)"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Une forme en (2, 2) est translatée de 3 à droite et 1 en haut. Quelles sont ses nouvelles coordonnées ?",
        options: ["(5, 3)", "(1, 5)", "(2, 5)"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "A shape is reflected in a vertical mirror line. What stays the same?",
        options: ["Its distance from the mirror line", "Its left-right orientation", "Its position"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Une forme est réfléchie par rapport à une ligne miroir verticale. Qu'est-ce qui reste identique ?",
        options: [
          "Sa distance par rapport à la ligne miroir",
          "Son orientation gauche-droite",
          "Sa position",
        ],
        correctIndex: 0,
      },
    },
  ],
});

export const drawsReadsLineGraphTrend = createMultipleChoicePlugin({
  pluginId: "syllabus-g4-draws-reads-line-graph-trend",
  competencyId: drawsReadsLineGraphTrendCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "A line graph of temperature rises steadily from 9am to 3pm. What trend does this show?",
        options: ["Temperature is increasing", "Temperature is decreasing", "Temperature is constant"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Un graphique linéaire de température monte régulièrement de 9h à 15h. Quelle tendance cela montre-t-il ?",
        options: ["La température augmente", "La température diminue", "La température est constante"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "A line graph shows plant height rising fast then levelling off. What does the flat part mean?",
        options: ["Growth has slowed almost to a stop", "The plant shrank", "Growth sped up"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Un graphique linéaire montre la hauteur d'une plante augmentant vite puis se stabilisant. Que signifie la partie plate ?",
        options: ["La croissance a presque cessé", "La plante a rétréci", "La croissance a accéléré"],
        correctIndex: 0,
      },
    },
  ],
});

export const findsModeRangeDataSet = createNumericAnswerPlugin({
  pluginId: "syllabus-g4-finds-mode-range-data-set",
  competencyId: findsModeRangeDataSetCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "Data set: 4, 7, 4, 9, 4, 2. What is the mode?" },
      fr: { prompt: "Ensemble de données : 4, 7, 4, 9, 4, 2. Quel est le mode ?" },
      correctValue: 4,
    },
    {
      grade: 2,
      en: { prompt: "Data set: 12, 5, 19, 8, 15. What is the range?" },
      fr: { prompt: "Ensemble de données : 12, 5, 19, 8, 15. Quelle est l'étendue ?" },
      correctValue: 14,
    },
  ],
});

export const usesSymbolBoxForUnknown = createNumericAnswerPlugin({
  pluginId: "syllabus-g4-uses-symbol-box-for-unknown",
  competencyId: usesSymbolBoxForUnknownCompetency.id,
  bank: [
    {
      grade: 1,
      en: { prompt: "☐ + 17 = 42. What number goes in the box?" },
      fr: { prompt: "☐ + 17 = 42. Quel nombre va dans la case ?" },
      correctValue: 25,
    },
    {
      grade: 2,
      en: { prompt: "6 x ☐ = 54. What number goes in the box?" },
      fr: { prompt: "6 x ☐ = 54. Quel nombre va dans la case ?" },
      correctValue: 9,
    },
  ],
});

export const describesRelationshipBetweenColumns = createMultipleChoicePlugin({
  pluginId: "syllabus-g4-describes-relationship-between-columns",
  competencyId: describesRelationshipBetweenColumnsCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt: "A table shows: Input 1, 2, 3, 4 -> Output 3, 6, 9, 12. What is the rule?",
        options: ["Multiply by 3", "Add 3", "Multiply by 2"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Un tableau montre : Entrée 1, 2, 3, 4 -> Sortie 3, 6, 9, 12. Quelle est la règle ?",
        options: ["Multiplier par 3", "Ajouter 3", "Multiplier par 2"],
        correctIndex: 0,
      },
    },
    {
      grade: 2,
      en: {
        prompt: "A table shows: Input 2, 4, 6, 8 -> Output 5, 7, 9, 11. What is the rule?",
        options: ["Add 3", "Multiply by 2", "Add 5"],
        correctIndex: 0,
      },
      fr: {
        prompt: "Un tableau montre : Entrée 2, 4, 6, 8 -> Sortie 5, 7, 9, 11. Quelle est la règle ?",
        options: ["Ajouter 3", "Multiplier par 2", "Ajouter 5"],
        correctIndex: 0,
      },
    },
  ],
});

export const solvesMultiStepMixedOperationsUnits = createNumericAnswerPlugin({
  pluginId: "syllabus-g4-solves-multi-step-mixed-operations-units",
  competencyId: solvesMultiStepMixedOperationsUnitsCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        prompt:
          "A rope is 5 metres long. It is cut into pieces of 40 cm each. How many whole pieces can be cut?",
      },
      fr: {
        prompt:
          "Une corde mesure 5 mètres de long. Elle est coupée en morceaux de 40 cm chacun. Combien de morceaux entiers peut-on couper ?",
      },
      correctValue: 12,
    },
    {
      grade: 2,
      en: {
        prompt:
          "A recipe needs 250 g of flour per batch. How many whole batches can be made from a 2 kg bag?",
      },
      fr: {
        prompt:
          "Une recette nécessite 250 g de farine par lot. Combien de lots entiers peut-on faire avec un sac de 2 kg ?",
      },
      correctValue: 8,
    },
  ],
});

export const worksSystematicallyAllSolutions = createTrueFalsePlugin({
  pluginId: "syllabus-g4-works-systematically-all-solutions",
  competencyId: worksSystematicallyAllSolutionsCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        statement:
          "Listing pairs of numbers that add to 10 in order (0+10, 1+9, 2+8, ...) helps you find every possible pair without missing one.",
        isTrue: true,
      },
      fr: {
        statement:
          "Lister les paires de nombres qui font 10 dans l'ordre (0+10, 1+9, 2+8, ...) aide à trouver toutes les paires possibles sans en manquer une.",
        isTrue: true,
      },
    },
    {
      grade: 2,
      en: {
        statement:
          "If a problem asks for all the ways to make 15p with 5p and 10p coins, finding just one way is enough — there is never more than one solution.",
        isTrue: false,
      },
      fr: {
        statement:
          "Si un problème demande toutes les façons de faire 15p avec des pièces de 5p et 10p, trouver une seule façon suffit — il n'y a jamais plus d'une solution.",
        isTrue: false,
      },
    },
  ],
});

export const explainsMethodAloud = createTrueFalsePlugin({
  pluginId: "syllabus-g4-explains-method-aloud",
  competencyId: explainsMethodAloudCompetency.id,
  bank: [
    {
      grade: 1,
      en: {
        statement:
          "A good explanation of your method says the steps in order, so someone else could follow along.",
        isTrue: true,
      },
      fr: {
        statement:
          "Une bonne explication de sa méthode donne les étapes dans l'ordre, afin qu'une autre personne puisse suivre.",
        isTrue: true,
      },
    },
    {
      grade: 2,
      en: {
        statement:
          "Saying just the final answer, with no steps, is enough to explain your method to someone else.",
        isTrue: false,
      },
      fr: {
        statement:
          "Dire seulement la réponse finale, sans étapes, suffit pour expliquer sa méthode à quelqu'un d'autre.",
        isTrue: false,
      },
    },
  ],
});
