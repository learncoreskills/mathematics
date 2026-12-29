import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const here = dirname(fileURLToPath(import.meta.url));
const feedbackDir = resolve(here, "../activity-feedback");

// Dev-only feedback store: one JSON file per activity in activity-feedback/, so reviews survive
// reloads and restarts. GET /__feedback returns all of them; PUT /__feedback/<id> saves one.
function feedbackStore(): Plugin {
  return {
    name: "activity-feedback",
    configureServer(server) {
      server.middlewares.use("/__feedback", (req, res) => {
        res.setHeader("Content-Type", "application/json");
        const id = decodeURIComponent(new URL(req.url ?? "/", "http://localhost").pathname.replace(/^\//, ""));
        if (id && !/^[a-z0-9-]+$/.test(id)) {
          res.statusCode = 400;
          res.end('{"error":"bad id"}');
          return;
        }
        if (req.method === "GET" && !id) {
          const all: Record<string, unknown> = {};
          if (existsSync(feedbackDir)) {
            for (const file of readdirSync(feedbackDir).filter((f) => f.endsWith(".json"))) {
              all[file.slice(0, -".json".length)] = JSON.parse(readFileSync(join(feedbackDir, file), "utf8"));
            }
          }
          res.end(JSON.stringify(all));
          return;
        }
        if (req.method === "PUT" && id) {
          let body = "";
          req.on("data", (chunk) => (body += chunk));
          req.on("end", () => {
            const { checked, approved, comment } = JSON.parse(body) as { checked: boolean; approved: boolean; comment: string };
            mkdirSync(feedbackDir, { recursive: true });
            const record = {
              checked: Boolean(checked),
              approved: Boolean(approved),
              comment: String(comment ?? ""),
              updatedAt: new Date().toISOString(),
            };
            writeFileSync(join(feedbackDir, `${id}.json`), JSON.stringify(record, null, 2) + "\n");
            res.end(JSON.stringify(record));
          });
          return;
        }
        res.statusCode = 405;
        res.end('{"error":"method not allowed"}');
      });
    },
  };
}

// Dev-only preview app (spec 072, US1). It is not part of the subject's build: `npm run build` bundles
// src/index.ts only. `npm run preview:build` checks that the playground itself bundles.
export default defineConfig({
  root: here,
  plugins: [react(), feedbackStore()],
  // The app's global styles and translation table are read from the sibling app repo so the playground
  // looks and reads exactly like the site.
  server: { fs: { allow: [resolve(here, ".."), resolve(here, "../../../app")] } },
  build: { outDir: resolve(here, "dist"), emptyOutDir: true },
});
