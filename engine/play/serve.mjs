// Dev harness: serves a host page that runs any standalone game exactly as the app will
// (sandboxed iframe + injected CSP + postMessage), and shows every message and the mastery signal it becomes.
// Usage: node engine/play/serve.mjs [port=3100]   then open http://localhost:3100/?game=<id>
import process from "node:process";
import console from "node:console";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { URL, fileURLToPath } from "node:url";

import { gameDirs } from "../../scripts/activityDirs.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const port = Number(process.argv[2] ?? 3100);
const send = (res, code, type, body) => { res.writeHead(code, { "content-type": type, "cache-control": "no-store" }); res.end(body); };

createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  if (url.pathname === "/") return send(res, 200, "text/html; charset=utf-8", readFileSync(join(root, "engine", "play", "index.html")));
  if (url.pathname === "/games.json") return send(res, 200, "application/json", JSON.stringify([...gameDirs(root).keys()]));
  const m = /^\/game\/([a-z0-9-]+)\.html$/.exec(url.pathname);
  const dir = m && gameDirs(root).get(m[1]);
  if (dir) return send(res, 200, "text/html; charset=utf-8", readFileSync(join(root, dir, "game.html")));
  send(res, 404, "text/plain", "not found");
}).listen(port, "127.0.0.1", () => console.log(`Game playground: http://localhost:${port}/`));
