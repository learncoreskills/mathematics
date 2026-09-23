import type { SubjectEntry, SubjectModule } from "@learncoreskills/subject-contract";

import { allCompetencies, mathematicsAreas, getMathematicsAreaForCompetency } from "./curriculum.js";
import { mathExercises } from "./exerciseDefinitions.js";
import { mathPluginRegistry } from "./pluginRegistry.js";
import { skillsReference } from "./skillsReference.js";

export * from "./curriculum.js";
export * from "./exerciseDefinitions.js";
export { mathPluginRegistry } from "./pluginRegistry.js";
export * from "./skillsReference.js";

let registered = false;

/**
 * The subject's SubjectModule, extended with the mathematics-specific display data
 * (exerciseDefinitions, mathematicsAreas) the framework's own UI reads once this subject is
 * loaded. Structurally satisfies SubjectModule (contracts/subject-contract.md §2) via the extra
 * fields' optionality being irrelevant to that interface — TypeScript structural typing allows a
 * wider object to satisfy the narrower SubjectModule shape the framework's loader declares.
 */
export interface MathSubjectModule extends SubjectModule {
  exercises: typeof mathExercises;
  mathematicsAreas: typeof mathematicsAreas;
  getMathematicsAreaForCompetency: typeof getMathematicsAreaForCompetency;
  /** Grade-tiered (P/G1-G5) English+French skills-reference text, ported verbatim from `app`'s
   *  former `skillsFrameworkSkills.ts`/`.fr.ts` "mathematics" entries (030-math-skills-reference-
   *  migration) — `app` reads this live instead of hardcoding the mathematics domain's text. */
  skillsReference: typeof skillsReference;
}

/**
 * register() aggregates this subject's plugins into its own registry (mathPluginRegistry,
 * createRegistry/validatePluginRegistry reused unchanged — Constitution Principle V) and is
 * idempotent: calling it more than once (the framework may retry after a transient failure,
 * contracts/subject-contract.md §2) performs no duplicate/erroring work.
 */
function register(): void {
  if (registered) return;
  // mathPluginRegistry construction already validates the plugin/competency set at module-load
  // time (throws if invalid) — register() just marks that this subject is ready; no further
  // side effect is needed to make it idempotent-safe.
  registered = true;
}

const mathSubjectEntry: SubjectEntry = (): MathSubjectModule => ({
  subjectId: "math",
  competencies: allCompetencies,
  plugins: mathPluginRegistry.all(),
  exercises: mathExercises,
  mathematicsAreas,
  getMathematicsAreaForCompetency,
  skillsReference,
  register,
});

export default mathSubjectEntry;
