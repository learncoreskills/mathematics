import type { ActivityQuestion } from "@learncoreskills/activity-kit";

import { HINT_STEPS, type HintHook, type WrongReasonHook } from "./feedback.js";
import { EN_OP_COLUMN, EN_OP_DIVIDE, EN_OP_LAW, EN_OP_MULT, EN_OP_ORDER, EN_OP_SWAP, EN_OP_TABLE, FR_OP_COLUMN, FR_OP_DIVIDE, FR_OP_LAW, FR_OP_MULT, FR_OP_ORDER, FR_OP_SWAP, FR_OP_TABLE } from "./strings-op.js";

// F-2026-12-17-0104: Operon's column addition and subtraction show a reason for a tagged wrong answer
// (`reason.forgot-carry`, `reason.smaller-from-larger`, found by the default `reason.<tag>` lookup) and otherwise a
// three-step hint ladder. Spread `operonColumnFeedback` into `defineWorldGame` to opt an activity in.

/** `hint.colAdd.N` / `hint.colSub.N` / `hint.colError.N` / `hint.colZeros.N` for the question's column kind, N = tries so far (1..3); none for any other question. */
export const columnHint: HintHook = (question: ActivityQuestion, attempts: number) => {
  const kind = question["promptKey"];
  if ((kind !== "colAdd" && kind !== "colSub" && kind !== "colError" && kind !== "colZeros") || attempts < 1) return undefined;
  return `hint.${kind}.${Math.min(attempts, HINT_STEPS)}`;
};

/** F-2026-12-18-0301: a zero has no ten to trade, so colZeros gets its own reason; every other question keeps `reason.<tag>`. */
export const columnWrongReason: WrongReasonHook = (question: ActivityQuestion, answer: string) => {
  const tag = (question["misconception"] as Record<string, string> | undefined)?.[answer];
  return question["promptKey"] === "colZeros" && tag === "smaller-from-larger" ? "reason.colZeros.smaller-from-larger" : undefined;
};

/**
 * F-2026-12-18-0403: `hint.table.N` for a typed or picked times fact (`tableType`, `tablePick`), N = tries so far (1..3).
 * F-2026-12-18-0603: `hint.tableGap.N` / `hint.tableDivide.N` / `hint.tableZeroOne.N` for the missing-factor, division and
 * zero-and-one questions. None for any other question.
 */
export const tableHint: HintHook = (question: ActivityQuestion, attempts: number) => {
  const kind = question["promptKey"];
  if (attempts < 1) return undefined;
  const step = Math.min(attempts, HINT_STEPS);
  if (kind === "tableType" || kind === "tablePick") return `hint.table.${step}`;
  // F-2026-12-18-1104: the two division forms (n ÷ 1, 0 ÷ n) climb a share-among ladder of their own.
  if (kind === "tableZeroOne" && JSON.stringify(question["payload"] ?? "").includes("÷")) return `hint.tableZeroOneShare.${step}`;
  if (kind === "tableGap" || kind === "tableDivide" || kind === "tableZeroOne") return `hint.${kind}.${step}`;
  return undefined;
};

/** Spread into `defineWorldGame` for a times-table game: reasons for `added-instead` / `one-group-off`, and the hint ladder. */
export const operonTableFeedback = {
  strings: { en: EN_OP_TABLE, fr: FR_OP_TABLE },
  hint: tableHint,
};

/**
 * F-2026-12-18-0404: `hint.divQuot.N` / `hint.divRem.N` for the whole-number quotient and the leftover question, N = tries so far (1..3).
 * F-2026-12-18-0604: `hint.divExact.N` for the exact-division stack. None for any other question.
 */
export const divideHint: HintHook = (question: ActivityQuestion, attempts: number) => {
  const kind = question["promptKey"];
  if ((kind !== "divQuot" && kind !== "divRem" && kind !== "divExact") || attempts < 1) return undefined;
  const step = Math.min(attempts, HINT_STEPS);
  // F-2026-12-18-1104: the "give every place a digit, zero too" rung only shows for a quotient that has a zero.
  const quotient = question.correctId;
  if (kind === "divExact" && step === 2 && typeof quotient === "string" && !quotient.includes("0")) return "hint.divExact.2.noZero";
  return `hint.${kind}.${step}`;
};

/** Spread into `defineWorldGame` for a divide-with-remainder game: reasons for `remainder-as-answer` / `rounded-up` / `d-r`, and the hint ladder. */
export const operonDivideFeedback = {
  strings: { en: EN_OP_DIVIDE, fr: FR_OP_DIVIDE },
  hint: divideHint,
};

/** F-2026-12-18-0602: `hint.multPartials.N` / `hint.multCalc.N` for the split-into-parts and typed-product questions, N = tries so far (1..3); none for any other question. */
export const multHint: HintHook = (question: ActivityQuestion, attempts: number) => {
  const kind = question["promptKey"];
  if ((kind !== "multPartials" && kind !== "multCalc" && kind !== "multTens") || attempts < 1) return undefined;
  const step = Math.min(attempts, HINT_STEPS);
  // F-2026-12-18-1104: when the second number has two digits it is the one split, so the first rung says so.
  const second = /(\d+) × (\d+)$/.exec(String((question["vars"] as Record<string, unknown> | undefined)?.["x"] ?? ""));
  // F-2026-12-18-1105: a one-digit multiplier has no tens digit to break, so the typed product climbs the carry ladder.
  const shown = (question["payload"] as { expr?: unknown } | undefined)?.expr;
  const factor = typeof shown === "string" ? /× (\d+)/.exec(shown) : null;
  if (kind === "multCalc" && factor !== null && Number(factor[1]) < 10) return `hint.multWritten.${step}`;
  if (kind === "multPartials" && step === 1 && second !== null && Number(second[2]) >= 10) return "hint.multPartials.1.second";
  return `hint.${kind}.${step}`;
};

/** Spread into `defineWorldGame` for a multi-digit multiplication game: reasons for the partial-product slips, and the hint ladder. */
export const operonMultFeedback = {
  strings: { en: EN_OP_MULT, fr: FR_OP_MULT },
  hint: multHint,
};

/** F-2026-12-18-0604: `hint.swapSame.N` / `hint.swapCheck.N` for "is a ÷ b the same as b ÷ a?" and "check by adding", N = tries so far (1..3); none for any other question. */
export const swapHint: HintHook = (question: ActivityQuestion, attempts: number) => {
  const kind = question["promptKey"];
  if ((kind !== "swapSame" && kind !== "swapCheck") || attempts < 1) return undefined;
  // F-2026-12-18-1104: "a ÷ b the same as b ÷ a?" is a sharing question, so it gets its own ladder.
  const shown = String((question["vars"] as Record<string, unknown> | undefined)?.["x"] ?? "");
  return `hint.${kind === "swapSame" && shown.includes("÷") ? "swapSameDivide" : kind}.${Math.min(attempts, HINT_STEPS)}`;
};

/** Spread into `defineWorldGame` for the order-of-division and check-by-adding games: reasons for `order-ignored` / `check-subtracted`, and the hint ladder. */
export const operonSwapFeedback = {
  strings: { en: EN_OP_SWAP, fr: FR_OP_SWAP },
  hint: swapHint,
};

/**
 * F-2026-12-18-0801: `hint.lawSplit.N` / `hint.lawThree.N` for "split the number" and "multiply three numbers", N = tries so far (1..3).
 * F-2026-12-18-1101: `hint.lawDistrib.N` for "a x (b + c)". None for any other question.
 */
export const lawHint: HintHook = (question: ActivityQuestion, attempts: number) => {
  const kind = question["promptKey"];
  if ((kind !== "lawSplit" && kind !== "lawThree" && kind !== "lawDistrib") || attempts < 1) return undefined;
  return `hint.${kind}.${Math.min(attempts, HINT_STEPS)}`;
};

/** F-2026-12-18-1101: "added-instead" means something else for a x (b + c) than for three factors, so the distributive slips word their own reasons (`reason.lawDistrib.<tag>`); the others keep `reason.<tag>`. */
export const lawWrongReason: WrongReasonHook = (question: ActivityQuestion, answer: string) => {
  const kind = question["promptKey"];
  const tag = (question["misconception"] as Record<string, string> | undefined)?.[answer];
  if (tag === undefined) return undefined;
  // F-2026-12-18-9501: a dropped zero from a pair that makes a hundred (2 x 50) is two places short, not one.
  if (kind === "lawThree" && tag === "dropped-zero" && Number(answer) * 100 === Number(question.correctId)) return "reason.lawThree.dropped-zero-hundred";
  return kind === "lawDistrib" ? `reason.lawDistrib.${tag}` : undefined;
};

/** Spread into `defineWorldGame` for the split-a-number, three-factor and distributive games: reasons for their nine slips, and the hint ladder. */
export const operonLawFeedback = {
  strings: { en: EN_OP_LAW, fr: FR_OP_LAW },
  hint: lawHint,
  wrongReason: lawWrongReason,
};

const ORDER_PROMPTS =new Set(["orderEval", "orderWhich", "orderMia", "orderBracket"]);

/** The expression a typed or "which step" / "is Mia right" question shows; undefined when the question does not carry one. */
function shownExpression(question: ActivityQuestion): string | undefined {
  const expr = (question["payload"] as { expr?: unknown } | undefined)?.expr;
  const x = (question["vars"] as { x?: unknown } | undefined)?.x;
  const text = typeof expr === "string" ? expr : x;
  return typeof text === "string" ? text : undefined;
}

/**
 * F-2026-12-18-0702: `hint.order.N` for any order-of-operations question, N = tries so far (1..3); none for any other question.
 * F-2026-12-18-9401: with no brackets but a power or root, rung 1 starts from that (`hint.orderPow.1`).
 * F-2026-12-18-9303: rung 1 starts from a times or divide (`hint.orderPlain.1`) when the shown expression has no brackets, and
 * "which expression makes this number" has its own grouping ladder (`hint.orderBracket.N`).
 */
export const orderHint: HintHook = (question: ActivityQuestion, attempts: number) => {
  const kind = question["promptKey"];
  if (typeof kind !== "string" || !ORDER_PROMPTS.has(kind) || attempts < 1) return undefined;
  const step = Math.min(attempts, HINT_STEPS);
  if (kind === "orderBracket") return `hint.orderBracket.${step}`;
  const text = shownExpression(question);
  if (step === 1 && text !== undefined && !text.includes("(")) return /[²³√]/.test(text) ? "hint.orderPow.1" : "hint.orderPlain.1";
  return `hint.order.${step}`;
};

/** "Which step first" and "is Mia right" word the slips for their own question (`reason.orderWhich.<tag>`, `reason.orderMia.<tag>`); the others keep `reason.<tag>`. */
export const orderWrongReason: WrongReasonHook = (question: ActivityQuestion, answer: string) => {
  const kind = question["promptKey"];
  const tag = (question["misconception"] as Record<string, string> | undefined)?.[answer];
  return tag !== undefined && (kind === "orderWhich" || kind === "orderMia") ? `reason.${kind}.${tag}` : undefined;
};

/** Spread into `defineWorldGame` for an order-of-operations game: reasons for `add-first` / `brackets-ignored` / `bracket-moved`, and the hint ladder. */
export const operonOrderFeedback = {
  strings: { en: EN_OP_ORDER, fr: FR_OP_ORDER },
  hint: orderHint,
  wrongReason: orderWrongReason,
};

export const operonColumnFeedback = {
  strings: { en: EN_OP_COLUMN, fr: FR_OP_COLUMN },
  hint: columnHint,
  wrongReason: columnWrongReason,
};
