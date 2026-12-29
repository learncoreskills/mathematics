import { defineActivity, type ActivityQuestion, type Rng, type Translate } from "@learncoreskills/activity-kit";
import type { GenericScene as Scene } from "@learncoreskills/plugin-engine";

import type { WorldGameKind } from "../scenes/world/types.js";
import { clean, type Ask, type Level, type Opt, type Rule } from "./common.js";
import { judgeDub } from "./dub.js";
import { judgeGift } from "./gift.js";
import { judgeStamp } from "./stamp.js";
import { feedbackUi, parseNumber, type HintHook, type WrongReasonHook } from "./feedback.js";
import { LANDS, skinFor, type Land, type WorldId } from "./skins.js";
import { UI_KEYS, WORLD_STRINGS_EN, WORLD_STRINGS_FR } from "./strings.js";
import { localizeText, type Lang } from "./text.js";

type Definition = Parameters<typeof defineActivity>[0];

/** An `activity.json` as imported: the activity manifest, except that a JSON import widens `format` to string. */
export type WorldManifestInput = Omit<Definition["manifest"], "format"> & { format: string };

export { parseNumber };

/** Judges an answer by the question's rule (typed numbers by value, trays by total and size), else by plain match. */
export function answerMatches(question: ActivityQuestion, answer: unknown): boolean {
  if (typeof answer !== "string") return false;
  const rule = question["rule"] as Rule | undefined;
  if (rule === undefined || rule.kind === "all") return answer === question.correctId;
  if (rule.kind === "anyOf") return rule.ids.includes(answer);
  if (rule.kind === "own") return judgeGift(rule, answer) === "ok";
  if (rule.kind === "newShape") return judgeStamp(rule, answer) === "ok";
  if (rule.kind === "twin") return judgeDub(rule, answer) === "ok";
  if (rule.kind === "num") {
    const given = parseNumber(answer);
    const right = parseNumber(question.correctId ?? "");
    return given !== undefined && right !== undefined && Math.abs(given - right) < 1e-9;
  }
  if (rule.kind === "between") {
    const given = parseNumber(answer);
    return given !== undefined && given > rule.lo && given < rule.hi;
  }
  const parts = answer.split(",").map(Number);
  if (parts.some((p) => !Number.isFinite(p)) || answer === "") return false;
  const total = clean(parts.reduce((a, b) => a + b, 0));
  return total === rule.target && (rule.fewest === undefined || parts.length === rule.fewest);
}

/** What a check says: right or wrong, and for a wrong answer the misconception it matches (093). */
export interface Outcome {
  correct: boolean;
  misconception?: string;
}

/** `answerMatches` plus the misconception tag of a wrong answer (typed numbers match tags by value). */
export function checkOutcome(question: ActivityQuestion, answer: unknown): Outcome {
  if (answerMatches(question, answer)) return { correct: true };
  const tags = question["misconception"] as Record<string, string> | undefined;
  if (tags === undefined || typeof answer !== "string") return { correct: false };
  // Look the answer up first: a game may tag every wrong arrangement (hundreds), so avoid parsing each id.
  if (Object.hasOwn(tags, answer)) return { correct: false, misconception: tags[answer]! };
  const given = parseNumber(answer);
  for (const [id, tag] of Object.entries(tags)) {
    const asNumber = parseNumber(id);
    if (id === answer || (given !== undefined && asNumber !== undefined && Math.abs(given - asNumber) < 1e-9)) return { correct: false, misconception: tag };
  }
  return { correct: false };
}

export function resolveVars(vars: Record<string, string | number>, t: Translate): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(vars)) {
    if (k.startsWith("$")) out[k.slice(1)] = t(String(v));
    else out[k] = v;
  }
  return out;
}

/** Translates tokens and number formats in every string of a value (payload, labels). */
export function localizeDeep<T>(value: T, local: (s: string) => string): T {
  if (typeof value === "string") return local(value) as T;
  if (Array.isArray(value)) return value.map((v) => localizeDeep(v, local)) as T;
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, k === "id" ? v : localizeDeep(v, local)])) as T;
  }
  return value;
}

/** The land a continent's grade maps to, for difficulty: K = 0 ... G6 = 6. */
export const landLevel = (land: Land): number => LANDS.indexOf(land);

/**
 * Makes the `defineWorldGame` of one world from that world's own rules (`numeria.ts`, `operon.ts`...). This file
 * knows no world, so a change to one world's rules never touches the games of another (spec 096, W5).
 *
 * One world country is a mini-game (chosen by `spec`) in the colours of its world and continent. Every question is
 * rolled fresh from the seeded rng, so no two sessions play the same numbers.
 */
export const worldGameDefiner = <Spec extends { world: WorldId }>(roll: (spec: Spec, rng: Rng, level: Level) => Ask) => (args: {
  manifest: WorldManifestInput;
  label: { en: string; fr: string };
  land: Land;
  spec: Spec;
  /** Optional: the game's own strings (hints, reasons), merged over the world strings. en and fr ship together. */
  strings?: { en: Record<string, string>; fr: Record<string, string> };
  /** Optional: the translation key of the hint after `attempts` wrong tries (1 = first); undefined for none. Pure. */
  hint?: HintHook;
  /** Optional: the translation key of why `answer` is wrong. Default: `reason.<misconception tag>` when the game has that string. */
  wrongReason?: WrongReasonHook;
}) => {
  // JSON imports widen `format` to string; discovery's validateManifest checks the value.
  const manifest = args.manifest as Definition["manifest"];
  const lv = landLevel(args.land);
  return defineActivity({
    manifest,
    strings: {
      en: { label: args.label.en, ...WORLD_STRINGS_EN, ...args.strings?.en },
      fr: { label: args.label.fr, ...WORLD_STRINGS_FR, ...args.strings?.fr },
    },
    generate(tier, rng) {
      const ask = roll(args.spec, rng, { lv, tier });
      return {
        game: ask.game,
        payload: ask.payload,
        correctId: ask.correctId,
        optionIds: ask.options.map((o) => o.id),
        opts: ask.options,
        promptKey: ask.prompt,
        vars: ask.vars,
        ...(ask.rule && { rule: ask.rule }),
        ...(ask.misconception !== undefined && { misconception: ask.misconception }),
        ...(ask.title !== undefined && { title: ask.title }),
      };
    },
    check: answerMatches,
    present(question, t) {
      const lang = t("lang") as Lang;
      const local = (s: string): string => localizeText(s, lang, t);
      const opts = question["opts"] as Opt[];
      const byId = new Map(opts.map((o) => [o.id, o]));
      const game = question["game"] as WorldGameKind;
      const payload = localizeDeep({ ...(question["payload"] as Record<string, unknown>) }, local);
      const titleKey = (question["title"] as string | undefined) ?? `${args.spec.world}.${game}`;
      const ui: Record<string, string> = { title: t(`ui.title.${titleKey}`) };
      for (const k of UI_KEYS) ui[k.slice(3)] = t(k);
      const skin = skinFor(args.spec.world, args.land, manifest.id, t(`place.${args.spec.world}.${args.land}`));
      const vars = localizeDeep(resolveVars(question["vars"] as Record<string, string | number>, t), local);
      Object.assign(ui, feedbackUi(question, t, local, vars, args));
      const prompt = local(t(`q.${question["promptKey"] as string}`, vars));
      return {
        prompt,
        options: question.optionIds!.map((id) => ({ id, label: local(byId.get(id)?.label ?? id) })),
        scene: { type: "world-game", game, skin, ui, ...payload, ariaLabel: prompt } as unknown as Scene,
      };
    },
  });
};
