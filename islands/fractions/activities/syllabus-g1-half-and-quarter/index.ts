import { defineActivity, randInt } from "@learncoreskills/activity-kit";

import bank from "./bank.json";
import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];

interface Entry {
  key: string;
  kind: "find" | "split";
  tier: number;
  correctValue?: number;
  correctIndex?: number;
  options?: number;
}

const ENTRIES = bank as Entry[];
const letter = (i: number): string => String.fromCharCode(97 + i);

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(tier, rng) {
    const kind = randInt(rng, 0, 1) === 0 ? "find" : "split";
    const pool = ENTRIES.filter((e) => e.kind === kind && e.tier === tier);
    const entry = pool[randInt(rng, 0, pool.length - 1)]!;
    // No optionIds: the legacy options were never shuffled.
    return kind === "find"
      ? { kind, entryKey: entry.key, correctValue: entry.correctValue! }
      : { kind, entryKey: entry.key, correctId: letter(entry.correctIndex!) };
  },
  check(question, answer) {
    return question.kind === "find" ? answer === question.correctValue : answer === question.correctId;
  },
  present(question, t) {
    const key = question.entryKey as string;
    if (question.kind === "find") {
      return { kind: "equation", prompt: t(`${key}.prompt`), correctAnswer: question.correctValue as number };
    }
    const entry = ENTRIES.find((e) => e.key === key)!;
    return {
      prompt: t(`${key}.prompt`),
      options: Array.from({ length: entry.options! }, (_, i) => ({ id: letter(i), label: t(`${key}.o${String(i)}`) })),
    };
  },
});
