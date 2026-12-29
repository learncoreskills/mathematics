// Shared helpers of the Fractopia generator (see build.mjs): seeded random, fraction maths, vocabulary.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(str) {
  let h = 2166136261;
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

export const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
export const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
export function shuffle(r, arr) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export const lcm = (a, b) => (a / gcd(a, b)) * b;
export const reduce = (n, d) => {
  const g = gcd(n, d) || 1;
  const s = d < 0 ? -1 : 1;
  return { n: (s * n) / g, d: (s * d) / g };
};
export const eq = (a, b) => a.n * b.d === b.n * a.d;
export const frac = (n, d) => `${n}/${d}`;
export const fstr = ({ n, d }) => (d === 1 ? String(n) : `${n}/${d}`);
/** Unicode-minus label for a signed fraction id like "-1/2". */
export const nice = (s) => s.replace("-", "−");
export function mixed(n, d) {
  const w = Math.floor(n / d);
  const rest = n % d;
  if (rest === 0) return String(w);
  return w === 0 ? `${rest}/${d}` : `${w} ${rest}/${d}`;
}

export const T = (en, fr) => ({ en, fr });

/** Foods that get cut: shape is the board look (pizza = circle, bar = rectangle). */
export const FOODS = [
  { shape: "pizza", emoji: "🍅", the: T("the pizza", "la pizza"), ofThe: T("the pizza", "de la pizza"), a: T("a pizza", "une pizza"), pl: T("pizzas", "pizzas") },
  { shape: "bar", emoji: "🍓", the: T("the chocolate bar", "la barre de chocolat"), ofThe: T("the chocolate bar", "de la barre de chocolat"), a: T("a chocolate bar", "une barre de chocolat"), pl: T("chocolate bars", "barres de chocolat") },
  { shape: "pizza", emoji: "🍒", the: T("the pie", "la tarte"), ofThe: T("the pie", "de la tarte"), a: T("a pie", "une tarte"), pl: T("pies", "tartes") },
  { shape: "bar", emoji: "🍬", the: T("the cake", "le gâteau"), ofThe: T("the cake", "du gâteau"), a: T("a cake", "un gâteau"), pl: T("cakes", "gâteaux") },
];

/** Things to count in a set. */
export const ITEMS = [
  { emoji: "🍪", en: "cookies", fr: "biscuits" },
  { emoji: "🍎", en: "apples", fr: "pommes" },
  { emoji: "⭐", en: "stickers", fr: "autocollants" },
  { emoji: "🧸", en: "toys", fr: "jouets" },
  { emoji: "🧁", en: "cupcakes", fr: "petits gâteaux" },
  { emoji: "🍓", en: "strawberries", fr: "fraises" },
];

export const NAMES = ["Mia", "Leo", "Zoe", "Sam", "Ava", "Noah", "Lila", "Max"];

const WORDS = {
  "1/2": T("half", "la moitié"),
  "1/3": T("a third", "un tiers"),
  "2/3": T("two thirds", "deux tiers"),
  "1/4": T("a quarter", "un quart"),
  "3/4": T("three quarters", "trois quarts"),
};
/** "half of", "a third of", "3/5 of" in each language (fr includes the "de"). */
export function fracOf(k, n) {
  const w = WORDS[`${k}/${n}`];
  if (w !== undefined) return T(`${w.en} of`, k === 1 && n === 2 ? "la moitié de" : `${w.fr} de`);
  return T(`${k}/${n} of`, `${k}/${n} de`);
}

/**
 * Distinct option values: the correct one first, then wrong ones (deduped, none equal to the right value
 * under `same`), trimmed to `count`. Returns null when there are not enough.
 */
export function options(correct, wrongs, count, same = (a, b) => a === b) {
  const out = [correct];
  for (const w of wrongs) {
    if (out.length >= count) break;
    if (w === undefined || w === null || out.some((o) => same(o, w))) continue;
    out.push(w);
  }
  return out.length >= Math.min(count, 3) ? out : null;
}
