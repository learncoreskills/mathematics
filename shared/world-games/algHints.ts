import type { ActivityQuestion } from "@learncoreskills/activity-kit";

import { HINT_STEPS, type HintHook } from "./feedback.js";
import { EN_AL_EQUAL, FR_AL_EQUAL } from "./strings-al.js";

// F-2026-12-18-0405 (resolves F-2026-12-16-1003 for the equal family): the balance and missing-number games show a
// reason for a tagged wrong answer (`reason.copied-total`, `reason.added-all`, found by the default `reason.<tag>`
// lookup) and a three-step hint ladder after a wrong answer. Spread `algEqualFeedback` into `defineWorldGame` to opt in.

/** `hint.equal.N` for a balance or missing-number question (`eqBalance`, `missing`), N = tries so far (1..3); none for any other question. */
export const equalHint: HintHook = (question: ActivityQuestion, attempts: number) => {
  const kind = question["promptKey"];
  if ((kind !== "eqBalance" && kind !== "missing") || attempts < 1) return undefined;
  return `hint.equal.${Math.min(attempts, HINT_STEPS)}`;
};

export const algEqualFeedback = {
  strings: { en: EN_AL_EQUAL, fr: FR_AL_EQUAL },
  hint: equalHint,
};
