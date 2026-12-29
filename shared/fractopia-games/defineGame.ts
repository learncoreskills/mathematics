import { defineActivity, type ActivityQuestion, type Translate } from "@learncoreskills/activity-kit";
import type { GenericScene as Scene } from "@learncoreskills/plugin-engine";

import type { FractionGameScene } from "../scenes/fractopia/games/types.js";
import { feedbackUi, type HintHook } from "../world-games/feedback.js";
import { roll, type GameSpec, type Opt } from "./families.js";
import { isSimplest, parse, equal } from "./rational.js";
import { LANDS, skinFor, type Land } from "./skins.js";
import { GAME_STRINGS_EN, GAME_STRINGS_FR } from "./strings.js";

type Definition = Parameters<typeof defineActivity>[0];

const UI_KEYS = Object.keys(GAME_STRINGS_EN).filter((k) => k.startsWith("ui.") && !k.startsWith("ui.title."));

function resolveVars(vars: Record<string, string | number>, t: Translate): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(vars)) {
    if (k.startsWith("$")) out[k.slice(1)] = t(String(v));
    else out[k] = v;
  }
  return out;
}

/** Typed-in (oven) answers count by value; a "lowest terms" question also needs the answer reduced. */
function rationalMatches(question: ActivityQuestion, answer: unknown): boolean {
  const rule = question["rational"] as { simplest: boolean } | undefined;
  if (typeof answer !== "string") return false;
  if (rule === undefined) return answer === question.correctId;
  const given = parse(answer);
  const right = parse(question.correctId ?? "");
  if (given === undefined || right === undefined || !equal(given, right)) return false;
  return !rule.simplest || isSimplest(answer);
}

/**
 * One Fractopia country: a mini-game (chosen by `spec`) in the colours of its continent. Every
 * question is rolled fresh from the seeded rng, so no two sessions play the same numbers.
 */
export function defineFractopiaGame(args: {
  manifest: unknown;
  label: { en: string; fr: string };
  land: Land;
  spec: GameSpec;
  /** Optional: the game's own strings (its `ui.*` words, hints, reasons). */
  strings?: { en: Record<string, string>; fr: Record<string, string> };
  /** Optional: the translation key of the hint after `attempts` wrong tries. */
  hint?: HintHook;
  /** Optional: no two questions of a session may share this key. */
  unique?: Definition["unique"];
}) {
  const manifest = args.manifest as Definition["manifest"];
  const lv = LANDS.indexOf(args.land);
  const ownUiKeys = Object.keys(args.strings?.en ?? {}).filter((k) => k.startsWith("ui.") && !k.startsWith("ui.title."));
  return defineActivity({
    manifest,
    strings: {
      en: { label: args.label.en, ...GAME_STRINGS_EN, ...args.strings?.en },
      fr: { label: args.label.fr, ...GAME_STRINGS_FR, ...args.strings?.fr },
    },
    generate(tier, rng) {
      const ask = roll(args.spec, rng, tier, lv);
      return {
        game: ask.game,
        payload: ask.payload,
        correctId: ask.correctId,
        optionIds: ask.options.map((o) => o.id),
        opts: ask.options,
        promptKey: ask.prompt,
        vars: ask.vars,
        ...(ask.rational && { rational: ask.rational }),
        ...(ask.misconception && { misconception: ask.misconception }),
      };
    },
    check: rationalMatches,
    ...(args.unique !== undefined && { unique: args.unique }),
    present(question, t) {
      const opts = question["opts"] as Opt[];
      const label = (o: Opt): string => (o.key !== undefined ? t(o.key) : (o.label ?? o.id));
      const byId = new Map(opts.map((o) => [o.id, o]));
      const game = question["game"] as FractionGameScene["game"];
      const payload = { ...(question["payload"] as Record<string, unknown>) };
      if (Array.isArray(payload["options"])) {
        payload["options"] = (payload["options"] as { id: string }[]).map((o) => ({ id: o.id, label: label(byId.get(o.id) ?? { id: o.id }) }));
      }
      const ui: Record<string, string> = { title: t(`ui.title.${game}`) };
      for (const k of [...UI_KEYS, ...ownUiKeys]) ui[k.slice(3)] = t(k);
      Object.assign(ui, feedbackUi(question, t, (s) => s, {}, args.hint ? { hint: args.hint } : {}));
      const skin = skinFor(args.land, manifest.id, t(`place.${args.land}`));
      const prompt = t(`q.${question["promptKey"] as string}`, resolveVars(question["vars"] as Record<string, string | number>, t));
      return {
        prompt,
        options: question.optionIds!.map((id) => ({ id, label: label(byId.get(id)!) })),
        scene: { type: "fraction-game", game, skin, ui, ...payload, ariaLabel: prompt } as unknown as Scene,
      };
    },
  });
}
