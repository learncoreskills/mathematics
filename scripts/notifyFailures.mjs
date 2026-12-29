/* global process, console, fetch */
// Posts failed tests to Discord, naming the activity and the commit.
//   node scripts/notifyFailures.mjs <vitest-json-report>...      needs DISCORD_WEBHOOK_URL
import { existsSync, readFileSync } from "node:fs";

const failed = new Set();
for (const file of process.argv.slice(2).filter((f) => existsSync(f))) {
  for (const suite of JSON.parse(readFileSync(file, "utf8")).testResults ?? []) {
    const folder = /activities\/([^/]+)\//.exec(suite.name.replaceAll("\\", "/"))?.[1];
    const bad = (suite.assertionResults ?? []).filter((a) => a.status === "failed");
    for (const a of bad) failed.add(folder ?? a.ancestorTitles?.[1] ?? a.ancestorTitles?.[0] ?? suite.name);
    if (!bad.length && suite.status === "failed") failed.add(folder ?? suite.name.split("/").slice(-2).join("/"));
  }
}
const names = [...failed];
const { GITHUB_REPOSITORY: repo = "local", GITHUB_SHA: sha = "", GITHUB_RUN_ID: run = "", DISCORD_WEBHOOK_URL: url } = process.env;
const content = [
  `❌ **${repo}** tests failed at commit \`${sha.slice(0, 7)}\``,
  names.length ? names.slice(0, 25).map((n) => `• ${n}`).join("\n") : "No test report: a step failed before or after the tests (coverage, build or setup).",
  names.length > 25 ? `…and ${names.length - 25} more` : "",
  `https://github.com/${repo}/actions/runs/${run}`,
].filter(Boolean).join("\n").slice(0, 1900);
if (!url) console.log(`DISCORD_WEBHOOK_URL is not set; message:\n${content}`);
else {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ content, allowed_mentions: { parse: [] } }) });
  console.log(`Discord: ${res.status}`);
}
