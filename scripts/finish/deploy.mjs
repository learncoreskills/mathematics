/* global process, console, fetch, AbortSignal, setTimeout, Buffer */
// Sends finished activities live: full check, push the source, publish the build to the site repository, then
// confirm the live site serves it. Publishing from here does not depend on GitHub Actions minutes.
//   node scripts/finish/deploy.mjs            # deploy now
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { activityDir, activityIds, git, readText, run, ROOT } from "./lib.mjs";
import { notify, secret } from "./notify.mjs";

export const DEPLOY_EVERY = 5;
const SITE = path.resolve(ROOT, "../../distrib");
const LIVE = "https://learncoreskills.com";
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

/** Copies the build over the site repository's mathematics folder, touching nothing else there. */
function publish(sha) {
  const site = (...args) => run("git", args, { cwd: SITE, env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } });
  if (site("status", "--porcelain").stdout.trim()) return "the site folder (distrib) has uncommitted changes";
  if (!site("pull", "-q", "--ff-only", "origin", "main").ok) return "could not update the site folder (distrib) from GitHub";
  // Every build names its bundles anew. A page that still wants an old one reloads and gets the new list.
  fs.rmSync(path.join(SITE, "subjects/mathematics/bundles"), { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, "dist"), path.join(SITE, "subjects/mathematics"), { recursive: true });
  const index = path.join(SITE, "subjects/index.json");
  const merged = run(process.execPath, ["scripts/buildSubjectsIndex.ts", index, "dist/manifest.json", index]);
  if (!merged.ok) return "could not update the site's list of subjects";
  site("add", "--", "subjects/mathematics", "subjects/index.json");
  if (site("diff", "--cached", "--quiet").ok) return undefined; // the site already has this build
  if (!site("commit", "-q", "-m", `Deploy learncoreskills/mathematics@${sha}`).ok) return "could not commit the site update";
  return site("push", "-q", "origin", "HEAD:main").ok ? undefined : "GitHub refused the site update";
}

async function isLive() {
  const normal = (text) => text.replace(/\r\n/g, "\n");
  // The core names every other bundle, so when it is served the whole build is.
  const { coreUrl } = JSON.parse(readText("dist/manifest.json"));
  const wanted = normal(readText(`dist/bundles/${coreUrl.split("/").pop()}`));
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      const res = await fetch(`${LIVE}${coreUrl}?check=${Date.now()}`, { signal: AbortSignal.timeout(30_000) });
      if (res.ok && normal(await res.text()) === wanted) return true;
    } catch {
      // not reachable yet: try again
    }
    await new Promise((resolve) => setTimeout(resolve, 30_000));
  }
  return false;
}

/** Deploys what was just checked and built. Returns a plain-language reason when it could not. */
export async function ship(labels) {
  const waiting = unshipped().map((u) => u.id);
  if (!git(...auth(), "pull", "-q", "--rebase", "origin", "main").ok) {
    git("rebase", "--abort");
    return "could not merge the latest changes from GitHub";
  }
  if (!git(...auth(), "push", "-q", "origin", "HEAD:main").ok) return "GitHub refused the source push";
  const problem = publish(git("rev-parse", "HEAD").stdout.trim());
  if (problem) return problem;
  // published: never republish (and re-check) the same batch just because the site is slow to update
  fs.writeFileSync(STATE, JSON.stringify([...shipped(), ...waiting]));
  const list = labels.map((l) => `• ${l}`).join("\n");
  await notify(`📦 **Publishing ${labels.length} finished activities**\n${list}\nAll checks passed. I am now waiting for the website to show them.`);
  const live = await isLive();
  await notify(
    live
      ? `🚀 **Live on learncoreskills.com**: ${labels.length} activities are playable.\n${list}`
      : "⚠️ **Published, but the website still shows the old version** after 15 minutes. It may only be slow; I will check again with the next deploy.",
  );
  return undefined;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const labels = unshipped().map(({ id }) => JSON.parse(readText(`${activityDir(id)}/strings.en.json`)).label);
  const problem = fullCheck() ?? (await ship(labels));
  console.log(problem ?? "deployed");
  process.exit(problem ? 1 : 0);
}
