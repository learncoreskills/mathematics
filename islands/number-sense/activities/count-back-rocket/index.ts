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

const isResolved = (scene: unknown): boolean => ["pick-group", "count-path"].includes((scene as { type: string }).type);

interface EntryScene {
  type: string;
  groups?: { emoji: string; count: number; glyph?: string }[];
  allowSame?: boolean;
  multi?: boolean;
  reveal?: "pairing" | "align" | "none";
  prompts?: { emoji?: string; glyph?: string }[];
  paths?: (number | null)[][];
  noObject?: number[][];
  emoji?: string;
  tap?: unknown;
}

/** Index-aligned scenes become option-id keyed ones, listed in the question's shuffled option order. */
function resolveScene(scene: EntryScene, ids: string[], order: string[], seed: number): Scene {
  const indexOf = (id: string) => ids.indexOf(id);
  if (scene.type === "pick-group") {
    const groups = scene.groups ?? [];
    return {
      type: "pick-group",
      groups: order.filter((id) => groups[indexOf(id)] !== undefined).map((id) => ({ optionId: id, ...groups[indexOf(id)]! })),
      ...(scene.allowSame !== undefined && { allowSame: scene.allowSame }),
      ...(scene.multi !== undefined && { multi: scene.multi }),
      ...(scene.reveal !== undefined && { reveal: scene.reveal }),
      ...(scene.prompts !== undefined && { prompts: scene.prompts }),
      layoutSeed: seed >>> 0,
    } as unknown as Scene;
  }
  const paths = scene.paths ?? [];
  if (scene.tap !== undefined) {
    return {
      type: "count-path",
      ...(scene.emoji !== undefined && { emoji: scene.emoji }),
      paths: [{ optionId: "tap", numbers: [...paths[0]!] }],
      tap: scene.tap,
    } as unknown as Scene;
  }
  return {
    type: "count-path",
    ...(scene.emoji !== undefined && { emoji: scene.emoji }),
    paths: order.map((id) => {
      const noObject = scene.noObject?.[indexOf(id)];
      return { optionId: id, numbers: [...paths[indexOf(id)]!], ...(noObject && { noObject: [...noObject] }) };
    }),
  } as unknown as Scene;
}

const seedOf = (id: string): number => Number(id.slice(id.lastIndexOf("-") + 1));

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
      ...(entry.scene !== undefined && !isResolved(entry.scene) && { scene: entry.scene as Scene }),
      ...(entry.feedback && { feedback: entry.feedback }),
    };
  },
  present(question, t) {
    const entry = ENTRIES.find((e) => e.key === question.entryKey)!;
    const ids = question.optionIds!;
    return {
      prompt: t(`${entry.key}.prompt`),
      options: ids.map((id) => ({ id, label: t(`${entry.key}.o${String(entry.ids.indexOf(id))}`) })),
      ...(entry.scene !== undefined && isResolved(entry.scene)
        ? { scene: resolveScene(entry.scene as EntryScene, entry.ids, ids, seedOf(question.id)) }
        : question.scene !== undefined && { scene: question.scene }),
    };
  },
});
