import type { Rng } from "@learncoreskills/activity-kit";
import { randInt, shuffle } from "@learncoreskills/activity-kit";

/** A fraction `n/d`; `n` may be negative, `d` is always positive. */
export interface Rat {
  n: number;
  d: number;
}

export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export const lcm = (a: number, b: number): number => (a / gcd(a, b)) * b;

export function rat(n: number, d: number): Rat {
  const g = gcd(n, d) || 1;
  const s = d < 0 ? -1 : 1;
  return { n: (s * n) / g, d: (s * d) / g };
}

export const add = (a: Rat, b: Rat): Rat => rat(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Rat, b: Rat): Rat => rat(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a: Rat, b: Rat): Rat => rat(a.n * b.n, a.d * b.d);
export const div = (a: Rat, b: Rat): Rat => rat(a.n * b.d, a.d * b.n);
export const equal = (a: Rat, b: Rat): boolean => a.n * b.d === b.n * a.d;
export const cmp = (a: Rat, b: Rat): number => a.n * b.d - b.n * a.d;
export const value = (a: Rat): number => a.n / a.d;

const MINUS = "−";

/** `3/4`, `2`, `−1/6`. */
export function text(a: Rat): string {
  const body = a.d === 1 ? String(Math.abs(a.n)) : `${Math.abs(a.n)}/${a.d}`;
  return a.n < 0 ? `${MINUS}${body}` : body;
}

/** `1 1/2` (or `2` when it divides exactly); the fraction part is reduced. */
export function mixedText(a: Rat): string {
  const r = rat(a.n, a.d);
  const w = Math.floor(r.n / r.d);
  const rest = r.n - w * r.d;
  return rest === 0 ? String(w) : w === 0 ? `${rest}/${r.d}` : `${w} ${rest}/${r.d}`;
}

/** Reads `3/4`, `7`, `1 1/2` (and a leading `−`). Undefined for anything else. */
export function parse(source: string): Rat | undefined {
  const s = source.trim().replace(/^-/, MINUS);
  const neg = s.startsWith(MINUS);
  const body = neg ? s.slice(1) : s;
  const m = /^(?:(\d+)\s+)?(\d+)(?:\/(\d+))?$/.exec(body);
  if (m === null) return undefined;
  const hasWhole = m[1] !== undefined;
  const top = Number(m[2]);
  const bottom = m[3] === undefined ? undefined : Number(m[3]);
  if (hasWhole && bottom === undefined) return undefined;
  if (bottom === 0) return undefined;
  const sign = neg ? -1 : 1;
  if (bottom === undefined) return { n: sign * top, d: 1 };
  const whole = hasWhole ? Number(m[1]) : 0;
  return { n: sign * (whole * bottom + top), d: bottom };
}

/** True when a typed-in answer text is a fraction already in lowest terms (or a whole number). */
export function isSimplest(source: string): boolean {
  const r = parse(source);
  if (r === undefined) return false;
  const frac = /(\d+)\/(\d+)/.exec(source);
  return frac === null || gcd(Number(frac[1]), Number(frac[2])) === 1;
}

/**
 * Three wrong answers near `answer` (typical slips: add tops and bottoms, off by one, flipped), all
 * different in value from the answer and from each other, written like `render`.
 */
export function distractors(rng: Rng, answer: Rat, render: (r: Rat) => string = text, count = 3): string[] {
  const a = rat(answer.n, answer.d);
  const seeds: Rat[] = [
    rat(a.n + 1, a.d),
    rat(a.n - 1, a.d),
    rat(a.n, a.d + 1),
    rat(a.n, Math.max(1, a.d - 1)),
    rat(a.d, a.n === 0 ? 1 : Math.abs(a.n)),
    rat(a.n + 2, a.d),
    rat(a.n * 2 + 1, a.d * 2),
    rat(a.n + a.d, a.d * 2),
  ];
  const out: Rat[] = [];
  for (const s of shuffle(rng, seeds)) {
    if (s.d === 0 || equal(s, a) || out.some((o) => equal(o, s))) continue;
    out.push(s);
    if (out.length === count) break;
  }
  for (let k = 1; out.length < count; k++) {
    const s = rat(a.n * 3 + k, a.d * 3);
    if (!equal(s, a) && !out.some((o) => equal(o, s))) out.push(s);
  }
  return out.map(render);
}

/** A reduced fraction strictly between 0 and 1 over `d` (n coprime with d). */
export function properFraction(rng: Rng, d: number): Rat {
  const tops: number[] = [];
  for (let n = 1; n < d; n++) if (gcd(n, d) === 1) tops.push(n);
  return { n: tops[randInt(rng, 0, tops.length - 1)] ?? 1, d };
}
