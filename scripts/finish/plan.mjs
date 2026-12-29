// Designs the games of a whole world together, BEFORE any is built, so no two are alike.
// plan/<TOPIC>.json holds the plan; worlds/<World>.md is the readable list (rewritten from plan + ledger).
import fs from "node:fs";
import path from "node:path";

import { activityDir, activityIds, catalogueIndex, readText, similarity, GRADES, TOPICS, ROOT } from "./lib.mjs";

const PLANS = path.join(ROOT, "scripts/finish/plan");
const LISTS = path.join(ROOT, "worlds");
const CHUNK = 50;
const FIXES = 2;
const GRADE_NAME = (g) => (g === "K" ? "Kindergarten" : `Grade ${g.slice(1)}`);
const FILLER = new Set(["a", "an", "the", "of", "to", "by", "in", "on", "and", "or", "with", "from", "that", "which", "its", "it", "is", "are"]);

const planFile = (topic) => path.join(PLANS, `${topic}.json`);
export const loadPlan = (topic) => (fs.existsSync(planFile(topic)) ? JSON.parse(fs.readFileSync(planFile(topic), "utf8")) : {});
const savePlan = (topic, plan) => {
  fs.mkdirSync(PLANS, { recursive: true });
  fs.writeFileSync(planFile(topic), `${JSON.stringify(plan, null, 1)}\n`);
};

/** The activities of one world in teaching order. */
function worldActivities(topic) {
  const index = catalogueIndex();
  return activityIds()
    .filter((id) => index.get(id)?.topic === topic)
    .map((id) => ({ id, ...index.get(id) }))
    .sort((a, b) => GRADES.indexOf(a.grade) - GRADES.indexOf(b.grade) || a.order - b.order || a.id.localeCompare(b.id));
}

const words = (key) => String(key).toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w && !FILLER.has(w));

/** ids of `plan` whose key says the same as an earlier one: word for word anywhere, or nearly so within one grade. */
export function clashes(plan, grades) {
  const seen = [];
  const out = [];
  for (const [id, game] of Object.entries(plan)) {
    const mine = [...new Set(words(game.key))];
    const twin = seen.find((o) => similarity(mine, o.words) >= (grades.get(id) === grades.get(o.id) ? 0.75 : 1));
    if (twin) out.push({ id, with: twin.id });
    else seen.push({ id, words: mine });
  }
  return out;
}

const RULES = `You design the mini-games of one world in a children's maths app, all together, so that every one is a different game.
Each activity practises its catalogue skill at its grade. It is an interactive game, not a quiz: the child builds, places, sorts, orders, hops, sets, catches, shares, measures, repairs, predicts, invents...
Two games are THE SAME when the child does the same thing to answer the same question, even with other objects, sounds, themes or bigger numbers. Never plan two the same.
Where several activities practise one skill, give each a different angle: build it, find the mistake, work backwards, fill what is missing, compare two, sort by a rule, choose the tool, invent your own, estimate then check, explain which rule.
It must be buildable as a 2D touch and keyboard screen, and fit the world's theme.
For each activity give:
  "title": short child-facing name, unique
  "play": one plain sentence: what the child sees and does
  "key": 3 to 8 words, theme-free, naming the action and what must be worked out (e.g. "repair a wrong beat in alternating row")`;

const json = (text) => {
  const match = String(text).match(/\{[\s\S]*\}/);
  if (!match) throw new Error("the planner gave no plan");
  return JSON.parse(match[0]);
};

/** Plans every activity of the world that has no plan yet. Returns how many were added. */
export async function planWorld(topic, ledger, claude, spent) {
  const all = worldActivities(topic);
  const plan = loadPlan(topic);
  const grades = new Map(all.map((a) => [a.id, a.grade]));
  const missing = all.filter((a) => !plan[a.id]);
  if (!missing.length) return 0;

  const describe = (a) => {
    const built = ledger[a.id]?.status === "done" ? ` | ALREADY BUILT, describe it as it is: ${ledger[a.id].note.slice(0, 350)}` : "";
    const label = JSON.parse(readText(`${activityDir(a.id)}/strings.en.json`)).label;
    return `${a.id} | ${GRADE_NAME(a.grade)} | ${label} | ${a.skills.map((s) => `${s.title}: ${s.description.slice(0, 160)}`).join(" ; ")}${built}`;
  };
  const planned = () => Object.entries(plan).map(([id, g]) => `${id} | ${grades.get(id)} | ${g.key}`).join("\n") || "(none)";
  const ask = async (rows, extra = "") => {
    const prompt = `${RULES}\n\nWorld: ${TOPICS[topic]}\n\nAlready planned in this world (stay different from all of these):\n${planned()}\n${extra}\nPlan these activities (id | grade | current name | skill):\n${rows.map(describe).join("\n")}\n\nReply with JSON only: {"<id>": {"title": "", "play": "", "key": ""}, ...} with every id above.`;
    const answer = json((await claude(prompt, ["--tools", ""], spent)).result);
    for (const { id } of rows) {
      const g = answer[id];
      if (g?.title && g.play && g.key) plan[id] = { title: g.title, play: g.play, key: g.key };
    }
  };
  const redo = async (ids, why) => {
    const old = Object.fromEntries(ids.map((id) => [id, plan[id]]));
    ids.forEach((id) => delete plan[id]);
    await ask(all.filter((a) => ids.includes(a.id)), `\n${why}\n`);
    for (const id of ids) plan[id] ??= old[id];
  };

  for (let i = 0; i < missing.length; i += CHUNK) await ask(missing.slice(i, i + CHUNK));
  const unplanned = all.filter((a) => !plan[a.id]);
  if (unplanned.length) await ask(unplanned.slice(0, CHUNK));

  // a second look over the whole world, for games that differ in words but not for a child
  const fresh = new Set(missing.map((a) => a.id).filter((id) => ledger[id]?.status !== "done"));
  const audit = `Below are the planned games of one world (id | grade | what the child does). Find games a child would feel are the same as another one in the list.
Reply with JSON only: {"same": [{"id": "the one to redesign", "as": "the one it copies"}]}, empty when all differ.\n${Object.entries(plan).map(([id, g]) => `${id} | ${grades.get(id)} | ${g.play}`).join("\n")}`;
  const found = (json((await claude(audit, ["--tools", ""], spent)).result).same ?? []).filter((s) => fresh.has(s.id) && plan[s.as]);
  if (found.length) await redo(found.map((s) => s.id).slice(0, CHUNK), `These were too close to others and must be designed differently:\n${found.map((s) => `${s.id} copied ${s.as}`).join("\n")}`);

  for (let round = 0; round < FIXES; round++) {
    const bad = clashes(plan, grades).filter((c) => fresh.has(c.id));
    if (!bad.length) break;
    await redo(bad.map((c) => c.id).slice(0, CHUNK), `These had the same key as another game and must be designed differently:\n${bad.map((c) => `${c.id} = ${c.with}`).join("\n")}`);
  }
  savePlan(topic, plan);
  return missing.length;
}

/** What the builder and reviewer are told about one activity's planned game. */
export function planNote(id) {
  const topic = catalogueIndex().get(id)?.topic;
  const plan = topic ? loadPlan(topic) : {};
  if (!plan[id]) return "";
  const all = worldActivities(topic);
  const at = all.findIndex((a) => a.id === id);
  const near = all.slice(Math.max(0, at - 8), at + 9).filter((a) => a.id !== id && plan[a.id]);
  return `\n## Planned game for this activity\n${JSON.stringify(plan[id])}\nBuild this game. You may improve it, but it must stay clear of these neighbours, planned for other activities:\n${near.map((a) => `- ${a.id}: ${plan[a.id].key}`).join("\n")}\n`;
}

const slug = (topic) => TOPICS[topic].split(", ")[1].replace(/ /g, "-");

/** Rewrites the readable lists: one page per world and an overview. */
export function writeLists(ledger) {
  const overview = [];
  for (const topic of Object.keys(TOPICS)) {
    const plan = loadPlan(topic);
    const all = worldActivities(topic);
    const done = all.filter((a) => ledger[a.id]?.status === "done").length;
    const planned = all.filter((a) => plan[a.id]).length;
    const link = planned ? `[${TOPICS[topic].split(", ")[1]}](${slug(topic)}.md)` : TOPICS[topic].split(", ")[1];
    overview.push(`| ${link} | ${TOPICS[topic].split(", ")[0]} | ${all.length} | ${planned} | ${done} |`);
    if (!planned) continue;
    const page = [`# ${TOPICS[topic]}`, "", "✅ = built and live or waiting for the next deploy; the others are the plan."];
    for (const grade of GRADES) {
      const rows = all.filter((a) => a.grade === grade && plan[a.id]);
      if (!rows.length) continue;
      page.push("", `## ${GRADE_NAME(grade)}`, "", "| | Game | What the child does | Skill |", "|---|---|---|---|");
      for (const a of rows) {
        const cell = (t) => String(t).replace(/\|/g, "/").replace(/\s+/g, " ");
        page.push(`| ${ledger[a.id]?.status === "done" ? "✅" : ""} | ${cell(plan[a.id].title)} | ${cell(plan[a.id].play)} | ${cell(a.skills[0].title)} |`);
      }
    }
    fs.mkdirSync(LISTS, { recursive: true });
    fs.writeFileSync(path.join(LISTS, `${slug(topic)}.md`), `${page.join("\n")}\n`);
  }
  fs.mkdirSync(LISTS, { recursive: true });
  fs.writeFileSync(path.join(LISTS, "README.md"), `# Worlds and their games\n\nEvery game of a world is designed together before it is built, so none repeats another.\n\n| World | Subject | Activities | Planned | Built |\n|---|---|---|---|---|\n${overview.join("\n")}\n`);
}
