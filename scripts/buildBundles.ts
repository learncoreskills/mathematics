/**
 * Builds the subject for the site (spec 096, W5 step 7), into `dist/`:
 *   bundles/<island>-<hash>.js   the activities of one island, loaded when one of them is opened
 *   bundles/shared-<hash>.js     what the islands have in common: scenes and mini-game rules
 *   bundles/core-<hash>.js       names, catalogue and addresses of the islands; the site loads it first (`coreUrl`)
 *   subject-math.js              everything in one file, for an app that only knows `entryUrl`
 * `--watch` rebuilds on every change.
 */
import { rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { build, type InlineConfig, type Rolldown } from "vite";

import { cardsModule, islandActivities, islandEntry, islandModules } from "./islandBundles.ts";
import { sharedHost } from "./sharedHostPlugin.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
const watch = process.argv.includes("--watch");
/** A new name for new content, so that a page never mixes two versions. When watching, addresses stay the same. */
const FILE = watch ? "bundles/[name].js" : "bundles/[name]-[hash].js";

// The packages of the framework are bundled in: the site has no import map to resolve them. React and the scene host
// are the app's own (sharedHostPlugin.ts). A browser has no `process`, which bundled packages read at load time.
const base = (plugins: InlineConfig["plugins"] = []): InlineConfig => ({
  root: ROOT,
  configFile: false,
  logLevel: "warn",
  plugins: [sharedHost(), ...plugins],
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
});
const output = { chunkSizeWarningLimit: 10_000, emptyOutDir: false, outDir: DIST, copyPublicDir: false, ...(watch && { watch: {} }) };

/** Builds once and returns the entry files; when watching, waits for the first build. */
async function run(config: InlineConfig): Promise<Map<string, string>> {
  const result = await build(config);
  const outputs: Rolldown.RolldownOutput[] = [];
  if ("on" in result) await new Promise<void>((done) => result.on("event", (event) => void (event.code === "END" && done())));
  else outputs.push(...[result].flat());
  return new Map(outputs.flatMap((o) => o.output).flatMap((f) => (f.type === "chunk" && f.isEntry ? [[f.name, f.fileName] as const] : [])));
}

rmSync(join(DIST, "bundles"), { recursive: true, force: true });
const islands = [...islandActivities(ROOT).keys()];
const files = await run({
  ...base([islandModules(ROOT)]),
  build: {
    ...output,
    rolldownOptions: {
      input: Object.fromEntries(islands.map((island) => [island, islandEntry(island)])),
      preserveEntrySignatures: "strict",
      output: {
        entryFileNames: FILE,
        chunkFileNames: FILE,
        codeSplitting: { groups: [{ name: "shared", test: /[\\/]shared[\\/]|[\\/]node_modules[\\/]|^\0(?!virtual:)/, minShareCount: 2 }] },
      },
    },
  },
});
const bundles = Object.fromEntries(islands.map((island) => [island, `./${(files.get(island) ?? `bundles/${island}.js`).replace("bundles/", "")}`]));
await Promise.all([
  run({ ...base([cardsModule(ROOT, bundles)]), build: { ...output, lib: { entry: { core: join(ROOT, "src/core.ts") }, formats: ["es"] }, rolldownOptions: { output: { entryFileNames: FILE } } } }),
  run({ ...base(), build: { ...output, lib: { entry: join(ROOT, "src/index.ts"), formats: ["es"], fileName: () => "subject-math.js" } } }),
]);
