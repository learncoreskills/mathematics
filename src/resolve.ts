/**
 * The subject's plugins and exercises (spec 072, US3) from its activity cards: no registry, the folders are the single
 * source. Nothing here runs an activity's code before it is asked for a question. Catalogue entry `overrides` reach
 * `createSession`.
 */
import type { Competency } from "@learncoreskills/competency-model";
import type { Activity } from "@learncoreskills/activity-kit";
import { validatePluginRegistry, type Plugin } from "@learncoreskills/plugin-engine";
import type { SessionOptions } from "@learncoreskills/subject-contract";

import type { ActivityCard } from "./cards.js";
import type { CatalogueData } from "./catalogue.js";
import type { ExerciseDefinition, Grade, NormalizedSession } from "./exerciseTypes.js";
import { ACTIVITY_IDS } from "./syllabus/activityIds.js";

type Lang = "en" | "fr";
type Presenter = (q: unknown, lang?: Lang) => { presentation: unknown; correctAnswer: number | string };

/** Where the build puts the standalone games, relative to the site root. */
export const GAMES_BASE_URL = "/subjects/mathematics/games";

const isGameCard = (card: ActivityCard): boolean => card.manifest.format === "game";

/** Per-activity session overrides: the first catalogue entry for the activity that declares any. */
export function overridesByActivity(data: CatalogueData): Map<string, SessionOptions> {
  const out = new Map<string, SessionOptions>();
  for (const file of data.levels) {
    for (const skill of file.skills) {
      for (const entry of skill.activities) {
        if (entry.overrides && !out.has(entry.activity)) out.set(entry.activity, { ...entry.overrides });
      }
    }
  }
  return out;
}

/** Activity ids in catalogue order (level, skill, entry), each once. */
export function catalogueOrder(data: CatalogueData): string[] {
  const seen = new Set<string>();
  for (const file of data.levels) {
    for (const skill of file.skills) {
      for (const entry of [...skill.activities].sort((a, b) => a.order - b.order)) seen.add(entry.activity);
    }
  }
  return [...seen];
}

/** Orders items by `order` (ids missing from it go last, in their own order). */
function inOrder<T>(items: T[], idOf: (item: T) => string, order: string[]): T[] {
  const rank = new Map(order.map((id, i) => [id, i]));
  return items
    .map((item, i) => ({ item, i, r: rank.get(idOf(item)) ?? Number.MAX_SAFE_INTEGER }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.item);
}

/** Throws, naming every problem, when the activities do not form a valid plugin set for these competencies. */
export function assertValidActivitySet(plugins: Plugin[], competencies: Competency[]): void {
  const result = validatePluginRegistry(plugins, competencies);
  if (!result.valid) throw new Error(`Invalid activity set: ${JSON.stringify(result.errors)}`);
}

/** One plugin per activity that asks questions, in catalogue order. */
export function resolvePlugins(cards: ActivityCard[], order: string[] = []): Plugin[] {
  return inOrder(cards.filter((card) => !isGameCard(card)), (card) => card.manifest.id, order).map((card) => {
    const code = card.code as unknown as () => Plugin;
    return {
      id: card.manifest.id,
      competencyIds: card.manifest.competencyIds,
      generateQuestion: (grade, seed) => code().generateQuestion(grade, seed),
      validateAnswer: (question, answer) => code().validateAnswer(question, answer),
      toPresentation: (question, lang) => code().toPresentation!(question, lang),
    };
  });
}

function normalize(activity: Activity, session: { grade: number | "P"; questions: unknown[] }): NormalizedSession {
  const present = activity.toPresentation as unknown as Presenter;
  return {
    grade: session.grade as Grade,
    questions: session.questions.map((q) => {
      const en = present(q, "en");
      const fr = present(q, "fr");
      const base = q as { id: string; grade: Grade };
      return {
        raw: q,
        id: base.id,
        grade: base.grade,
        presentation: en.presentation as never,
        presentationFr: fr.presentation as never,
        correctAnswer: en.correctAnswer,
      };
    }),
  };
}

/** A standalone game: the app runs its page, so it is never asked for a question. */
function gameParts({ manifest, en, fr }: ActivityCard): Pick<ExerciseDefinition, "game" | "createSession" | "createMasterySignal"> {
  const refuse = (what: string) => () => {
    throw new Error(`${what}(${manifest.id}): a standalone game runs through the framework's game session, not a question session`);
  };
  return {
    game: {
      src: `${GAMES_BASE_URL}/${manifest.id}/game.html`,
      tier: Math.max(...manifest.tiers.filter((t) => typeof t === "number")),
      questionCount: manifest.defaults?.questionCount ?? 20,
      ...(manifest.estimatedMinutes !== undefined && { estimatedMinutes: manifest.estimatedMinutes }),
      labels: { en: en.label, fr: fr.label },
    },
    createSession: refuse("createSession"),
    createMasterySignal: refuse("createMasterySignal"),
  };
}

function questionParts({ manifest, code }: ActivityCard, competency: Competency, overrides: SessionOptions | undefined): Pick<ExerciseDefinition, "createSession" | "createMasterySignal"> {
  return {
    createSession: (grade, seed) => {
      // The app passes its own grade tab: "P" for preschool competencies means tier 1, and any grade an
      // activity does not offer (e.g. grade 6 for an activity with tiers 1-2, or the grade 6 place-value
      // activities with levels 1-5) clamps into its highest offered tier at or below that grade.
      const numeric = manifest.tiers.filter((t): t is number => typeof t === "number");
      let tier: number | "P" = grade;
      if (grade === "P" && !manifest.tiers.includes("P") && competency.targetGrade === "P") tier = 1;
      else if (typeof grade === "number" && numeric.length > 0 && !numeric.includes(grade)) {
        tier = Math.min(Math.max(...numeric), Math.max(1, grade));
      }
      const activity = code();
      return normalize(activity, activity.createSession(tier, seed, overrides));
    },
    createMasterySignal: (raw, correct, timeMs, timestamp, submitted, endReason) =>
      code().createMasterySignal(raw as never, correct, timeMs, timestamp, submitted, endReason),
  };
}

function exerciseFor(card: ActivityCard, competencies: Map<string, Competency>, overrides: Map<string, SessionOptions>): ExerciseDefinition | undefined {
  const { manifest, en, fr } = card;
  const own = manifest.competencyIds.flatMap((id) => competencies.get(id) ?? []);
  const competency = own[0];
  if (competency === undefined) return undefined;
  return {
    key: manifest.key ?? ACTIVITY_IDS[manifest.id] ?? manifest.id,
    label: en.label,
    labels: { en: en.label, fr: fr.label },
    ...(en.description !== undefined && fr.description !== undefined && { description: { en: en.description, fr: fr.description } }),
    icon: manifest.icon,
    pluginId: manifest.id,
    competency,
    competencies: own,
    ...(manifest.competencyLabels ? { competencyLabels: manifest.competencyLabels } : {}),
    ...(manifest.weight !== undefined ? { weight: manifest.weight } : {}),
    ...(isGameCard(card) ? gameParts(card) : questionParts(card, competency, overrides.get(manifest.id))),
  };
}

/** One exercise per activity whose competency is known, in catalogue order; unlisted ones come last. */
export function resolveExercises(cards: ActivityCard[], competencies: Competency[], overrides: Map<string, SessionOptions>, order: string[] = []): ExerciseDefinition[] {
  const byId = new Map(competencies.map((c) => [c.id, c]));
  return inOrder(cards, (card) => card.manifest.id, order).flatMap((card) => exerciseFor(card, byId, overrides) ?? []);
}
