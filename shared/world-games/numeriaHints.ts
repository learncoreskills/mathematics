import type { ActivityQuestion } from "@learncoreskills/activity-kit";

import { HINT_STEPS, type HintHook } from "./feedback.js";
import { EN_NS_COUNT, EN_NS_LINE, EN_NS_NAME, EN_NS_ORDER, FR_NS_COUNT, FR_NS_LINE, FR_NS_NAME, FR_NS_ORDER, EN_NS_ROMAN, EN_NS_ROMAN_CLOCK, FR_NS_ROMAN, FR_NS_ROMAN_CLOCK, EN_NS_ODDEVEN, FR_NS_ODDEVEN } from "./strings-ns.js";

// F-2026-12-18-0204: Numeria's counting games (count on, count back, skip count) show a reason for the tagged
// "counted by ones" slip (`reason.counted-by-ones`, found by the default `reason.<tag>` lookup) and otherwise a gentle
// three-rung hint ladder. Spread `numeriaCountFeedback` into `defineWorldGame` to opt an activity in.

const COUNT_PROMPTS = new Set(["nextUp", "nextDown", "nextMissing", "nextType"]);

/** `hint.nextSkip.N` for a count-on / count-back / missing-number question, N = tries so far (1..3); none for any other question. */
export const numeriaCountHint: HintHook = (question: ActivityQuestion, attempts: number) => {
  const kind = question["promptKey"];
  if (typeof kind !== "string" || !COUNT_PROMPTS.has(kind) || attempts < 1) return undefined;
  return `hint.nextSkip.${Math.min(attempts, HINT_STEPS)}`;
};

// F-2026-12-18-0205: number-name games show `reason.digits-swapped` and ordering games `reason.order-reversed` (also found
// by the default `reason.<tag>` lookup). Spread the matching feedback into `defineWorldGame` to opt an activity in.
export const numeriaNameFeedback = { strings: { en: EN_NS_NAME, fr: FR_NS_NAME } };
export const numeriaOrderFeedback = { strings: { en: EN_NS_ORDER, fr: FR_NS_ORDER } };
// F-2026-12-18-0605: the number-line games show `reason.tick-neighbour` for the tick one step from the right one.
export const numeriaLineFeedback = { strings: { en: EN_NS_LINE, fr: FR_NS_LINE } };

// F-2026-12-18-0701: the Roman numeral games show the `reason.added-not-subtracted` / `reason.digits-reversed` reasons and a
// three-rung hint ladder (`hint.roman.N`) for their two question kinds.
const ROMAN_PROMPTS = new Set(["romanToNum", "romanToRoman"]);

/** `hint.roman.N` for a Roman numeral question, N = tries so far (1..3); none for any other question. */
export const numeriaRomanHint: HintHook = (question: ActivityQuestion, attempts: number) => {
  const kind = question["promptKey"];
  if (typeof kind !== "string" || !ROMAN_PROMPTS.has(kind) || attempts < 1) return undefined;
  return `hint.roman.${Math.min(attempts, HINT_STEPS)}`;
};

export const numeriaRomanFeedback = {
  strings: { en: EN_NS_ROMAN, fr: FR_NS_ROMAN },
  hint: numeriaRomanHint,
};

// F-2026-12-18-9402: the clock faces game adds `reason.clock-iiii` (tag `clock-iiii`, set by the `clock` spec flag).
export const numeriaRomanClockFeedback = {
  strings: { en: { ...EN_NS_ROMAN, ...EN_NS_ROMAN_CLOCK }, fr: { ...FR_NS_ROMAN, ...FR_NS_ROMAN_CLOCK } },
  hint: numeriaRomanHint,
};

// F-2026-12-18-0802: the odd / even sorting games show the `reason.ten-ending-odd` / `reason.first-digit-judged` /
// `reason.middle-digit-judged` reasons and a three-rung hint ladder (`hint.oddEven.N`).

/** `hint.oddEven.N` for an odd / even sorting question, N = tries so far (1..3); none for any other question. */
export const numeriaOddEvenHint: HintHook = (question: ActivityQuestion, attempts: number) => {
  if (question["promptKey"] !== "oddEven" || attempts < 1) return undefined;
  return `hint.oddEven.${Math.min(attempts, HINT_STEPS)}`;
};

export const numeriaOddEvenFeedback = {
  strings: { en: EN_NS_ODDEVEN, fr: FR_NS_ODDEVEN },
  hint: numeriaOddEvenHint,
};

export const numeriaCountFeedback = {
  strings: { en: EN_NS_COUNT, fr: FR_NS_COUNT },
  hint: numeriaCountHint,
};
