/**
 * Renders specs/docs/syllabus-detailed/<level>.md from catalogue/*.json (spec 072, T045).
 * Usage: node --experimental-strip-types scripts/renderSyllabusDocs.ts [outDir]
 * Default outDir: ../../specs/docs/syllabus-detailed. Hand edits to the generated files are overwritten.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import type { CatalogueLevelFile, CatalogueSkill, CatalogueSubject } from "../src/catalogue.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = resolve(process.argv[2] ?? join(root, "..", "..", "specs", "docs", "syllabus-detailed"));
const read = <T>(f: string): T => JSON.parse(readFileSync(join(root, "catalogue", f), "utf8")) as T;

const subject = read<CatalogueSubject>("subject.json");
const cell = (s: string): string => s.replaceAll("|", "\\|").replace(/\r?\n/g, " ");

function activities(skill: CatalogueSkill): string {
  const rows = [...skill.activities].sort((a, b) => a.order - b.order).map((a) => {
    const mark = a.role === "reuse" ? "↺" : a.status === "planned" ? "＋" : "✔";
    const extra = [a.decision, a.regrade ? `[app ${a.regrade}]` : ""].filter(Boolean).join(" ");
    const idea = a.status === "planned" && a.idea?.en ? ` — ${a.idea.en}` : "";
    return `${mark} \`${a.activity}\`${extra ? ` (${extra})` : ""}${idea}`;
  });
  return cell(rows.join("<br>"));
}

for (const level of subject.levels) {
  const file = read<CatalogueLevelFile>(`${level.id}.json`);
  const out: string[] = [
    `<!-- GENERATED from subjects/mathematics/catalogue/${level.id}.json by scripts/renderSyllabusDocs.ts. Do not edit by hand. -->`,
    `> **Generated file.** Produced from the mathematics catalogue (\`catalogue/${level.id}.json\`) by \`scripts/renderSyllabusDocs.ts\`. Edit the catalogue, then re-run the script; hand edits here are overwritten.`,
    "",
    `# ${level.id} — detailed skills (ages ${level.ageBand})`,
    "",
    level.intro.en,
    "",
    "Legend: ✔ built activity · ↺ reuse of an activity primary elsewhere · ＋ planned activity.",
    "",
  ];
  const topics = [...subject.topics].sort((a, b) => a.order - b.order);
  for (const topic of topics) {
    const skills = file.skills.filter((s) => s.topic === topic.code).sort((a, b) => a.order - b.order);
    if (skills.length === 0) continue;
    out.push(`## ${topic.code} — ${topic.title.en}`, "", "| ID | Skill | What the child masters | Reference rows | Activities |", "| --- | --- | --- | --- | --- |");
    for (const s of skills) {
      out.push(`| ${s.id} | ${cell(s.title.en)} | ${cell(s.description.en)} | ${s.referenceRows.join(", ")} | ${activities(s)} |`);
    }
    out.push("");
  }
  writeFileSync(join(outDir, `${level.id}.md`), out.join("\n"));
}
console.log(`rendered ${subject.levels.length} files to ${outDir}`);
