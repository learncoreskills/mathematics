/// <reference types="vite/client" />
import "../shared/registerScenes.js";
import type { SubjectEntry } from "@learncoreskills/subject-contract";

import { cardsOf } from "./cards.js";
import { allCompetencies } from "./curriculum.js";
import { discoveredActivities } from "./discover.js";
import { assertValidActivitySet } from "./resolve.js";
import { createSubject, type MathSubjectModule } from "./subject.js";

export * from "./curriculum.js";
export * from "./exerciseTypes.js";
export { GAMES_BASE_URL } from "./resolve.js";
export { catalogueSyllabus } from "./catalogue.js";
export * from "./skillsReference.js";
export * from "./skillsTitles.js";
export * from "./syllabus/index.js";
export type { MathSubjectModule } from "./subject.js";

/**
 * The whole subject in one module, every activity included: for tests, for an app that does not know
 * `SubjectModule.prepare`, and as the package the app is type-checked against. The site loads `core.ts`.
 */
const strings = {
  en: import.meta.glob("../islands/*/activities/*/strings.en.json", { eager: true, import: "default" }),
  fr: import.meta.glob("../islands/*/activities/*/strings.fr.json", { eager: true, import: "default" }),
};
const subject = createSubject(cardsOf(discoveredActivities, strings));
assertValidActivitySet(subject.plugins, allCompetencies);

const mathSubjectEntry: SubjectEntry = (): MathSubjectModule => subject;

export default mathSubjectEntry;
