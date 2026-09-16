import { resolve } from "node:path";

import { defineConfig } from "vite";

// Library-mode build (research.md Decision 1): produces one federated JS bundle from src/index.ts
// that the framework dynamically import()s at runtime. External dependencies the framework's own
// bundle already provides (subject-contract, competency-model, plugin-engine, mastery-engine)
// stay external rather than being bundled in, since the framework loads this bundle in the same
// browser context where those packages are already loaded — see contracts/subject-contract.md §2.
export default defineConfig({
  build: {
    outDir: "dist",
    emptyOutDir: false,
    lib: {
      entry: resolve(__dirname, "src/index.ts"),
      formats: ["es"],
      fileName: () => "subject-math.js",
    },
    rollupOptions: {
      external: [
        "@learncoreskills/subject-contract",
        "@learncoreskills/competency-model",
        "@learncoreskills/plugin-engine",
        "@learncoreskills/mastery-engine",
      ],
    },
  },
});
