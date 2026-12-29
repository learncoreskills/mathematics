/* global process, console, setTimeout */
// Finishes activities one at a time: one fresh Claude session builds it, gate.mjs checks it, a second session reviews
// it, then this script commits it. The script does all the bookkeeping, so it costs no tokens.
// Unless --no-push, it publishes to the site every few finished activities, improves its own instructions and reports each step on Discord.
// Each world's games are designed together first (plan.mjs); `--plan` only plans all worlds and writes worlds/*.md.
//   node scripts/finish/run.mjs [--plan] [--count 10] [--hours 6] [--id <activity>] [--model sonnet] [--status] [--no-push]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { due, fullCheck, npm, ship, unshipped, DEPLOY_EVERY } from "./deploy.mjs";
import { gate } from "./gate.mjs";
import { activityDir, activityIds, catalogueIndex, git, GRADES, node, readText, run, changedFiles, ROOT, TOPICS } from "./lib.mjs";
import { notify } from "./notify.mjs";
import { planNote, planWorld, writeLists } from "./plan.mjs";
import { lessons, retro, RETRO_EVERY } from "./retro.mjs";

const DIR = path.join(ROOT, "scripts/finish");
const LEDGER = path.join(DIR, "ledger.json");
const REPORT = path.join(DIR, "REPORT.md");
const STOP = path.join(DIR, "STOP");
const LOCK = path.join(os.tmpdir(), "lcs-finish.lock");
const MAX_REPAIRS = 3;
const MAX_TRIES = 2;
const CURRENT = path.join(DIR, "current.json"); // the activity in progress, to recover after a crash or reboot

const args = process.argv.slice(2);
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const model = flag("--model", "sonnet");
const selftest = args.includes("--selftest");
const count = Number(flag("--count", "1000"));
const deadline = Date.now() + Number(flag("--hours", "876000")) * 3_600_000;

const ledger = fs.existsSync(LEDGER) ? JSON.parse(fs.readFileSync(LEDGER, "utf8")) : {};
const today = () => new Date().toLocaleDateString("sv-SE");
const log = (msg) => console.log(`${new Date().toTimeString().slice(0, 8)} ${msg}`);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Grade by grade, world by world, in skill order; a finished or blocked activity never comes back. */
function queue() {
  const index = catalogueIndex();
  const key = (id) => {
    const e = index.get(id);
    return e ? `${GRADES.indexOf(e.grade)}|${e.topic}|${String(e.order).padStart(4, "0")}|${id}` : `9|${id}`;
  };
  return activityIds()
    .filter((id) => !["done", "blocked"].includes(ledger[id]?.status))
    .sort((a, b) => (ledger[a]?.tries ?? 0) - (ledger[b]?.tries ?? 0) || key(a).localeCompare(key(b)));
}

function report() {
  const all = activityIds();
  const index = catalogueIndex();
  const by = (status) => Object.entries(ledger).filter(([, e]) => e.status === status);
  const rows = GRADES.map((g) => {
    const ids = all.filter((id) => index.get(id)?.grade === g);
    return `| ${g} | ${ids.filter((id) => ledger[id]?.status === "done").length} | ${ids.length} |`;
  });
  const done = by("done").sort(([, a], [, b]) => b.date.localeCompare(a.date));
  const tokens = done.reduce((s, [, e]) => s + e.tokens, 0);
  writeLists(ledger);
  fs.writeFileSync(
    REPORT,
    [
      "# Finishing the maths syllabus",
      "",
      `**${done.length} of ${all.length}** activities finished (${done.length ? Math.round(tokens / done.length / 1000) : 0}k output+fresh input tokens each on average).`,
      "",
      "| Grade | Done | Total |",
      "|---|---|---|",
      ...rows,
      "",
      "## Needs you",
      ...by("blocked").map(([id, e]) => `- \`${id}\`: ${e.note}`),
      "",
      "## Finished, newest first",
      ...done.slice(0, 100).map(([id, e]) => `- ${e.date} \`${id}\`: ${e.note}`),
      "",
    ].join("\n"),
  );
}

const save = () => {
  fs.writeFileSync(LEDGER, `${JSON.stringify(ledger, null, 1)}\n`);
  report();
};

/** One Claude call. Waits out usage limits; the work on disk stays, so the same step is simply retried. */
async function claude(prompt, extra, spent) {
  if (selftest) return { session_id: "selftest", result: extra.includes("--tools") ? '{"pass": true}' : "SUMMARY: selftest" };
  for (;;) {
    const r = run("claude", ["-p", "--output-format", "json", "--model", model, ...LEAN, ...extra], { input: prompt, timeout: 45 * 60_000 });
    let out;
    try {
      out = JSON.parse(r.stdout);
    } catch {
      out = { is_error: true, result: r.out };
    }
    const u = out.usage ?? {};
    spent.tokens += (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.output_tokens ?? 0);
    spent.reread = (spent.reread ?? 0) + (u.cache_read_input_tokens ?? 0);
    spent.turns = (spent.turns ?? 0) + (out.num_turns ?? 0);
    if (!out.is_error) return out;
    if (!/usage limit|rate limit|hit your .*limit|limit (will )?reset|credit|quota|overloaded/i.test(String(out.result))) throw new Error(String(out.result).slice(0, 500));
    if (Date.now() + 30 * 60_000 > deadline || fs.existsSync(STOP)) throw new Error("usage limit");
    log("usage limit: waiting 30 minutes");
    await sleep(30 * 60_000);
  }
}

// No connectors, skills or unused tools: they cost ~20k tokens on every turn of every session.
const LEAN = ["--strict-mcp-config", "--disable-slash-commands"];
const BUILD_TOOLS = ["--permission-mode", "acceptEdits", "--tools", "Read,Edit,Write,Glob,Grep"];

function dossier(id) {
  const r = node("scripts/finish/probe.mjs", ["--dossier", id]);
  if (!r.ok) throw new Error(`dossier failed: ${r.out.slice(-500)}`);
  return r.stdout;
}

function review(text) {
  const match = String(text).match(/\{[\s\S]*\}/);
  return match ? JSON.parse(match[0]) : { pass: false, problems: ["the reviewer gave no verdict"] };
}

/** Brings back the work of an earlier attempt that never got its verdict, when it still applies cleanly. */
function salvage(id) {
  const line = git("stash", "list", "--format=%gd %gs").stdout.split("\n").find((l) => l.endsWith(`finish: unfinished ${id}`));
  if (!line || ledger[id]) return false;
  const ref = line.split(" ")[0];
  if (git("stash", "apply", "-q", ref).ok) {
    git("stash", "drop", "-q", ref);
    return true;
  }
  // it clashes with later work: put the tree back as it was (it was clean) and build afresh
  git("reset", "-q");
  git("checkout", "-q", "HEAD", "--", ".");
  git("clean", "-fdq", "--", "islands", "shared", "catalogue");
  return false;
}

async function finish(id, spent) {
  const before = path.join(os.tmpdir(), `finish-before-${process.pid}.json`);
  const probed = node("scripts/finish/probe.mjs", ["--all", before]);
  if (!probed.ok) throw new Error(`cannot read the activities: ${probed.out.slice(-500)}`);

  const guide = ["GUIDE.md", "ENGINE.md"].map((f) => fs.readFileSync(path.join(DIR, f), "utf8")).join("\n") + `\n${lessons()}`;
  const rejections = [];
  const earlier = !selftest && salvage(id) ? "\nAn earlier attempt's work is already in the files. Review it and complete it instead of starting over.\n" : "";
  let answer = await claude(`${guide}${earlier}\n## Activity: ${id}\n${dossier(id)}${planNote(id)}`, BUILD_TOOLS, spent);
  const resume = (text) => claude(text, [...BUILD_TOOLS, "--resume", answer.session_id], spent);
  let problems = [];
  let summary = "";
  const keepSummary = () => {
    const text = String(answer.result);
    if (text.includes("SUMMARY:")) summary = text.split("SUMMARY:").pop().trim().slice(0, 900);
  };
  keepSummary();
  for (let round = 0; round <= MAX_REPAIRS; round++) {
    if (round > 0) answer = await resume(`Not finished. Fix all of this, then stop. End again with the SUMMARY block describing the whole game (not this repair):\n\n${problems.join("\n\n")}`);
    keepSummary();
    if (String(answer.result).trim().startsWith("BLOCKED:")) return { status: "blocked", note: String(answer.result).trim().slice(8).trim(), rejections };

    // the stand-in gate fails once, so the repair round is exercised too
    problems = selftest ? (round === 0 ? ["selftest"] : []) : gate(id, before);
    if (problems.length) {
      rejections.push(`checks: ${problems[0].slice(0, 200)}`);
      log(`  gate: ${problems.length} problem(s): ${problems[0].split("\n")[0]}`);
      continue;
    }
    const verdict = review(
      (await claude(`${fs.readFileSync(path.join(DIR, "REVIEW.md"), "utf8")}\n## Activity: ${id}\n${dossier(id)}${planNote(id)}`, ["--tools", ""], spent)).result,
    );
    if (verdict.pass) {
      return { status: "done", note: summary.replace(/\s+/g, " "), summary, rejections };
    }
    problems = verdict.problems;
    rejections.push(`review: ${problems[0].slice(0, 200)}`);
    log(`  review: ${problems[0]}`);
  }
  return { status: "failed", note: problems.join(" / ").replace(/\s+/g, " ").slice(0, 300), rejections };
}

/** Designs a world's games the first time one of its activities comes up. */
async function plan(topic) {
  const added = await planWorld(topic, ledger, claude, { tokens: 0 });
  if (!added) return 0;
  report();
  commit(`docs(worlds): plan ${added} games of ${TOPICS[topic]}`);
  log(`planned ${added} games: ${TOPICS[topic]}`);
  return added;
}

/** Plans every world, the one being built first. */
async function planAll() {
  const index = catalogueIndex();
  const next = index.get(queue()[0])?.topic;
  let added = 0;
  for (const topic of [next, ...Object.keys(TOPICS).filter((t) => t !== next)].filter(Boolean)) {
    if (fs.existsSync(STOP)) break;
    added += await plan(topic);
  }
  return added;
}

/** Keeps unfinished work recoverable (`git stash list`) instead of deleting it. */
const shelve = (id) => {
  if (changedFiles().length) git("stash", "push", "--include-untracked", "-m", `finish: unfinished ${id}`);
};

const commit = (message) => {
  git("add", "-A");
  const r = git("commit", "-q", "-m", message, "-m", "Co-Authored-By: Claude Code <noreply@anthropic.com>");
  if (!r.ok) throw new Error(`commit failed: ${r.out}`);
};

function lock() {
  try {
    process.kill(Number(fs.readFileSync(LOCK, "utf8")), 0);
    return false; // another run is alive
  } catch {
    fs.writeFileSync(LOCK, String(process.pid));
    return true;
  }
}

const label = (id) => JSON.parse(readText(`${activityDir(id)}/strings.en.json`)).label;

async function announce(id, result, minutes) {
  const index = catalogueIndex();
  const entry = index.get(id);
  const where = entry ? `${entry.grade === "K" ? "Kindergarten" : `Grade ${entry.grade.slice(1)}`} · ${TOPICS[entry.topic] ?? entry.topic}` : "not in the syllabus";
  const skill = entry?.skills[0]?.title ?? "";
  const all = activityIds();
  const finished = Object.values(ledger).filter((e) => e.status === "done").length;
  if (result.status !== "done") {
    if (result.status === "blocked") await notify(`⛔ **Needs you: ${label(id)}** (${where})\nI could not finish it: ${result.note.slice(0, 600)}\nNothing changed on the site. I moved on to the next activity.`);
    return;
  }
  const fixes = result.rejections.length ? `Sent back ${result.rejections.length} time(s) before it passed.` : "Passed on the first try.";
  await notify(
    `✅ **Finished: ${label(id)}** (${where})\nSkill: ${skill}\n\n${result.summary}\n\n${fixes} It plays through, is not a copy of another activity, and the independent review approved it.\nProgress: ${finished} of ${all.length} · took ${minutes} min · ${args.includes("--no-push") ? `${unshipped().length} waiting to be published (publishing is off).` : `${Math.max(0, DEPLOY_EVERY - unshipped().length)} more until the next deploy.`}`,
  );
}

let heldAt = 0; // after a failed deploy, wait for another batch before the long check runs again

/** Full check, one repair attempt if it fails, then push. */
async function deploy() {
  log("full check before deploy ...");
  const names = unshipped().map((u) => label(u.id));
  let problem = fullCheck();
  if (problem) {
    log("  full check failed, trying a repair");
    await claude(`The full check of this repository fails after recent activity work. Fix the cause without weakening any test or check, then stop. Edit only islands/, shared/ or catalogue/.\n\n${problem}`, BUILD_TOOLS, { tokens: 0 });
    problem = fullCheck();
    if (!problem && changedFiles().length) commit("fix(finish): repair the full check before deploy");
  }
  if (problem) shelve("deploy repair");
  problem = problem ? problem.split("\n")[0] : await ship(names);
  if (problem) await notify(`⚠️ **Deploy on hold**: ${names.length} finished activities are not on the website yet. Reason: ${problem} I will try again after ${DEPLOY_EVERY} more activities.`);
  heldAt = problem ? names.length : 0;
  log(problem ? `deploy on hold: ${problem}` : "deployed");
}

async function deployIfDue() {
  if (!due() || (heldAt && unshipped().length < heldAt + DEPLOY_EVERY)) return;
  try {
    await deploy();
  } catch (error) {
    shelve("deploy repair");
    heldAt = unshipped().length;
    log(`deploy postponed: ${error.message}`);
  }
}

/**
 * Half-done work from an interruption is shelved at once. Other uncommitted changes may be the owner's: wait while
 * they are being edited, then set them aside (recoverable) after an hour of silence and carry on.
 */
async function recover() {
  if (fs.existsSync(CURRENT)) {
    shelve(JSON.parse(fs.readFileSync(CURRENT, "utf8")).id);
    fs.rmSync(CURRENT);
  }
  const since = Date.now();
  const touched = (file) => (fs.existsSync(path.join(ROOT, file)) ? fs.statSync(path.join(ROOT, file)).mtimeMs : since);
  while (changedFiles().length) {
    if (fs.existsSync(STOP) || Date.now() > deadline) return false;
    if (Date.now() - Math.max(...changedFiles().map(touched)) > 60 * 60_000) {
      shelve("uncommitted changes");
      await notify("📥 **I set some unsaved changes aside** so I could keep working. They were untouched for an hour. Nothing is lost: `git stash list` in the mathematics folder shows them.");
    } else await sleep(10 * 60_000);
  }
  return true;
}

// What the repair session may change. The checks, the review rules and the publishing step stay out of its reach.
const REPAIRABLE = /^(islands|shared|catalogue)\/|^scripts\/finish\/(run\.mjs|lib\.mjs|probe\.mjs|plan\.mjs|GUIDE\.md)$/;

/** Repeated errors: let a session find the cause and fix it; keep the fix only if the basics still work. */
async function repair(problem) {
  await claude(
    `The unattended pipeline in scripts/finish (read run.mjs) keeps failing with the error below. Find the cause and fix it, without weakening any test or check. You may edit islands/, shared/, catalogue/, scripts/finish/{run,lib,probe,plan}.mjs and GUIDE.md. If the cause is outside the repository (network, login, disk), change nothing and explain it in two plain sentences.\n\n${problem}`,
    BUILD_TOOLS,
    { tokens: 0 },
  );
  const files = changedFiles();
  if (!files.length) {
    await notify("🩺 I looked into repeated errors and found nothing to change in the code, so the cause is probably outside it (network, login or disk). I will keep retrying.");
    return false;
  }
  const scripts = files.filter((f) => f.startsWith("scripts/"));
  const healthy =
    files.every((f) => REPAIRABLE.test(f)) &&
    node("node_modules/eslint/bin/eslint.js", ["scripts/finish"]).ok &&
    node("node_modules/typescript/bin/tsc", ["--noEmit"]).ok &&
    node("scripts/finish/run.mjs", ["--selftest"]).ok &&
    node("scripts/finish/probe.mjs", ["--all", path.join(os.tmpdir(), "finish-repair.json")]).ok &&
    (!files.some((f) => f.startsWith("shared/")) || node("node_modules/vitest/vitest.mjs", ["run", "shared"]).ok);
  if (!healthy) {
    shelve("rejected repair");
    await notify("🩺 I tried to repair repeated errors, but the repair did not pass its checks, so I discarded it. I will keep retrying.");
    return false;
  }
  commit("fix(finish): repair after repeated errors");
  await notify("🩺 **I repaired a problem in my own process** after repeated errors, checked it, and I am carrying on.");
  return scripts.length > 0; // new script code needs a fresh process
}

async function main() {
  if (args.includes("--status")) {
    report();
    console.log(fs.readFileSync(REPORT, "utf8").split("## Finished")[0]);
    return 0;
  }
  if (selftest) {
    const result = await finish(queue()[0], { tokens: 0 });
    console.log(result.status === "done" ? "selftest OK" : `selftest FAILED: ${result.status}`);
    return result.status === "done" ? 0 : 1;
  }
  if (fs.existsSync(STOP)) return log(`stopped: delete ${STOP} to run`), 0;
  if (!lock()) return log("another run is active"), 0;
  try {
    if (!(await recover())) return 0;
    let added = 0;
    try {
      added = await planAll();
    } catch (error) {
      log(`planning postponed: ${error.message}`); // building goes on; the next start plans the rest
    }
    if (added) await notify(`🗺️ **Every world is now planned before it is built** (${added} games)\nI design all games of a world together, so no two repeat each other. The list, world by world, is in the mathematics folder under \`worlds/\`.`);
    if (args.includes("--plan")) return 0;
    const only = flag("--id");
    let finished = 0;
    let errors = 0;
    const canPush = !args.includes("--no-push");
    for (const id of only ? [only] : queue()) {
      if (finished >= count || Date.now() > deadline || fs.existsSync(STOP)) break;
      if (canPush) await deployIfDue();
      fs.writeFileSync(CURRENT, JSON.stringify({ id }));
      const started = Date.now();
      log(`${id} ...`);
      const spent = { tokens: 0 };
      let result;
      try {
        result = await finish(id, spent);
        errors = 0;
      } catch (error) {
        shelve(id);
        fs.rmSync(CURRENT, { force: true });
        log(`  error: ${error.message}`);
        if (error.message === "usage limit") break;
        errors++;
        if (errors === 3 || errors % 10 === 0) {
          await notify(`⚠️ **${errors} errors in a row** (last: ${error.message.slice(0, 300)}). I am trying to fix it and will keep going.`);
          try {
            // the task starts a fresh process within 30 minutes, with the repaired code
            if (await repair(error.message)) break;
          } catch (failure) {
            shelve("unfinished repair");
            log(`  repair failed: ${failure.message}`);
          }
        }
        await sleep(Math.min(errors * 2, 30) * 60_000);
        continue;
      }
      const tries = (ledger[id]?.tries ?? 0) + 1;
      if (result.status !== "done") shelve(id);
      if (result.status === "failed" && tries >= MAX_TRIES) result.status = "blocked";
      const minutes = Math.round((Date.now() - started) / 60_000);
      const { summary, ...kept } = result;
      ledger[id] = { ...kept, tries, minutes, turns: spent.turns, reread: spent.reread, date: today(), tokens: (ledger[id]?.tokens ?? 0) + spent.tokens };
      save();
      commit(result.status === "done" ? `feat(activity): finish ${id}` : `chore(finish): ${id} ${result.status}`);
      fs.rmSync(CURRENT, { force: true });
      log(`  ${result.status} (${Math.round(spent.tokens / 1000)}k tokens)`);
      if (result.status === "done") finished++;
      await announce(id, { ...result, summary }, minutes);
      if (Object.keys(ledger).length % RETRO_EVERY === 0) {
        try {
          const message = await retro(ledger, claude, { tokens: 0 });
          if (message) {
            commit("chore(finish): update lessons from recent results");
            await notify(`🔧 **I changed how I work**\n${message}`);
          }
        } catch (error) {
          log(`  retro skipped: ${error.message}`);
        }
      }
    }
    if (canPush && !fs.existsSync(STOP)) await deployIfDue();
    log(`${finished} activities finished`);
    if (finished) {
      const built = npm("build");
      log(built.ok ? "build: OK" : `build: FAILED\n${built.out.slice(-2000)}`);
      return built.ok ? 0 : 1;
    }
    return 0;
  } finally {
    fs.rmSync(LOCK, { force: true });
  }
}

try {
  process.exit(await main());
} catch (error) {
  log(`crashed: ${error.stack}`);
  await notify(`⚠️ **Something unexpected broke** (${String(error.message).slice(0, 300)}). I restart by myself within 30 minutes.`);
  process.exit(1);
}
