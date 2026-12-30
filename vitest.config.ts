import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { configDefaults, defineConfig } from "vitest/config";

import { questionActivityDirs } from "./scripts/activityDirs.ts";

const ROOT = dirname(fileURLToPath(import.meta.url));

/** One Vitest project per activity folder (spec 096). A standalone game has no test of its own: `engine/gameConformance.test.ts` plays each. */
const activities = [...questionActivityDirs()].map(([id, dir]) => ({ id, dir }));

// Spec 072: every activity folder is its own Vitest project (`npm run test:activity -- <id>`), next to
// the "root" project that holds the rest of the subject's tests.
export default defineConfig({
  test: {
    // Workers run the whole subject (≈1700 files); the CI runner's default heap is too small for them.
    execArgv: ["--max-old-space-size=4096"],
    // activity-ui ships its stylesheet next to the JS; Node cannot import a .css, so Vite must transform the package.
    server: { deps: { inline: ["@learncoreskills/activity-ui"] } },
    coverage: {
      provider: "v8",
      // Under target warns, never fails.
      reporter: ["text", "html", [fileURLToPath(new URL("./coverage-warn.cjs", import.meta.url)), { min: { lines: 95, branches: 95, functions: 95, statements: 95 } }]],
      include: ["src/**/*.ts", "scripts/**/*.ts"],
      // CLI entry points that execute on import / run in subprocesses (not visible to v8 here).
      exclude: [
        "scripts/build-subjects-index.ts",
        "scripts/runBuildManifest.ts",
        // The build itself; checkBundles.ts compares what it wrote at the end of every build.
        "scripts/buildBundles.ts",
        "scripts/checkBundles.ts",
        "src/core.ts",
        "scripts/list-uncovered-syllabus-items.ts",
        "scripts/renderSyllabusDocs.ts",
        // One-off CLI scripts (string mirroring / gap report), not shipped logic.
        "scripts/mirrorG*Strings.ts",
        "scripts/syllabusGapReport.ts",
      ],
    },
    projects: [
      {
        extends: true,
        test: { name: "root", exclude: [...configDefaults.exclude, "islands/**", "shared/**/*.test.tsx"] },
      },
      {
        // Number-scene component tests moved from the app (079); they render React, so they need jsdom.
        extends: true,
        test: {
          name: "shared",
          // The scene strings stay in the app's en/fr table (079); the parity tests read it from source.
          alias: { "@web-i18n": join(ROOT, "../../app/apps/web/src/i18n") },
          environment: "jsdom",
          include: ["shared/**/*.test.tsx"],
          setupFiles: ["./shared/testSetup.ts"],
        },
      },
      ...activities.map(({ id, dir }) => ({
        extends: true as const,
        test: { name: id, include: [`${dir}/**/*.test.ts`] },
      })),
    ],
  },
});
