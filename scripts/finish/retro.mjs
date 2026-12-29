// Every few activities the pipeline looks at its own results and rewrites the lessons given to the builder.
// The model only proposes text: it cannot touch the checks that judge its work.
import fs from "node:fs";
import path from "node:path";

import { ROOT } from "./lib.mjs";

export const RETRO_EVERY = 10;
export const LESSONS = path.join(ROOT, "scripts/finish/LESSONS.md");

export const lessons = () => (fs.existsSync(LESSONS) ? fs.readFileSync(LESSONS, "utf8") : "");

export async function retro(ledger, claude, spent) {
  const recent = Object.entries(ledger)
    .slice(-RETRO_EVERY)
    .map(([id, e]) => ({ id, status: e.status, tokens: e.tokens, turns: e.turns, reread: e.reread, minutes: e.minutes, rejections: e.rejections }));
  const prompt = `You improve an automated pipeline where one AI session rebuilds a children's maths game, scripts check it, and a second session reviews it.
The builder can only Read, Edit, Write, Glob and Grep: it cannot run commands, scripts, tests or a browser, so never ask it to. The script runs all checks.
Goal: fewer rejections and fewer tokens per activity, with no loss of quality.
Current lessons given to the builder:\n${lessons() || "(none)"}\nLast results:\n${JSON.stringify(recent)}
Reply with JSON only: {"lessons": ["at most 12 short, general, concrete instructions, replacing the current list"], "message": "3-5 plain sentences for the owner: what you learned and what changes now"}.
If nothing should change, reply {"lessons": null, "message": ""}.`;
  const match = String((await claude(prompt, ["--tools", ""], spent)).result).match(/\{[\s\S]*\}/);
  const out = match ? JSON.parse(match[0]) : {};
  if (!Array.isArray(out.lessons) || !out.lessons.length) return undefined;
  fs.writeFileSync(LESSONS, `# Lessons learned (rewritten by the pipeline)\n\n${out.lessons.slice(0, 12).map((l) => `- ${l}`).join("\n")}\n`);
  return out.message;
}
