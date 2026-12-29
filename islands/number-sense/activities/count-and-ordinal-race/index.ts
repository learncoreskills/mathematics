import { defineActivity, randInt } from "@learncoreskills/activity-kit";
import { buildSetMatches, gridMovesMatches, shapeBoardMatches, shapeTraceMatches, slotOrderMatches, type GenericScene as Scene } from "@learncoreskills/plugin-engine";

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
  check(question, answer) {
    const scene = question.scene as Scene | undefined;
    const submitted = String(answer);
    if (scene?.type === "build-set" && scene.target !== undefined) {
      const { target } = scene;
      const options = typeof target === "string" ? target.split("/") : [target];
      return options.some((t) => buildSetMatches(submitted, t));
    }
    if (scene?.type === "slot-order") return slotOrderMatches(submitted, scene.solution);
    if (scene?.type === "shape-board") {
      const { mode, solution } = scene;
      return mode === "trace" ? shapeTraceMatches(submitted, solution as string[]) : shapeBoardMatches(submitted, solution);
    }
    if (scene?.type === "grid-moves") return gridMovesMatches(submitted, scene);
    return answer === question.correctId;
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
