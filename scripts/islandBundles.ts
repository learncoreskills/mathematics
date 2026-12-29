import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { Plugin } from "vite";

import { cardText } from "../src/cardData.ts";
import type { IslandCard } from "../src/onDemand.ts";
import { activityDirs, questionActivityDirs } from "./activityDirs.ts";

const ISLAND = "virtual:island/";
const CARDS = "virtual:activity-cards";
const json = (file: string) => JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
const islandOf = (dir: string) => dir.split("/")[1]!;

/** What the core bundle knows of every activity: its manifest, titles and description, and the island it is loaded with. */
export function activityCards(root: string): IslandCard[] {
  return [...activityDirs(root)].map(([id, dir]) => {
    const strings = (lang: string) => cardText(id, json(join(root, dir, `strings.${lang}.json`)) as Record<string, string>);
    return { island: islandOf(dir), manifest: json(join(root, dir, "activity.json")) as unknown as IslandCard["manifest"], en: strings("en"), fr: strings("fr") };
  });
}

/** Islands that have code to load, with the folders of their activities. */
export function islandActivities(root: string): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const dir of questionActivityDirs(root).values()) out.set(islandOf(dir), [...(out.get(islandOf(dir)) ?? []), dir]);
  return out;
}

export const islandEntry = (island: string): string => `${ISLAND}${island}`;

/** One module per island: its activities, and the scenes they are drawn with. */
export function islandModules(root: string): Plugin {
  return {
    name: "island-modules",
    resolveId: (id) => (id.startsWith(ISLAND) ? `\0${id}` : undefined),
    load(id) {
      if (!id.startsWith(`\0${ISLAND}`)) return undefined;
      const dirs = islandActivities(root).get(id.slice(ISLAND.length + 1));
      if (dirs === undefined) throw new Error(`no island for ${id.slice(1)}`);
      const file = (path: string) => JSON.stringify(join(root, path).replaceAll("\\", "/"));
      return [
        `import ${file("shared/registerScenes.ts")};`,
        ...dirs.map((dir, i) => `import a${i} from ${file(`${dir}/index.ts`)};`),
        `export default [${dirs.map((_, i) => `a${i}`).join(", ")}];`,
      ].join("\n");
    },
  };
}

/** `virtual:activity-cards` for the core bundle. */
export function cardsModule(root: string, bundles: Record<string, string>): Plugin {
  return {
    name: "activity-cards",
    resolveId: (id) => (id === CARDS ? `\0${CARDS}` : undefined),
    load(id) {
      if (id !== `\0${CARDS}`) return undefined;
      for (const dir of activityDirs(root).values()) {
        for (const name of ["activity.json", "strings.en.json", "strings.fr.json"]) this.addWatchFile?.(join(root, dir, name));
      }
      // One JSON text: a browser reads it several times faster than the same data written as code.
      return `export const cards = JSON.parse(${JSON.stringify(JSON.stringify(activityCards(root)))});\nexport const bundles = ${JSON.stringify(bundles)};`;
    },
  };
}
