import type { HeadlessItem, HeadlessSkill, HeadlessSlice } from "./world-games/headless.js";
import { LANDS, type Land } from "./world-games/skins.js";

// 093: simulator slices built from the real activities, for every catalogue topic at every level. A skill of the
// slice is a catalogue skill; its items come from that skill's built activities. Structural types only, so this
// file stays inside the subject; `scripts/sim/simulate.mjs` loads the activity modules and hands them in.

export interface CatalogueSkill {
  id: string;
  topic: string;
  prerequisites?: string[];
  activities: { activity: string; order?: number; status?: string }[];
}

/** The part of an activity module the simulator plays. */
export interface PlayableActivity {
  manifest: { tiers?: readonly unknown[] };
  generateQuestion(tier: never, seed: number): object;
}

/** The difficulty scale of the simulated child: 1 easy, 2 average, 3 hard. */
const SIM_TIERS = 3;

/** The built activities of one topic's skills, in catalogue order; what the caller has to load. */
export function sliceActivities(skills: CatalogueSkill[], topic: string): string[] {
  return [...new Set(skills.filter((s) => s.topic === topic.toUpperCase()).flatMap(builtIds))];
}

function builtIds(skill: CatalogueSkill): string[] {
  return skill.activities
    .filter((a) => a.status === "built")
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((a) => a.activity);
}

/** An activity with more tiers than the simulator spreads them: easiest, middle, hardest. */
function manifestTier(tiers: readonly unknown[], simTier: number): unknown {
  const at = tiers.length <= SIM_TIERS ? Math.min(simTier, tiers.length) - 1 : Math.round(((simTier - 1) * (tiers.length - 1)) / (SIM_TIERS - 1));
  return tiers[at] ?? simTier;
}

interface Question {
  correctId?: string;
  optionIds?: string[];
  rule?: { kind: string };
  game?: string;
  promptKey?: string;
  vars?: unknown;
  payload?: { d?: number };
}

function itemFrom(skillId: string, activityId: string, activity: PlayableActivity, tier: number, seed: number): HeadlessItem {
  const q = activity.generateQuestion(manifestTier(activity.manifest.tiers ?? [], tier) as never, seed) as Question;
  const correctId = q.correctId ?? "";
  const options = new Set(q.optionIds ?? []);
  // A typed or built answer is judged by its rule, so the right one need not be among the listed choices.
  if (q.rule !== undefined && q.rule.kind !== "all" && correctId !== "") options.add(correctId);
  // Pizza Chef is built by shading slices: with halves it lists only the right count, but both can be shaded.
  if (q.game === "pizza-chef" && options.size < 2 && q.payload?.d !== undefined) options.add(String(q.payload.d));
  return {
    id: `${skillId}-${tier}-${seed}`,
    skillId,
    tier,
    options: [...options],
    correctId,
    key: `${activityId}|${q.promptKey}|${JSON.stringify([q.vars, q.payload])}|${correctId}`,
  };
}

/** `dat:G2` -> the simulator slice of that topic's skills, playing the activities the caller loaded. */
export function catalogueSlice(topic: string, level: string, catalogue: CatalogueSkill[], activities: ReadonlyMap<string, PlayableActivity>): HeadlessSlice {
  if (!LANDS.includes(level as Land)) throw new Error(`unknown grade "${level}"; known: ${LANDS.join(", ")}`);
  const skills = catalogue.filter((s) => s.topic === topic.toUpperCase() && builtIds(s).length > 0);
  if (skills.length === 0) throw new Error(`unknown slice world "${topic}": no built activity at ${level}`);
  const inSlice = new Set(skills.map((s) => s.id));
  return {
    id: `${topic}:${level}`,
    competencyId: topic,
    grade: Math.max(1, LANDS.indexOf(level as Land)),
    skills: skills.map((skill): HeadlessSkill => {
      const pool = builtIds(skill).map((id) => {
        const activity = activities.get(id);
        if (activity === undefined) throw new Error(`skill ${skill.id}: activity "${id}" was not loaded`);
        return { id, activity };
      });
      return {
        id: skill.id,
        // A prerequisite from another topic or grade is taken as already known.
        prereqs: (skill.prerequisites ?? []).filter((p) => inSlice.has(p)),
        tiers: Math.min(SIM_TIERS, Math.max(1, ...pool.map((a) => a.activity.manifest.tiers?.length ?? 1))),
        generate(tier, seed) {
          const { id, activity } = pool[(seed >>> 0) % pool.length]!;
          return itemFrom(skill.id, id, activity, tier, seed);
        },
      };
    }),
  };
}
