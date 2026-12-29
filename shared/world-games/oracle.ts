import type { Ask } from "./common.js";

// 093 T012: independent oracles. They re-derive an answer from the *question text* with code that shares nothing
// with the generators (a small exact-arithmetic evaluator), so a wrong key or a wrong distractor set is caught.

export interface Verdict {
  /** The oracle understood this question. Uncovered questions are skipped, never passed. */
  covered: boolean;
  /** The answer the oracle derived (as a number), when it solved for it. */
  expected?: number;
  /** Set when the oracle disagrees with the question on its own (e.g. the shown equation is false). */
  problem?: string;
}

export type Oracle = (ask: Ask) => Verdict;

const NUM = /^\d+(?:\.\d+)?/;

/** Exact-ish arithmetic on decimals with + − × ÷ and brackets; undefined when the text is not an expression. */
export function evaluate(text: string): number | undefined {
  const src = text.replace(/\s+/g, "").replace(/−/g, "-").replace(/[×x*]/g, "*").replace(/[÷/]/g, "/");
  let pos = 0;
  const peek = (): string => src[pos] ?? "";
  function expr(): number {
    let v = term();
    while (peek() === "+" || peek() === "-") {
      const op = src[pos++]!;
      const r = term();
      v = op === "+" ? v + r : v - r;
    }
    return v;
  }
  function term(): number {
    let v = factor();
    while (peek() === "*" || peek() === "/") {
      const op = src[pos++]!;
      const r = factor();
      v = op === "*" ? v * r : v / r;
    }
    return v;
  }
  function factor(): number {
    if (peek() === "-") {
      pos++;
      return -factor();
    }
    if (peek() === "(") {
      pos++;
      const v = expr();
      if (peek() !== ")") throw new Error("bracket");
      pos++;
      return v;
    }
    const m = NUM.exec(src.slice(pos));
    if (m === null) throw new Error("number");
    pos += m[0].length;
    return Number(m[0]);
  }
  try {
    const v = expr();
    return pos === src.length && Number.isFinite(v) ? Math.round(v * 1e9) / 1e9 : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Keypad questions that show an equation: `a + b = ?`, `a + ? = t`, `? × b = t`. The oracle solves the shown
 * equation itself and compares with the key the generator wrote.
 */
export const equationOracle: Oracle = (ask) => {
  const expr = ask.payload["expr"];
  if (ask.game !== "keypad" || typeof expr !== "string") return { covered: false };
  const answer = Number(ask.correctId.replace("−", "-"));
  const sides = expr.split("=").map((s) => s.trim());
  if (sides.length !== 2) return { covered: false };
  const [left, right] = sides as [string, string];
  if (right === "?" && !left.includes("?")) {
    const v = evaluate(left);
    return v === undefined ? { covered: false } : { covered: true, expected: v };
  }
  if (left === "?" && !right.includes("?")) {
    const v = evaluate(right);
    return v === undefined ? { covered: false } : { covered: true, expected: v };
  }
  if (expr.split("?").length === 2 && Number.isFinite(answer)) {
    // One unknown inside an equation: plug the key in and check both sides agree.
    const filled = (s: string): number | undefined => evaluate(s.replace("?", answer < 0 ? `(${answer})` : String(answer)));
    const l = filled(left);
    const r = filled(right);
    if (l === undefined || r === undefined) return { covered: false };
    return Math.abs(l - r) < 1e-9 ? { covered: true, expected: answer } : { covered: true, expected: answer, problem: `${expr} is false for ${answer}` };
  }
  return { covered: false };
};
