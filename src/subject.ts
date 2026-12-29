import type { SubjectModule } from "@learncoreskills/subject-contract";

import sea from "../sea.json" with { type: "json" };
import type { ActivityCard } from "./cards.js";
import { catalogueData, catalogueSyllabus } from "./catalogue.js";
import { allCompetencies, getMathematicsAreaForCompetency, mathematicsAreas } from "./curriculum.js";
import { catalogueOrder, overridesByActivity, resolveExercises, resolvePlugins } from "./resolve.js";
import { skillReferenceIds, skillsReference } from "./skillsReference.js";
import { skillsTitles } from "./skillsTitles.js";
import { ALIAS_MAP, type Syllabus } from "./syllabus/index.js";

/** What mathematics gives the app: the common contract, plus the area names of the parent's radar. */
export interface MathSubjectModule extends SubjectModule {
  mathematicsAreas: typeof mathematicsAreas;
  getMathematicsAreaForCompetency: typeof getMathematicsAreaForCompetency;
  /** The detailed K–G6 syllabus, derived from the catalogue. */
  syllabus: Syllabus;
}

/**
 * The subject from its activity cards, whether their code is already here (`index.ts`) or loaded per island
 * (`core.ts`). `prepareIds` takes activity ids; the app speaks in exercise keys.
 */
export function createSubject(cards: ActivityCard[], prepareIds?: (ids: readonly string[]) => Promise<void> | undefined): MathSubjectModule {
  const order = catalogueOrder(catalogueData);
  const exercises = resolveExercises(cards, allCompetencies, overridesByActivity(catalogueData), order);
  const idOf = new Map(exercises.map((e) => [e.key, e.pluginId]));
  return {
    subjectId: "math",
    name: { en: "Mathematics", fr: "Mathématiques" },
    sea,
    competencies: allCompetencies,
    plugins: resolvePlugins(cards, order),
    exercises,
    ...(prepareIds && { prepare: (keys: readonly string[]) => prepareIds(keys.flatMap((key) => idOf.get(key) ?? [])) }),
    mathematicsAreas,
    getMathematicsAreaForCompetency,
    skillsReference,
    skillReferenceIds,
    skillsTitles,
    syllabus: catalogueSyllabus,
    aliasMap: ALIAS_MAP,
    // Everything is ready once this module is evaluated, so there is nothing to do, however often it is called.
    register: () => undefined,
  };
}
