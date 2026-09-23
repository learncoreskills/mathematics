import { resolve } from "node:path";

import { defineConfig } from "vite";

// Library-mode build (research.md Decision 1): produces one federated JS bundle from src/index.ts
// that the framework dynamically import()s at runtime. The four "framework" packages this subject
// depends on (subject-contract, competency-model, plugin-engine, mastery-engine) are bundled
// inline rather than left `external` — consuming apps (`app`) cannot reliably resolve bare
// `@learncoreskills/*` specifiers left in this bundle at runtime (no guaranteed shared module
// registry/import map exists across the federation boundary), so this dist artifact must be
// fully self-contained to be consumable standalone, matching "update mathematics without having
// to change app" (030-math-skills-reference-migration).
export default defineConfig({
  build: {
    outDir: "dist",
    emptyOutDir: false,
    lib: {
      entry: resolve(__dirname, "src/index.ts"),
      formats: ["es"],
      fileName: () => "subject-math.js",
    },
  },
});
