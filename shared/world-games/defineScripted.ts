import { defineActivity, type Rng } from "@learncoreskills/activity-kit";
import type { GenericScene as Scene } from "@learncoreskills/plugin-engine";

import type { WorldGameKind, WorldSkin } from "../scenes/world/types.js";
import type { Opt, Rule } from "./common.js";
import { answerMatches, localizeDeep, resolveVars } from "./defineGame.js";
import { skinFor, type Land, type WorldId } from "./skins.js";
import { UI_KEYS, WORLD_STRINGS_EN, WORLD_STRINGS_FR } from "./strings.js";
import { localizeText, type Lang } from "./text.js";

type Definition = Parameters<typeof defineActivity>[0];

/**
 * One question of a scripted game. Like a world-game `Ask`, but the activity writes its own words: `prompt`,
 * `heading`, `right` and `wrong` are keys in the activity's own strings (EN and FR), and `vars` fill them.
 * The picture is either a world-game (`game` + `payload`) or a ready-made scene (`scene`, e.g. a number chart).
 */
export interface ScriptedAsk {
  game?: WorldGameKind;
  payload?: Record<string, unknown>;
  /** A ready-made scene drawn instead of a world game (its own answering controls). */
  scene?: Record<string, unknown>;
  correctId: string;
  options: Opt[];
  prompt: string;
  vars: Record<string, string | number>;
  rule?: Rule;
  /** Key of the game's banner title, in the activity's strings. */
  heading?: string;
  /** Keys of the text shown after a right / wrong answer; `cue` fills their variables. */
  right?: string;
  wrong?: string;
  cue?: Record<string, string | number>;
  misconception?: Record<string, string>;
}

/**
 * A world-game activity whose questions are rolled by the activity itself (093): same look, scenes and answer
 * checks as `defineWorldGame`, but every word comes from the activity's own strings files.
 * `look` overrides how the country is dressed (balloons, a train ...).
 */
export function defineScriptedGame(args: {
  manifest: unknown;
  strings: { en: Record<string, string>; fr: Record<string, string> };
  world: WorldId;
  land: Land;
  look?: Partial<Pick<WorldSkin, "style" | "vehicle">>;
  roll(tier: number, rng: Rng): ScriptedAsk;
}) {
  const manifest = args.manifest as Definition["manifest"];
  return defineActivity({
    manifest,
    strings: {
      en: { ...WORLD_STRINGS_EN, ...args.strings.en },
      fr: { ...WORLD_STRINGS_FR, ...args.strings.fr },
    },
    generate(tier, rng) {
      const ask = args.roll(tier, rng);
      return {
        ...(ask.game !== undefined && { game: ask.game }),
        payload: ask.payload ?? ask.scene ?? {},
        ...(ask.scene !== undefined && { scene: ask.scene as unknown as Scene }),
        correctId: ask.correctId,
        optionIds: ask.options.map((o) => o.id),
        opts: ask.options,
        promptKey: ask.prompt,
        vars: ask.vars,
        ...(ask.rule && { rule: ask.rule }),
        ...(ask.heading !== undefined && { heading: ask.heading }),
        ...(ask.right !== undefined && { right: ask.right }),
        ...(ask.wrong !== undefined && { wrong: ask.wrong }),
        ...(ask.cue && { cue: ask.cue }),
        ...(ask.misconception && { misconception: ask.misconception }),
      };
    },
    check: answerMatches,
    present(question, t) {
      const lang = t("lang") as Lang;
      const local = (s: string): string => localizeText(s, lang, t);
      const words = (key: string, vars: Record<string, string | number>): string => local(t(key, localizeDeep(resolveVars(vars, t), local)));
      const opts = question["opts"] as Opt[];
      const byId = new Map(opts.map((o) => [o.id, o]));
      const prompt = words(question["promptKey"] as string, question["vars"] as Record<string, string | number>);
      const options = question.optionIds!.map((id) => ({ id, label: local(byId.get(id)?.label ?? id) }));
      if (question.scene !== undefined) return { prompt, options, scene: { ...(question.scene as object), ariaLabel: prompt } as unknown as Scene };
      const game = question["game"] as WorldGameKind;
      const payload = localizeDeep({ ...(question["payload"] as Record<string, unknown>) }, local);
      const heading = question["heading"] as string | undefined;
      const ui: Record<string, string> = { title: heading !== undefined ? t(heading) : t(`ui.title.${args.world}.${game}`) };
      for (const k of UI_KEYS) ui[k.slice(3)] = t(k);
      const cue = (question["cue"] as Record<string, string | number> | undefined) ?? (question["vars"] as Record<string, string | number>);
      const right = question["right"] as string | undefined;
      const wrong = question["wrong"] as string | undefined;
      if (right !== undefined) ui["right"] = words(right, cue);
      if (wrong !== undefined) ui["wrong"] = words(wrong, cue);
      const skin = { ...skinFor(args.world, args.land, manifest.id, t(`place.${args.world}.${args.land}`)), ...args.look };
      return { prompt, options, scene: { type: "world-game", game, skin, ui, ...payload, ariaLabel: prompt } as unknown as Scene };
    },
  });
}
