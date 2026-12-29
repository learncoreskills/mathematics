// Words and number formats for the world mini-games. A generator writes plain digits and tokens; `localize`
// turns them into the child's language at presentation time, so generators never need to know the language.
//
//   §key        a strings key, translated (anywhere in the text)
//   ⟦w:123⟧     the number in words ("one hundred and twenty-three" / "cent vingt-trois")
//   ⟦say:3:15⟧  a clock time said aloud ("quarter past 3" / "3 h et quart")
//   2024+U+200B       a year (digits followed by U+200B): never grouped
//   $3.40       money: "$3.40" in English, "3,40 $" in French

export const YEAR_MARK = String.fromCharCode(0x200b);
const NNBSP = String.fromCharCode(0x202f);
const JOINER = String.fromCharCode(0x2060);

export type Lang = "en" | "fr";

const EN_ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const EN_TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const EN_SCALES = ["", "thousand", "million", "billion"];

function enBelow1000(n: number): string {
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const r = n % 100;
  if (h > 0) parts.push(`${EN_ONES[h]} hundred`);
  if (r > 0) {
    const tail = r < 20 ? EN_ONES[r]! : EN_TENS[Math.floor(r / 10)]! + (r % 10 ? `-${EN_ONES[r % 10]}` : "");
    parts.push(h > 0 ? `and ${tail}` : tail);
  }
  return parts.join(" ");
}

function enWords(n: number): string {
  if (n === 0) return "zero";
  const groups: string[] = [];
  let rest = n;
  for (let i = 0; rest > 0; i++, rest = Math.floor(rest / 1000)) {
    const g = rest % 1000;
    if (g > 0) groups.unshift(`${enBelow1000(g)}${EN_SCALES[i] ? ` ${EN_SCALES[i]}` : ""}`);
  }
  return groups.join(" ");
}

const FR_ONES = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf"];
const FR_TENS = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante"];

function frBelow100(n: number, final: boolean): string {
  if (n < 20) return FR_ONES[n]!;
  if (n < 70) {
    const t = FR_TENS[Math.floor(n / 10)]!;
    const u = n % 10;
    return u === 0 ? t : u === 1 ? `${t} et un` : `${t}-${FR_ONES[u]}`;
  }
  if (n < 80) return n === 71 ? "soixante et onze" : `soixante-${FR_ONES[n - 60]}`;
  if (n === 80) return final ? "quatre-vingts" : "quatre-vingt";
  return `quatre-vingt-${FR_ONES[n - 80]}`;
}

function frBelow1000(n: number, final: boolean): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  const parts: string[] = [];
  if (h > 0) parts.push(h === 1 ? "cent" : `${FR_ONES[h]} cent${r === 0 && final ? "s" : ""}`);
  if (r > 0) parts.push(frBelow100(r, final));
  return parts.join(" ");
}

function frWords(n: number): string {
  if (n === 0) return "zéro";
  const billions = Math.floor(n / 1e9);
  const millions = Math.floor((n % 1e9) / 1e6);
  const thousands = Math.floor((n % 1e6) / 1000);
  const rest = n % 1000;
  const parts: string[] = [];
  if (billions > 0) parts.push(`${frBelow1000(billions, false)} milliard${billions > 1 ? "s" : ""}`);
  if (millions > 0) parts.push(`${frBelow1000(millions, false)} million${millions > 1 ? "s" : ""}`);
  if (thousands > 0) parts.push(thousands === 1 ? "mille" : `${frBelow1000(thousands, false)} mille`);
  if (rest > 0) parts.push(frBelow1000(rest, true));
  return parts.join(" ");
}

/** A whole number (0 to 999 999 999 999) in words. */
export function numberWords(n: number, lang: Lang): string {
  return lang === "fr" ? frWords(n) : enWords(n);
}

const FR_HOUR = (h: number): string => `${h} h`;

/** A time said aloud. `h` is 1-12, `m` 0-59. */
export function sayTime(h: number, m: number, lang: Lang): string {
  const next = (h % 12) + 1;
  if (lang === "fr") {
    if (m === 0) return `${FR_HOUR(h)} pile`;
    if (m === 15) return `${FR_HOUR(h)} et quart`;
    if (m === 30) return `${FR_HOUR(h)} et demie`;
    if (m === 45) return `${FR_HOUR(next)} moins le quart`;
    if (m > 30) return `${FR_HOUR(next)} moins ${60 - m}`;
    return `${FR_HOUR(h)} ${String(m).padStart(2, "0")}`;
  }
  if (m === 0) return `${h} o'clock`;
  if (m === 15) return `quarter past ${h}`;
  if (m === 30) return `half past ${h}`;
  if (m === 45) return `quarter to ${next}`;
  if (m > 30) return `${60 - m} to ${next}`;
  return `${m} past ${h}`;
}

/** Digits grouped in threes with the language's separator. */
export function group(digits: string, sep: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}

/** Replaces every token and number format in `text` for the child's language. */
export function localizeText(text: string, lang: Lang, translate: (key: string) => string): string {
  let out = text.replace(/§([A-Za-z0-9_.]*[A-Za-z0-9_])/g, (_, key: string) => translate(key));
  out = out.replace(/⟦w:(\d+)⟧/g, (_, n: string) => numberWords(Number(n), lang));
  out = out.replace(/⟦say:(\d+):(\d+)⟧/g, (_, h: string, m: string) => sayTime(Number(h), Number(m), lang));
  out = out.replace(new RegExp(YEAR_MARK, "g"), JOINER);
  // Money: $3.40 -> 3,40 $ in French.
  if (lang === "fr") out = out.replace(/\$(\d[\d.]*\d|\d)/g, "$1 $");
  // Grouping and decimal separator, skipping years (marked with a word joiner) and times such as 3:05.
  out = out.replace(/(?<![\d.:])(\d{4,})(?![\d⁠])(\.\d+)?/g, (_, whole: string, dec?: string) => group(whole, lang === "fr" ? NNBSP : ",") + (dec ? (lang === "fr" ? "," : ".") + dec.slice(1) : ""));
  if (lang === "fr") out = out.replace(/(\d)\.(\d)/g, "$1,$2");
  // French writes a percent after a narrow no-break space: 25 %.
  if (lang === "fr") out = out.replace(/(\d)%/g, "$1" + NNBSP + "%");
  return out.split(JOINER).join("");
}
