/* global process, console, fetch, AbortSignal */
// Friendly Discord messages (webhook in %USERPROFILE%\.lcs\discord-webhook.txt). Best effort: never breaks a run.
//   node scripts/finish/notify.mjs "message"
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const LOG = path.join(process.env.LOCALAPPDATA ?? os.tmpdir(), "lcs-finish-messages.log");

export const secret = (env, file) => {
  const p = path.join(os.homedir(), ".lcs", file);
  return (process.env[env] ?? (fs.existsSync(p) ? fs.readFileSync(p, "utf8") : "")).replace(/^\uFEFF/, "").trim();
};

/** Local paths say nothing to a reader and give away the machine's layout. */
const clean = (text) => text.replace(/\b[A-Za-z]:[\\/]\S*/g, "[path]").slice(0, 1900);

export async function notify(message) {
  const content = clean(message);
  fs.appendFileSync(LOG, `--- ${new Date().toISOString()}\n${content}\n`);
  const url = secret("LCS_DISCORD_WEBHOOK", "discord-webhook.txt");
  if (!url) return false;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content, allowed_mentions: { parse: [] } }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.log(`notify: not sent (HTTP ${res.status})`);
    return res.ok;
  } catch {
    console.log("notify: not sent (network)");
    return false;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) console.log((await notify(process.argv[2])) ? "sent" : "not sent");
