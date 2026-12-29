import type { ActivityQuestion, Translate } from "@learncoreskills/activity-kit";

// F-2026-12-17-0101: optional, per-game hints and wrong-answer reasons. Pure functions of the question, the
// answer and the attempt count, so a seed always shows the same words. A game with neither hook emits nothing.

/** `3`, `-3`, `−3`, `3.50`, `3,5` as a number; undefined for anything else. */
export function parseNumber(text: string): number | undefined {
  const clean_ = text.trim().replace("−", "-").replace(",", ".");
  return /^-?\d+(\.\d+)?$/.test(clean_) ? Number(clean_) : undefined;
}

/** Returns the translation key of the hint to show after `attempts` wrong tries (1 = first), or undefined. */
export type HintHook = (question: ActivityQuestion, attempts: number, t: Translate) => string | undefined;
/** Returns the translation key of the reason a given wrong `answer` is wrong, or undefined for the default. */
export type WrongReasonHook = (question: ActivityQuestion, answer: string, t: Translate) => string | undefined;

/** The hint ladder has this many rungs: `hint.1` after the first wrong try, up to `hint.3`. */
export const HINT_STEPS = 3;

/** Translates `key`; undefined when there is no key or the game has no such string (a missing hint is not an error). */
function say(key: string | undefined, t: Translate, local: (s: string) => string, vars: Record<string, string | number>): string | undefined {
  if (key === undefined) return undefined;
  try {
    return local(t(key, vars));
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("missing ")) return undefined;
    throw error;
  }
}

/** The hint for the given try; none before the first wrong answer (attempts < 1). */
export function hintText(
  hint: HintHook | undefined,
  question: ActivityQuestion,
  attempts: number,
  t: Translate,
  local: (s: string) => string = (s) => s,
  vars: Record<string, string | number> = {},
): string | undefined {
  if (hint === undefined || attempts < 1) return undefined;
  return say(hint(question, attempts, t), t, local, vars);
}

/**
 * The ui entries a game's hooks add to the scene, already translated: `hint.1`..`hint.3`, `reason.<tag>` for each
 * misconception tag whose reason resolves, and `reasonFor` (JSON of wrong answer id -> reason text, for answers
 * the shell must match by value). Empty when the game has no hook and no `reason.<tag>` string.
 */
export function feedbackUi(
  question: ActivityQuestion,
  t: Translate,
  local: (s: string) => string,
  vars: Record<string, string | number>,
  hooks: { hint?: HintHook; wrongReason?: WrongReasonHook },
): Record<string, string> {
  const ui: Record<string, string> = {};
  for (let step = 1; step <= HINT_STEPS; step++) {
    const text = hintText(hooks.hint, question, step, t, local, vars);
    if (text !== undefined) ui[`hint.${step}`] = text;
  }
  const tags = question["misconception"] as Record<string, string> | undefined;
  const byAnswer: Record<string, string> = {};
  for (const [answer, tag] of Object.entries(tags ?? {})) {
    const text = say(hooks.wrongReason?.(question, answer, t), t, local, vars) ?? say(`reason.${tag}`, t, local, vars);
    if (text === undefined) continue;
    byAnswer[answer] = text;
    if (ui[`reason.${tag}`] === undefined) ui[`reason.${tag}`] = text;
  }
  if (Object.keys(byAnswer).length > 0) ui["reasonFor"] = JSON.stringify(byAnswer);
  // The shell's label for the shared hint / reason line; only a game that has one of them gets it, so a game without hooks is unchanged.
  const help = Object.keys(ui).length > 0 ? say("fb.help", t, local, vars) : undefined;
  if (help !== undefined) ui["help"] = help;
  return ui;
}

/** The reason for a wrong `answer` from a scene's `ui` (typed numbers match by value, like `checkOutcome`). */
export function reasonForAnswer(ui: Record<string, string>, answer: string): string | undefined {
  const raw = ui["reasonFor"];
  if (raw === undefined) return undefined;
  const byAnswer = JSON.parse(raw) as Record<string, string>;
  if (Object.hasOwn(byAnswer, answer)) return byAnswer[answer];
  const given = parseNumber(answer);
  if (given === undefined) return undefined;
  for (const [id, text] of Object.entries(byAnswer)) {
    const asNumber = parseNumber(id);
    if (asNumber !== undefined && Math.abs(given - asNumber) < 1e-9) return text;
  }
  return undefined;
}
