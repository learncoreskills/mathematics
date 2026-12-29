import { defineActivity, randInt } from "@learncoreskills/activity-kit";
import { type GenericScene as Scene } from "@learncoreskills/plugin-engine";

import bank from "./bank.json";
import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];

interface Entry {
  key: string;
  tier: number;
  ids: string[];
  correctIndex: number;
  scene?: unknown;
  feedback?: Record<string, string>;
}

const ENTRIES = bank as unknown as Entry[];

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(tier, rng) {
    const pool = ENTRIES.filter((e) => e.tier === tier);
    const entry = pool[randInt(rng, 0, pool.length - 1)]!;
    return {
      entryKey: entry.key,
      optionIds: [...entry.ids],
      correctId: entry.ids[entry.correctIndex]!,
      ...(entry.scene !== undefined && { scene: entry.scene as Scene }),
      ...(entry.feedback && { feedback: entry.feedback }),
    };
  },
  present(question, t) {
    const entry = ENTRIES.find((e) => e.key === question.entryKey)!;
    const ids = question.optionIds!;
    return {
      prompt: t(`${entry.key}.prompt`),
      options: ids.map((id) => ({ id, label: t(`${entry.key}.o${String(entry.ids.indexOf(id))}`) })),
      ...(question.scene !== undefined && { scene: question.scene }),
    };
  },
});
