import { defineActivity, randInt, shuffle, type Rng } from "@learncoreskills/activity-kit";
import type { GenericScene as Scene } from "@learncoreskills/plugin-engine";

import { numberWords, type Lang } from "../../../../shared/world-games/text";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];

// G2-NS-8 (meet numbers to 10,000): read a 4-digit number built from blocks, and know that ten hundreds make a thousand.
// Five kinds of question, all rolled fresh from the seeded rng:
//   order   - which of four numbers is the greatest or the smallest (tier 2: same digits, same thousands digit)
//   words   - read a number in words and pick the numeral, or the reverse (tier 2: zeros inside the number)
//   place   - the value of one digit in a 4-digit number (digits 1-9)
//   regroup - ten hundreds make a thousand (how many, what is it called, and thousands + ten hundreds)
//   zero    - a number built from blocks where a place is empty, so the number has a 0 in it
const BLOCK = { thousand: "🟥", hundred: "🟩", ten: "🟦", one: "🟨" } as const;

interface Parts {
  th: number;
  h: number;
  te: number;
  o: number;
}

/** `n` distinct digits 1-9. */
const nonZeroDigits = (rng: Rng, n: number): number[] => shuffle(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, n);

function place(rng: Rng) {
  const digits = nonZeroDigits(rng, 4);
  const idx = randInt(rng, 0, 3);
  const d = digits[idx]!;
  const answer = d * 10 ** (3 - idx);
  // The digit's other place values are the decoys, so no option outgrows 10,000.
  const wrong = [1, 10, 100, 1000].map((v) => d * v).filter((v) => v !== answer);
  const ids = [answer, ...wrong].map(String);
  return { kind: "place", idPart: "place", vars: { d, n: digits.join("") }, correctId: String(answer), optionIds: ids };
}

function regroup(rng: Rng, tier: number) {
  const variant = (["count", "name", "add"] as const)[randInt(rng, 0, tier >= 2 ? 2 : 1)]!;
  const base = { kind: "regroup", idPart: "regroup", variant };
  if (variant === "count") return { ...base, correctId: "10", optionIds: ["10", "1", "100", "1000"] };
  if (variant === "name") return { ...base, correctId: "thousand", optionIds: ["thousand", "hundred", "ten", "ten-thousand"] };
  // t thousands and ten hundreds: the ten hundreds make one more thousand. Decoys are the usual place-value slips.
  const t = randInt(rng, 2, 8);
  const answer = (t + 1) * 1000;
  const ids = [answer, t * 1000 + 10, t * 1000 + 100, (t + 1) * 100].map(String);
  return { ...base, t, correctId: String(answer), optionIds: ids };
}

/** Every order the digits can be written in, as digit lists. */
function orders(digits: number[]): number[][] {
  if (digits.length <= 1) return [digits];
  return digits.flatMap((d, i) => orders(digits.filter((_, j) => j !== i)).map((tail) => [d, ...tail]));
}

function zero(rng: Rng, tier: number) {
  // One empty place at tier 1; sometimes two at tier 2. The thousands place is never empty.
  const empties = tier >= 2 && randInt(rng, 0, 1) === 1 ? 2 : 1;
  const emptyPlaces = shuffle(rng, [0, 1, 2]).slice(0, empties);
  const digits = nonZeroDigits(rng, 4 - empties);
  const seq = [0, 1, 2, 3].map((i) => (i === 0 || !emptyPlaces.includes(i - 1) ? digits.shift()! : 0));
  const [th, h, te, o] = seq as [number, number, number, number];
  const parts: Parts = { th, h, te, o };
  const answer = th * 1000 + h * 100 + te * 10 + o;
  // The slip this question is about: leave the 0 out, so 3052 becomes 352.
  const dropped = Number(seq.filter((v) => v !== 0).join(""));
  const swapped = seq.flatMap((_, i) => {
    if (i === seq.length - 1) return [];
    const s = [...seq];
    [s[i], s[i + 1]] = [s[i + 1]!, s[i]!];
    return s[0] === 0 ? [] : [Number(s.join(""))];
  });
  const rest = orders(seq).map((s) => Number(s.join(""))).filter((v) => v >= 1000);
  const decoys: number[] = [dropped];
  for (const v of [...shuffle(rng, swapped), ...shuffle(rng, rest)]) if (v !== answer && !decoys.includes(v) && decoys.length < 3) decoys.push(v);
  return { kind: "zero", idPart: "zero", parts, correctId: String(answer), optionIds: [String(answer), ...decoys.map(String)] };
}

const num = (digits: number[]): number => Number(digits.join(""));

/** Which of four numbers is the greatest or the smallest. Every option is different, so one answer is right. */
function order(rng: Rng, tier: number) {
  const variant = randInt(rng, 0, 1) === 0 ? "greatest" : "smallest";
  let values: number[];
  if (tier === 1) {
    // Four different thousands digits: compare the leftmost digit first.
    values = nonZeroDigits(rng, 4).map((th) => num([th, randInt(rng, 0, 9), randInt(rng, 0, 9), randInt(rng, 0, 9)]));
  } else {
    // The same thousands digit and the same three other digits in four different orders: every place must be compared.
    const lead = randInt(rng, 1, 9);
    const rest = shuffle(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => d !== lead)).slice(0, 3);
    values = shuffle(rng, orders(rest).map((tail) => num([lead, ...tail]))).slice(0, 4);
  }
  const answer = variant === "greatest" ? Math.max(...values) : Math.min(...values);
  return { kind: "order", idPart: "order", variant, correctId: String(answer), optionIds: values.map(String) };
}

/** A 4-digit number with no zero (tier 1) or with one or two zeros after the thousands digit (tier 2). */
function wordsNumber(rng: Rng, tier: number): number {
  const empties = tier >= 2 ? randInt(rng, 1, 2) : 0;
  const emptyPlaces = shuffle(rng, [1, 2, 3]).slice(0, empties);
  const digits = nonZeroDigits(rng, 4 - empties);
  return num([0, 1, 2, 3].map((i) => (emptyPlaces.includes(i) ? 0 : digits.shift()!)));
}

/** Reading a number in words, or writing a number as words. The slips: two digits swapped, or a zero dropped. */
function words(rng: Rng, tier: number) {
  const n = wordsNumber(rng, tier);
  const seq = String(n).split("").map(Number);
  const swapped = [0, 1, 2].flatMap((i) => {
    const s = [...seq];
    [s[i], s[i + 1]] = [s[i + 1]!, s[i]!];
    return s[0] === 0 ? [] : [num(s)];
  });
  const rest = orders(seq).map(num).filter((v) => v >= 1000);
  const decoys: number[] = [];
  for (const v of [num(seq.filter((d) => d !== 0)), ...shuffle(rng, swapped), ...shuffle(rng, rest)]) {
    if (v !== n && !decoys.includes(v) && decoys.length < 3) decoys.push(v);
  }
  const variant = tier >= 2 && randInt(rng, 0, 1) === 1 ? "toWords" : "toNumber";
  return { kind: "words", idPart: "words", variant, n, correctId: String(n), optionIds: [n, ...decoys].map(String) };
}

const legend = (t: (key: string) => string): string => t("legend");

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  unique: true,
  generate(tier, rng) {
    const roll = randInt(rng, 0, 11);
    if (roll <= 2) return place(rng);
    if (roll <= 5) return regroup(rng, tier);
    if (roll <= 7) return zero(rng, tier);
    if (roll <= 9) return order(rng, tier);
    return words(rng, tier);
  },
  present(question, t) {
    const kind = question["kind"] as string;
    const ids = question.optionIds!;
    if (kind === "order") {
      return { prompt: t(`order.${question["variant"] as string}.prompt`), options: ids.map((id) => ({ id, label: id })) };
    }
    if (kind === "words") {
      const n = question["n"] as number;
      const lang = t("lang") as Lang;
      if (question["variant"] === "toNumber") {
        return { prompt: t("words.toNumber.prompt", { w: numberWords(n, lang) }), options: ids.map((id) => ({ id, label: id })) };
      }
      return { prompt: t("words.toWords.prompt", { n }), options: ids.map((id) => ({ id, label: numberWords(Number(id), lang) })) };
    }
    if (kind === "place") {
      const { d, n } = question["vars"] as { d: number; n: string };
      return { prompt: t("place.prompt", { d, n }), options: ids.map((id) => ({ id, label: id })) };
    }
    if (kind === "regroup") {
      const variant = question["variant"] as string;
      if (variant === "add") {
        const tVal = question["t"] as number;
        const scene: Scene = {
          type: "counters",
          groups: [
            { emoji: BLOCK.thousand, count: tVal },
            { emoji: BLOCK.hundred, count: 10 },
          ],
          operator: "+",
          caption: legend(t),
        };
        return { prompt: t("regroup.add.prompt", { t: tVal }), options: ids.map((id) => ({ id, label: id })), scene };
      }
      if (variant === "count") {
        const scene: Scene = { type: "counters", groups: [{ emoji: BLOCK.thousand, count: 1 }], caption: legend(t) };
        return { prompt: t("regroup.count.prompt"), options: ids.map((id) => ({ id, label: id })), scene };
      }
      const scene: Scene = { type: "counters", groups: [{ emoji: BLOCK.hundred, count: 10 }], caption: legend(t) };
      return { prompt: t("regroup.name.prompt"), options: ids.map((id) => ({ id, label: t(`unit.${id}`) })), scene };
    }
    const { th, h, te, o } = question["parts"] as Parts;
    const groups = [
      { emoji: BLOCK.thousand, count: th },
      { emoji: BLOCK.hundred, count: h },
      { emoji: BLOCK.ten, count: te },
      { emoji: BLOCK.one, count: o },
    ].filter((g) => g.count > 0);
    const scene: Scene = { type: "counters", groups, operator: "+", caption: legend(t) };
    return { prompt: t("zero.prompt", { th, h, te, o }), options: ids.map((id) => ({ id, label: id })), scene };
  },
});
