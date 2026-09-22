import { createServer } from "vite";

// build-manifest.ts imports real TS source across package boundaries (curriculum.ts ->
// @learncoreskills/competency-model), which plain `node --experimental-strip-types` cannot
// resolve — it strips types file-by-file but doesn't remap `.js` specifiers to sibling `.ts`
// files the way tsc/vite do. Vite's SSR module loader (the same resolution vitest and
// `vite build` already use successfully) handles that remapping, so we run build-manifest.ts
// through it instead of invoking it directly with Node.
const server = await createServer({ server: { middlewareMode: true }, appType: "custom" });
try {
  const mod = await server.ssrLoadModule("/scripts/build-manifest.ts");
  await mod.buildManifest();
} finally {
  await server.close();
}
