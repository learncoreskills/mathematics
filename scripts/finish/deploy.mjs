/* global process, console, Buffer */
// Sends finished activities live: full check, then push the source. The push builds and deploys the whole site
// (app's CI/CD, on Cloudflare).
//   node scripts/finish/deploy.mjs            # deploy now
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { activityDir, activityIds, git, readText, run } from "./lib.mjs";
import { notify, secret } from "./notify.mjs";

export const DEPLOY_EVERY = 5;
const STATE = path.join(process.env.LOCALAPPDATA ?? os.tmpdir(), "lcs-finish-shipped.json");

export const npm = (script) =>
  process.platform === "win32" ? run("cmd", ["/d", "/c", `npm run ${script}`]) : run("npm", ["run", script]);

function auth() {
  const token = secret("LCS_GITHUB_PAT", "github-pat.txt");
  return token ? ["-c", `http.https://github.com/.extraheader=AUTHORIZATION: basic ${Buffer.from(`x-access-token:${token}`).toString("base64")}`] : [];
}

const shipped = () => (fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, "utf8")) : []);

/** Finished activities that are not on the live site yet, with the day each was finished. */
export function unshipped() {
  const ledger = JSON.parse(readText("scripts/finish/ledger.json"));
  const live = new Set(shipped());
  const existing = new Set(activityIds());
  return Object.entries(ledger)
    .filter(([id, e]) => e.status === "done" && !live.has(id) && existing.has(id))
    .map(([id, e]) => ({ id, date: e.date }));
}

/** Every few activities, and at least once a day when something is waiting. */
export const due = () => {
  const waiting = unshipped();
  const today = new Date().toLocaleDateString("sv-SE");
  return waiting.length >= DEPLOY_EVERY || waiting.some((w) => w.date < today);
};

/** The same steps CI runs; returns the first failure, or nothing. */
export function fullCheck() {
  for (const step of ["lint", "typecheck", "test:full", "build"]) {
    const r = npm(step);
    if (!r.ok) return `npm run ${step} failed:\n${r.out.slice(-6000)}`;
  }
  return undefined;
}

/** Deploys what was just checked and built. Returns a plain-language reason when it could not. */
export async function ship(labels) {
  const waiting = unshipped().map((u) => u.id);
  if (!git(...auth(), "pull", "-q", "--rebase", "origin", "main").ok) {
    git("rebase", "--abort");
    return "could not merge the latest changes from GitHub";
  }
  if (!git(...auth(), "push", "-q", "origin", "HEAD:main").ok) return "GitHub refused the source push";
  fs.writeFileSync(STATE, JSON.stringify([...shipped(), ...waiting]));
  const list = labels.map((l) => `• ${l}`).join("\n");
  await notify(`📦 **Publishing ${labels.length} finished activities**\n${list}\nAll checks passed and the source is pushed. The website updates when the build finishes.`);
  return undefined;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const labels = unshipped().map(({ id }) => JSON.parse(readText(`${activityDir(id)}/strings.en.json`)).label);
  const problem = fullCheck() ?? (await ship(labels));
  console.log(problem ?? "deployed");
  process.exit(problem ? 1 : 0);
}
